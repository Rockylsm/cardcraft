import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent,
  type PointerEvent, type RefObject } from 'react';
import { boundedPosition, dimensions, visible, type Card, type Layer, type PhotoSettings,
  type Point, type StickerKind } from './model';
import { corners, movePhoto, photoBounds, resizePhoto, selectedPhotoBounds, zoomPhoto,
  type Corner } from './photo';
import { draw, layout, pick } from './render';
import type { Group } from './history';

export type Selection = { kind: 'photo' } | { kind: 'text' | 'sticker'; id: string };
export type Edit = (update: (card: Card) => Card, group?: Group) => void;

type SurfaceRect = ReturnType<typeof photoBounds>;
type Target =
  | { kind: 'layer'; layer: Layer; bounds: { width: number; height: number } }
  | { kind: 'photo'; settings: PhotoSettings }
  | { kind: 'corner'; settings: PhotoSettings; guide: SurfaceRect; corner: Corner };
type Drag = { pointer: number; start: Point; group: Group; target: Target };

type Props = {
  canvas: RefObject<HTMLCanvasElement | null>;
  card: Card;
  photo?: HTMLImageElement;
  stickers: Map<StickerKind, HTMLImageElement>;
  selection?: Selection;
  select: (selection?: Selection) => void;
  edit: Edit;
  finish: (group: Group) => void;
  removeLayer: (id: string) => void;
  report: (message: string) => void;
  interruption: number;
};

const WHEEL = 'photo wheel';
const cornerLabels = { nw: 'top left', ne: 'top right', sw: 'bottom left', se: 'bottom right' };

function replacePosition(card: Card, id: string, position: Point): Card {
  return { ...card, layers: card.layers.map(layer => layer.id === id ? { ...layer, ...position } : layer) };
}

