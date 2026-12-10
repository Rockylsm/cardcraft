import {
  dimensions, photoRect, wrap, layerHit, displayText, visible, effectiveEffect, contrastInk, STYLES,
  type Card, type Layer, type Point, type StickerKind, type StyleName,
} from './model';
import { drawArtwork } from './artwork';
import { stickerUrl } from './stickers';

const fonts = {
  hand: '"Chalkboard SE", "Segoe Print", "Bradley Hand", cursive',
  serif: 'Georgia, serif',
  sans: 'Arial, sans-serif',
};

function drawPaper(ctx: CanvasRenderingContext2D, width: number, height: number, colour: string, style?: StyleName) {
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, width, height);
  if (style) drawArtwork(ctx, width, height, style);
}

export function drawStylePreview(canvas: HTMLCanvasElement, style: StyleName) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { width, height } = canvas;
  const preset = STYLES[style];
  drawPaper(ctx, width, height, preset.background, style);
  ctx.fillStyle = preset.color;
  ctx.font = `600 ${height * .116}px ${fonts[preset.font]}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Warm wishes', width / 2, height / 2);
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not load the image.'));
    image.src = src;
  });
}

const stickerCache = new Map<StickerKind, Promise<HTMLImageElement>>();

export async function loadStickers(kinds: StickerKind[]) {
  const entries = await Promise.all(kinds.map(async kind => {
    let pending = stickerCache.get(kind);
    if (!pending) {
      pending = loadImage(stickerUrl(kind)).catch(error => {
        stickerCache.delete(kind);
        throw error;
      });
      stickerCache.set(kind, pending);
    }
    return [kind, await pending] as const;
  }));
  return new Map(entries);
}

export function layout(ctx: CanvasRenderingContext2D, layer: Layer, w: number, h: number) {
  const size = Math.min(w, h) * layer.size / 100;
  if (layer.kind === 'sticker') return { width: size, height: size, lines: [], lineHeight: 0 };
  ctx.font = `600 ${size}px ${fonts[layer.font]}`;
  const lines = wrap(displayText(layer), w * .82, text => ctx.measureText(text).width);
  const lineHeight = size * 1.35;
  const pad = size * .22;
  const contentWidth = Math.max(size * .5, ...lines.map(text => ctx.measureText(text).width));
  return {
    width: contentWidth + pad * 2,
    height: Math.max(lineHeight, lines.length * lineHeight) + pad * 2,
    lines,
    lineHeight,
  };
}

export function pick(ctx: CanvasRenderingContext2D, card: Card, point: Point) {
  const { width: w, height: h } = dimensions(card.ratio);
  for (let index = card.layers.length - 1; index >= 0; index--) {
    const layer = card.layers[index];
    if (!visible(layer)) continue;
    const bounds = layout(ctx, layer, w, h);
    if (layerHit(point, { x: w * layer.x / 100, y: h * layer.y / 100 },
      layer.rotation, bounds.width, bounds.height)) return layer;
  }
}

export function draw(
  canvas: HTMLCanvasElement, card: Card, photo: HTMLImageElement | undefined,
  stickers: Map<StickerKind, HTMLImageElement>,
) {
  const { width: w, height: h } = dimensions(card.ratio);
  const out = dimensions(card.ratio, 3000);
  if (canvas.width !== out.width) canvas.width = out.width;
  if (canvas.height !== out.height) canvas.height = out.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable.');
  ctx.setTransform(out.width / w, 0, 0, out.height / h, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  drawPaper(ctx, w, h, card.background, card.artwork && !card.photo ? card.style : undefined);
  if (photo) {
    const bounds = photoRect(w, h, photo.naturalWidth, photo.naturalHeight, card.photoSettings);
    ctx.drawImage(photo, bounds.x, bounds.y, bounds.width, bounds.height);
  }
  for (const layer of card.layers) {
    if (!visible(layer)) continue;
    ctx.save();
    const bounds = layout(ctx, layer, w, h);
    ctx.translate(w * layer.x / 100, h * layer.y / 100);
    ctx.rotate(layer.rotation * Math.PI / 180);
    if (layer.kind === 'sticker') {
      const sticker = stickers.get(layer.sticker);
      if (sticker) ctx.drawImage(sticker, -bounds.width / 2, -bounds.height / 2, bounds.width, bounds.height);
    } else {
      const size = Math.min(w, h) * layer.size / 100;
      const pad = size * .22;
      const effect = effectiveEffect(layer, !!photo);
      const contrast = contrastInk(layer.color);
      ctx.fillStyle = layer.color;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      if (effect === 'background') {
        ctx.fillStyle = contrast;
        ctx.globalAlpha = .9;
        ctx.beginPath();
        ctx.roundRect(-bounds.width / 2, -bounds.height / 2, bounds.width, bounds.height,
          Math.min(pad, bounds.width / 2, bounds.height / 2));
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = layer.color;
      }
      if (effect === 'outline') {
        ctx.strokeStyle = contrast;
        ctx.lineWidth = Math.max(2, size * .13);
        ctx.lineJoin = 'round';
      }
      if (effect === 'shadow') {
        ctx.shadowColor = contrast;
        ctx.shadowBlur = size * .18 * (out.width / w);
        ctx.shadowOffsetY = size * .07 * (out.height / h);
      }
      bounds.lines.forEach((line, index) => {
        const x = -bounds.width / 2 + pad;
        const y = -bounds.height / 2 + pad + bounds.lineHeight * (index + .5);
        if (effect === 'outline') ctx.strokeText(line, x, y);
        ctx.fillText(line, x, y);
      });
    }
    ctx.restore();
  }
}
