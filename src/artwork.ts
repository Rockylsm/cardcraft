import type { StyleName } from './model';

type Context = CanvasRenderingContext2D;
type Vertex = [number, number];
type Artwork = (ctx: Context, width: number, height: number) => void;

function polygon(ctx: Context, colour: string, vertices: Vertex[]) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(...vertices[0]);
  vertices.slice(1).forEach(vertex => ctx.lineTo(...vertex));
  ctx.closePath();
  ctx.fill();
}

function disc(ctx: Context, x: number, y: number, radius: number, colour: string) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function diamond(ctx: Context, x: number, y: number, radius: number, colour: string) {
  polygon(ctx, colour, [[x, y - radius], [x + radius * .62, y], [x, y + radius], [x - radius * .62, y]]);
}

function leaf(ctx: Context, x: number, y: number, angle: number, length: number, colour: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * .28, -length * .34, length * .74, -length * .29, length, 0);
  ctx.bezierCurveTo(length * .68, length * .25, length * .28, length * .19, 0, 0);
  ctx.fill();
  ctx.strokeStyle = '#faf7ef88';
  ctx.lineWidth = .18;
  ctx.beginPath();
  ctx.moveTo(.4, 0);
  ctx.quadraticCurveTo(length * .48, -.6, length * .88, -.04);
  ctx.stroke();
  ctx.restore();
}

function olive(ctx: Context, x: number, y: number, angle: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#6e8269';
  ctx.lineWidth = .38;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(18, -7, 39, -6);
  ctx.stroke();

  const palette = ['#6f866e', '#a4aa78', '#477262', '#8a9a6f'];
  for (let index = 0; index < 7; index++) {
    const distance = 4 + index * 4.8;
    const tip = 13 - index * .65;
    const rise = -6 * (1 - (1 - distance / 39) ** 2);
    leaf(ctx, distance, rise, -1.03 + index * .05, tip, palette[index % palette.length]);
    leaf(ctx, distance + 1.3, rise, .83 - index * .05, tip * .88, palette[(index + 2) % palette.length]);
    if (index % 2 === 0) {
      disc(ctx, distance + 2.2, rise - 2.8, .85, '#a65f49');
      disc(ctx, distance + 3.7, rise - 3.6, .52, '#c99367');
    }
  }
  leaf(ctx, 34, -6, .05, 11, '#657f69');
  ctx.restore();
}

const classic: Artwork = (ctx, w, h) => {
  ctx.strokeStyle = '#9c8564';
  ctx.lineWidth = .33;
  ctx.strokeRect(4.8, 4.8, w - 9.6, h - 9.6);
  ctx.strokeStyle = '#9c85647f';
  ctx.lineWidth = .18;
  ctx.strokeRect(6.3, 6.3, w - 12.6, h - 12.6);

  olive(ctx, 5, h - 6, -.57, 1.04);
  olive(ctx, 5, h - 6, -1.31, .74);
  olive(ctx, w - 5, 6, Math.PI - .57, 1.04);
  olive(ctx, w - 5, 6, Math.PI - 1.31, .74);
  for (const y of [13, h - 13]) {
    diamond(ctx, w / 2, y, 1.4, '#a65f49');
    ctx.fillStyle = '#9c8564';
    ctx.fillRect(w / 2 - 8, y - .15, 5, .3);
    ctx.fillRect(w / 2 + 3, y - .15, 5, .3);
  }
};