export function CardCanvas({
  canvas, card, photo, stickers, selection, select, edit, finish, removeLayer, report, interruption,
}: Props) {
  const surface = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const wheelTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [cursor, setCursor] = useState('');
  const [layerGuide, setLayerGuide] = useState<CSSProperties>();
  const { width: w, height: h } = dimensions(card.ratio);
  const geometry = photo && { w, h, iw: photo.naturalWidth, ih: photo.naturalHeight };
  const bounds = geometry && photoBounds(geometry, card.photoSettings);
  const guide = geometry && bounds && selectedPhotoBounds(geometry, bounds);
  const photoSelected = selection?.kind === 'photo';
  const layer = selection && selection.kind !== 'photo'
    ? card.layers.find(item => item.id === selection.id)
    : undefined;

  useLayoutEffect(() => {
    try {
      if (canvas.current) draw(canvas.current, card, photo, stickers);
    } catch (error) {
      report(error instanceof Error ? error.message : 'Could not draw the card.');
    }
  }, [canvas, card, photo, stickers, report]);

  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx || !layer || !visible(layer)) {
      setLayerGuide(undefined);
      return;
    }
    const box = layout(ctx, layer, w, h);
    setLayerGuide({
      left: `${layer.x}%`, top: `${layer.y}%`,
      width: `${box.width / w * 100}%`, height: `${box.height / h * 100}%`,
      transform: `translate(-50%, -50%) rotate(${layer.rotation}deg)`,
    });
  }, [canvas, layer, w, h]);

  useEffect(() => {
    const active = drag.current;
    if (active) {
      drag.current = null;
      const element = surface.current;
      if (element?.hasPointerCapture(active.pointer)) element.releasePointerCapture(active.pointer);
    }
    setCursor('');
  }, [interruption]);

  useEffect(() => () => clearTimeout(wheelTimer.current), []);

  function point(clientX: number, clientY: number, element: HTMLElement): Point {
    const rect = element.getBoundingClientRect();
    return { x: (clientX - rect.left) * w / rect.width, y: (clientY - rect.top) * h / rect.height };
  }

  useEffect(() => {
    const element = surface.current;
    if (!element || !photo || !photoSelected) return;
    const size = { w, h, iw: photo.naturalWidth, ih: photo.naturalHeight };
    const wheel = (event: WheelEvent) => {
      if (drag.current || event.ctrlKey || !event.deltaY) return;
      event.preventDefault();
      const anchor = point(event.clientX, event.clientY, element);
      const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 120 : 1);
      const factor = Math.exp(-Math.max(-400, Math.min(400, pixels)) * .002);
      edit(current => ({
        ...current, photoSettings: zoomPhoto(size, current.photoSettings, factor, anchor),
      }), WHEEL);
      clearTimeout(wheelTimer.current);
      wheelTimer.current = setTimeout(() => finish(WHEEL), 220);
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, [w, h, photo, photoSelected, edit, finish]);

  function photoHit(p: Point) {
    return bounds && p.x >= bounds.x && p.x <= bounds.x + bounds.width
      && p.y >= bounds.y && p.y <= bounds.y + bounds.height;
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || drag.current) return;
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const p = point(event.clientX, event.clientY, event.currentTarget);
    const corner = (event.target as HTMLElement).dataset.corner as Corner | undefined;
    let target: Target;
    if (corner && guide && photoSelected) {
      target = { kind: 'corner', corner, guide, settings: card.photoSettings };
    } else {
      const hit = pick(ctx, card, p);
      if (hit) {
        target = { kind: 'layer', layer: hit, bounds: layout(ctx, hit, w, h) };
        select({ kind: hit.kind, id: hit.id });
      } else if (photoHit(p)) {
        target = { kind: 'photo', settings: card.photoSettings };
        select({ kind: 'photo' });
      } else {
        if (!photoSelected) select();
        return;
      }
    }

    finish(WHEEL);
    event.preventDefault();
    canvas.current?.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { target, pointer: event.pointerId, start: p, group: Symbol('drag') };
    setCursor(target.kind === 'corner' ? `${target.corner}-resize` : 'grabbing');
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const p = point(event.clientX, event.clientY, event.currentTarget);
    const active = drag.current;
    if (!active) {
      const ctx = canvas.current?.getContext('2d');
      setCursor(photoHit(p) || (ctx && pick(ctx, card, p)) ? 'grab' : '');
      return;
    }
    if (active.pointer !== event.pointerId) return;
    const { target, start, group } = active;
    const delta = { x: p.x - start.x, y: p.y - start.y };
    if (target.kind === 'layer') {
      const { layer, bounds: box } = target;
      const position = delta.x || delta.y
        ? boundedPosition({ x: w * layer.x / 100 + delta.x, y: h * layer.y / 100 + delta.y },
          w, h, box.width, box.height, layer.rotation)
        : { x: layer.x, y: layer.y };
      edit(current => replacePosition(current, layer.id, position), group);
    } else if (geometry) {
      const photoSettings = target.kind === 'corner'
        ? resizePhoto(geometry, target.settings, target.guide, target.corner, delta)
        : movePhoto(geometry, target.settings, delta);
      edit(current => ({ ...current, photoSettings }), group);
    }
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current;
    if (!active || active.pointer !== event.pointerId) return;
    drag.current = null;
    finish(active.group);
    setCursor('');
  }

  function keyboard(event: KeyboardEvent<HTMLCanvasElement>) {
    if (drag.current) return;
    if (layer && (event.key === 'Backspace' || event.key === 'Delete')) {
      event.preventDefault();
      removeLayer(layer.id);
      return;
    }
    const step = event.shiftKey ? 25 : 5;
    const delta = arrowDelta(event.key, step);
    if (!delta) return;
    if (photoSelected && geometry) {
      event.preventDefault();
      edit(current => ({ ...current, photoSettings: movePhoto(geometry, current.photoSettings, delta) }));
    } else if (layer && visible(layer)) {
      const ctx = canvas.current?.getContext('2d');
      if (!ctx) return;
      event.preventDefault();
      const box = layout(ctx, layer, w, h);
      const pos = boundedPosition({ x: w * layer.x / 100 + delta.x, y: h * layer.y / 100 + delta.y },
        w, h, box.width, box.height, layer.rotation);
      edit(current => replacePosition(current, layer.id, pos));
    }
  }

  return <div className="stage">
    <div className="stage-view">
      <div ref={surface} className="card-surface" style={{ '--ratio': w / h, cursor } as CSSProperties}
        onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
        onLostPointerCapture={end}>
        <canvas ref={canvas} tabIndex={0} onKeyDown={keyboard}
          aria-label="Card canvas. Select and drag a photo, text or sticker. Use arrow keys to move the selection." />
        {layer && layerGuide && <div className="guide-clip" aria-hidden="true">
          <div className="layer-guide" data-kind={layer.kind} style={layerGuide} />
        </div>}
        {photoSelected && guide && geometry && <div className="photo-guide" style={{
          left: `${guide.x / w * 100}%`, top: `${guide.y / h * 100}%`,
          width: `${guide.width / w * 100}%`, height: `${guide.height / h * 100}%`,
        }}>
          {corners.map(corner => <button key={corner} type="button" className={`photo-handle ${corner}`}
            data-corner={corner} aria-label={`Resize photo from ${cornerLabels[corner]}`}
            onKeyDown={event => {
              if (!['+', '=', '-'].includes(event.key)) return;
              event.preventDefault();
              const factor = event.key === '-' ? 1 / 1.05 : 1.05;
              const dx = (corner.endsWith('e') ? 1 : -1) * guide.width;
              const dy = (corner.startsWith('s') ? 1 : -1) * guide.height;
              edit(current => ({
                ...current,
                photoSettings: resizePhoto(geometry, current.photoSettings, guide, corner,
                  { x: dx * (factor - 1), y: dy * (factor - 1) }),
              }));
            }} />)}
        </div>}
      </div>
    </div>
  </div>;
}

function arrowDelta(key: string, step: number): Point | undefined {
  switch (key) {
    case 'ArrowLeft': return { x: -step, y: 0 };
    case 'ArrowRight': return { x: step, y: 0 };
    case 'ArrowUp': return { x: 0, y: -step };
    case 'ArrowDown': return { x: 0, y: step };
  }
}
