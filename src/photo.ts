import { clamp, photoRect, type PhotoSettings, type Point } from './model.ts';

export type PhotoGeometry = { w: number; h: number; iw: number; ih: number };
export const corners = ['nw', 'ne', 'sw', 'se'] as const;
export type Corner = typeof corners[number];
type Rect = ReturnType<typeof photoRect>;

export function photoBounds(geometry: PhotoGeometry, settings: PhotoSettings): Rect {
  const { w, h, iw, ih } = geometry;
  return photoRect(w, h, iw, ih, settings);
}

export function selectedPhotoBounds(geometry: PhotoGeometry, bounds: Rect): Rect | undefined {
  const x = Math.max(0, bounds.x);
  const y = Math.max(0, bounds.y);
  const width = Math.min(geometry.w, bounds.x + bounds.width) - x;
  const height = Math.min(geometry.h, bounds.y + bounds.height) - y;
  if (width <= 0 || height <= 0) return;
  return { x, y, width, height };
}

function settingsAt(geometry: PhotoGeometry, settings: PhotoSettings, bounds: Rect, origin: Point) {
  const { w, h } = geometry;
  // Keep a sliver reachable in Whole image mode, even on very wide or tall photos.
  const overlapX = Math.min(w * .05, bounds.width / 2);
  const overlapY = Math.min(h * .05, bounds.height / 2);
  const cover = settings.fit === 'cover';
  const x = cover ? clamp(origin.x, w - bounds.width, 0) : clamp(origin.x, overlapX - bounds.width, w - overlapX);
  const y = cover ? clamp(origin.y, h - bounds.height, 0) : clamp(origin.y, overlapY - bounds.height, h - overlapY);
  return {
    ...settings,
    zoom: clamp(settings.zoom, cover ? 100 : 25, 300),
    panX: (x - (w - bounds.width) / 2) / w * 100,
    panY: (y - (h - bounds.height) / 2) / h * 100,
  };
}

export function reframePhoto(geometry: PhotoGeometry, settings: PhotoSettings) {
  const bounds = photoBounds(geometry, settings);
  if (!selectedPhotoBounds(geometry, bounds)) return { ...settings, panX: 0, panY: 0 };
  return settingsAt(geometry, settings, bounds, bounds);
}

export function movePhoto(geometry: PhotoGeometry, settings: PhotoSettings, delta: Point) {
  if (!delta.x && !delta.y) return settings;
  const bounds = photoBounds(geometry, settings);
  return settingsAt(geometry, settings, bounds, { x: bounds.x + delta.x, y: bounds.y + delta.y });
}

export function zoomPhoto(geometry: PhotoGeometry, settings: PhotoSettings, factor: number, anchor: Point) {
  const minimum = settings.fit === 'cover' ? 100 : 25;
  const zoom = clamp(settings.zoom, minimum, 300);
  const nextZoom = clamp(zoom * factor, minimum, 300);
  if (zoom === nextZoom) return settings;

  const bounds = photoBounds(geometry, settings);
  const next = { ...settings, zoom: nextZoom };
  const nextBounds = photoBounds(geometry, next);
  return settingsAt(geometry, next, nextBounds, {
    x: anchor.x - (anchor.x - bounds.x) * nextBounds.width / bounds.width,
    y: anchor.y - (anchor.y - bounds.y) * nextBounds.height / bounds.height,
  });
}

export function resizePhoto(geometry: PhotoGeometry, settings: PhotoSettings, guide: Rect, corner: Corner, delta: Point) {
  const east = corner.endsWith('e');
  const south = corner.startsWith('s');
  const anchor = { x: east ? guide.x : guide.x + guide.width, y: south ? guide.y : guide.y + guide.height };
  const dx = east ? guide.width : -guide.width;
  const dy = south ? guide.height : -guide.height;
  const factor = 1 + (dx * delta.x + dy * delta.y) / (dx * dx + dy * dy);
  return zoomPhoto(geometry, settings, factor, anchor);
}