function fir(ctx: Context, x: number, y: number, angle: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#436355';
  ctx.lineWidth = .55;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(19, -4, 40, -2);
  ctx.stroke();

  for (const [side, colour] of [[-1, '#326652'], [1, '#708659']] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = .45;
    ctx.beginPath();
    for (let i = 0; i < 23; i++) {
      const step = i * 1.65;
      const spread = (1 - i / 25) * (i % 3 === 0 ? 10 : 7);
      const base = -2.6 * Math.sin(step / 40 * 2.4);
      ctx.moveTo(step, base);
      ctx.quadraticCurveTo(step + 2.5, base + side * spread * .55, step + 8, base + side * spread);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function ornament(ctx: Context, x: number, y: number, r: number, colour: string) {
  ctx.strokeStyle = '#ae8151';
  ctx.lineWidth = .32;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x, y - r);
  ctx.stroke();

  disc(ctx, x, y, r, colour);
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = '#ffe9b8';
  ctx.lineWidth = .35;
  for (let row = -2; row <= 2; row++) {
    const stripe = y + row * r / 2.3;
    ctx.beginPath();
    ctx.ellipse(x, stripe, r, r * .28, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#b38855';
  ctx.fillRect(x - r * .27, y - r - .8, r * .54, 1.6);
}

const christmas: Artwork = (ctx, w, h) => {
  ctx.strokeStyle = '#ac8253';
  ctx.lineWidth = .26;
  ctx.strokeRect(4.8, 4.8, w - 9.6, h - 9.6);
  ornament(ctx, w * .18, 27, 7, '#a53a3f');
  ornament(ctx, w * .30, 19.5, 4.5, '#bd8c51');
  ornament(ctx, w * .84, 21, 5.6, '#a53a3f');
  fir(ctx, -1, 0, .34, 1.14);
  fir(ctx, 0, 2, .82, .84);
  fir(ctx, w + 1, 0, Math.PI - .27, 1.06);
  fir(ctx, w + 1, h, Math.PI + .34, 1.12);
  fir(ctx, w, h - 1, Math.PI + .87, .78);
  fir(ctx, -1, h + 2, -.25, .63);

  const stars: Vertex[] = [[w * .10, 42], [w * .69, 13], [w * .94, 36], [w * .14, h - 25],
    [w * .24, h - 12], [w * .71, h - 13], [w * .93, h - 28]];
  stars.forEach(([x, y], index) => diamond(ctx, x, y, index % 2 ? 1.15 : 1.85, '#b58a55'));
  for (const [x, y] of [[w - 12, h - 8], [w - 16, h - 5], [w - 17, h - 8], [10, 13], [13, 12]]) {
    disc(ctx, x, y, .95, '#a53a3f');
  }
};

function fan(ctx: Context, x: number, y: number, angle: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  for (let i = 0; i < 13; i++) {
    const theta = -Math.PI / 2 + i / 12 * Math.PI;
    const length = 18 + Math.sin(i / 12 * Math.PI) * 12;
    const tip: Vertex = [Math.cos(theta) * length, Math.sin(theta) * length];
    ctx.strokeStyle = i % 3 === 0 ? '#e4b977' : '#a98050';
    ctx.lineWidth = i % 3 === 0 ? .52 : .23;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(...tip);
    ctx.stroke();
    if (i % 3 === 0) diamond(ctx, ...tip, 1.35, '#e4b977');
  }
  ctx.restore();
}

const newyear: Artwork = (ctx, w, h) => {
  ctx.strokeStyle = '#d1a465';
  for (const inset of [4.6, 6.7]) {
    ctx.lineWidth = inset === 4.6 ? .43 : .2;
    const cut = 7;
    ctx.beginPath();
    ctx.moveTo(inset + cut, inset);
    ctx.lineTo(w - inset - cut, inset);
    ctx.lineTo(w - inset, inset + cut);
    ctx.lineTo(w - inset, h - inset - cut);
    ctx.lineTo(w - inset - cut, h - inset);
    ctx.lineTo(inset + cut, h - inset);
    ctx.lineTo(inset, h - inset - cut);
    ctx.lineTo(inset, inset + cut);
    ctx.closePath();
    ctx.stroke();
  }
  fan(ctx, w * .23, h + 7, -1.07);
  fan(ctx, w * .77, -7, Math.PI - 1.07);
  const stars: Vertex[] = [[w * .14, 21], [w * .31, 30], [w * .44, 14], [w * .84, 32],
    [w * .88, h - 24], [w * .71, h - 15], [w * .61, h - 25], [w * .12, h - 35]];
  stars.forEach(([x, y], index) => {
    const size = index % 3 === 0 ? 2.8 : 1.15;
    diamond(ctx, x, y, size, '#e0b473');
    disc(ctx, x + size * 1.9, y - size * 1.4, .35, '#e0b473');
  });
};

const minimal: Artwork = (ctx, w, h) => {
  const ink = '#293e83';
  const blue = '#4663ba';
  const clay = '#c76755';
  polygon(ctx, '#e6e9fb', [[w - 36, 0], [w, 0], [w, 37]]);
  ctx.fillStyle = blue;
  ctx.beginPath();
  ctx.arc(w, 0, 28, Math.PI / 2, Math.PI);
  ctx.closePath();
  ctx.fill();
  polygon(ctx, ink, [[w - 21, 0], [w, 0], [w, 21]]);
  disc(ctx, w - 27, 25.5, 3.1, clay);

  ctx.fillStyle = '#f1d9ce';
  ctx.fillRect(0, h - 19, 39, 19);
  disc(ctx, 17.8, h - 10, 11.2, clay);
  ctx.fillStyle = '#efe8d5';
  ctx.fillRect(5.5, h - 23, 8, 23);
  ctx.strokeStyle = ink;
  ctx.lineWidth = .43;
  ctx.beginPath();
  ctx.moveTo(5.5, h - 30);
  ctx.lineTo(5.5, h - 6);
  ctx.lineTo(49, h - 6);
  ctx.moveTo(w - 48, 6);
  ctx.lineTo(w - 6, 6);
  ctx.lineTo(w - 6, 38);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    disc(ctx, 9 + i * 2.6, 8, .5, ink);
    disc(ctx, w - 9 - i * 2.6, h - 8, .5, ink);
  }
};

const artwork: Record<StyleName, Artwork> = { classic, christmas, newyear, minimal };

export function drawArtwork(ctx: Context, w: number, h: number, style: StyleName) {
  // Measure ornament sizes against the short edge so they keep their shape at every card ratio.
  const unit = Math.min(w, h) / 100;
  ctx.save();
  ctx.scale(unit, unit);
  artwork[style](ctx, w / unit, h / unit);
  ctx.restore();
}
