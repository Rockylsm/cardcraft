import type { Card } from './model';

export type Group = string | symbol;
type Snapshot = { key: Group; before: Card };
export type History = { past: Card[]; card: Card; future: Card[]; group?: Snapshot };
export type HistoryAction =
  | { type: 'load'; card: Card }
  | { type: 'edit'; update: (card: Card) => Card; group?: Group }
  | { type: 'finish'; group: Group }
  | { type: 'undo' | 'redo' };

export function startHistory(card: Card): History {
  return { past: [], card, future: [] };
}

function sameFields<T extends object>(left: T, right: T) {
  return left === right || (Object.keys(left).length === Object.keys(right).length &&
    (Object.keys(left) as (keyof T)[]).every(key => left[key] === right[key]));
}

function sameCard(left: Card, right: Card) {
  return left === right || (
    left.photo === right.photo && left.ratio === right.ratio &&
    left.style === right.style && left.background === right.background && left.artwork === right.artwork &&
    sameFields(left.photoSettings, right.photoSettings) &&
    (left.layers === right.layers || (left.layers.length === right.layers.length &&
      left.layers.every((layer, index) => sameFields(layer, right.layers[index]))))
  );
}

function append(past: Card[], card: Card) {
  return [...past.slice(-29), card];
}

function finish(history: History): History {
  const { group, card, past, future } = history;
  if (!group) return history;
  if (sameCard(group.before, card)) return { past, card: group.before, future };
  return { past: append(past, group.before), card, future: [] };
}

export function editHistory(history: History, action: HistoryAction): History {
  switch (action.type) {
    case 'load':
      return startHistory(action.card);
    case 'edit': {
      const current = action.group && history.group?.key === action.group ? history : finish(history);
      const card = action.update(current.card);
      if (sameCard(card, current.card)) return current;
      if (action.group) {
        return { ...current, card, group: current.group ?? { key: action.group, before: current.card } };
      }
      return { past: append(current.past, current.card), card, future: [] };
    }
    case 'finish':
      return history.group?.key === action.group ? finish(history) : history;
    case 'undo': {
      const current = finish(history);
      const previous = current.past.at(-1);
      if (!previous) return current;
      return { past: current.past.slice(0, -1), card: previous, future: [current.card, ...current.future] };
    }
    case 'redo': {
      const current = finish(history);
      const next = current.future[0];
      if (!next) return current;
      return { past: append(current.past, current.card), card: next, future: current.future.slice(1) };
    }
  }
}

export function historyAvailability({ group, card, past, future }: History) {
  const editing = group && !sameCard(group.before, card);
  return { undo: !!editing || past.length > 0, redo: !editing && future.length > 0 };
}
