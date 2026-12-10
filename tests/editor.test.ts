import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fresh, PHOTO, restore, type PhotoSettings } from '../src/model.ts';
import { corners, movePhoto, photoBounds, reframePhoto, resizePhoto, selectedPhotoBounds, zoomPhoto } from '../src/photo.ts';
import { editHistory, historyAvailability, startHistory } from '../src/history.ts';

const geometry = { w: 600, h: 400, iw: 800, ih: 800 };
const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < .000001);

test('Fill covers the canvas when restoring and panning old settings', () => {
  const legacy = restore(JSON.stringify({
    ...fresh(), photoSettings: { fit: 'cover', zoom: 25, panX: 100, panY: -100 },
  }));
  for (const x of [-5000, 5000]) {
    for (const y of [-5000, 5000]) {
      const dragged = movePhoto(geometry, legacy.photoSettings, { x, y });
      for (const settings of [legacy.photoSettings, dragged, zoomPhoto(geometry, dragged, .2, { x, y })]) {
        const bounds = photoBounds(geometry, settings);
        assert.ok(bounds.x <= 0 && bounds.y <= 0);
        assert.ok(bounds.x + bounds.width >= geometry.w && bounds.y + bounds.height >= geometry.h);
      }
    }
  }
});

test('Fill reaches both ends of a panoramic photo and restores the framing', () => {
  const wide = { ...geometry, iw: 4000 };
  const settings: PhotoSettings = { ...PHOTO, fit: 'cover', zoom: 300 };
  for (const [delta, expected] of [[10000, 0], [-10000, -5400]]) {
    const moved = movePhoto(wide, settings, { x: delta, y: 0 });
    const draft = restore(JSON.stringify({ ...fresh(), photoSettings: moved }));
    close(photoBounds(wide, draft.photoSettings).x, expected);
  }
});

test('Whole image keeps the photo reachable after an extreme drag', () => {
  const settings = movePhoto(geometry, PHOTO, { x: 6000, y: -3000 });
  const bounds = photoBounds(geometry, settings);
  const visible = selectedPhotoBounds(geometry, bounds);
  assert.ok(visible && visible.width > 0 && visible.height > 0);
});

test('switching a tightly cropped panoramic photo to Whole image keeps it in view', () => {
  const wide = { ...geometry, iw: 4000 };
  const cropped = movePhoto(wide, { ...PHOTO, fit: 'cover', zoom: 300 }, { x: 7000, y: 0 });
  const whole = reframePhoto(wide, { ...cropped, fit: 'contain' });
  assert.ok(selectedPhotoBounds(wide, photoBounds(wide, whole)));
  assert.equal(whole.panX, 0);
});

test('wheel zoom keeps the point in the photo beneath the cursor', () => {
  const cursor = { x: 210, y: 122 };
  const before = photoBounds(geometry, PHOTO);
  const after = photoBounds(geometry, zoomPhoto(geometry, PHOTO, 1.4, cursor));
  close((cursor.x - before.x) / before.width, (cursor.x - after.x) / after.width);
  close((cursor.y - before.y) / before.height, (cursor.y - after.y) / after.height);
});

test('each corner scales proportionally around its opposite corner', () => {
  const settings = { ...PHOTO, zoom: 75 };
  const before = photoBounds(geometry, settings);
  for (const corner of corners) {
    const east = corner.endsWith('e');
    const south = corner.startsWith('s');
    const after = photoBounds(geometry, resizePhoto(geometry, settings, before, corner,
      { x: east ? 30 : -30, y: south ? 30 : -30 }));
    close(after.width / before.width, 1.1);
    close(after.height / before.height, 1.1);
    close(east ? after.x : after.x + after.width, east ? before.x : before.x + before.width);
    close(south ? after.y : after.y + after.height, south ? before.y : before.y + before.height);
  }
});

test('drag frames undo together, and a new edit clears redo', () => {
  const card = fresh();
  const drag = Symbol('drag');
  let history = startHistory(card);
  for (const x of [10, 20, 30]) {
    history = editHistory(history, {
      type: 'edit', group: drag, update: current => ({
        ...current, photoSettings: { ...PHOTO, panX: x },
      }),
    });
  }
  history = editHistory(history, { type: 'finish', group: drag });
  assert.equal(history.past.length, 1);
  history = editHistory(history, { type: 'undo' });
  assert.equal(history.card, card);
  history = editHistory(history, { type: 'redo' });
  assert.equal(history.card.photoSettings.panX, 30);
  history = editHistory(history, { type: 'undo' });
  history = editHistory(history, { type: 'edit', update: current => ({ ...current, ratio: 1 }) });
  assert.equal(historyAvailability(history).redo, false);
});

test('drag back to the starting position leaves redo intact', () => {
  const card = fresh();
  let history = editHistory(startHistory(card), { type: 'edit', update: current => ({ ...current, ratio: 1 }) });
  history = editHistory(history, { type: 'undo' });
  for (const panY of [15, 0]) {
    history = editHistory(history, {
      type: 'edit', group: 'drag', update: current => ({ ...current, photoSettings: { ...PHOTO, panY } }),
    });
  }
  history = editHistory(history, { type: 'finish', group: 'drag' });
  assert.equal(history.card, card);
  assert.deepEqual(historyAvailability(history), { undo: false, redo: true });
});
