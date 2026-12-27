// Undo/redo of my own edits. Each step remembers one box before and after.
// Undoing merges "before" back into whatever the box looks like now, so a
// collaborator's later edits to other things survive.
import { deepEqual, merge3 } from "../merge";
import type { Box } from "../types";
import { normalizeBox } from "./normalize";

export interface HistoryEntry {
  boxId: string;
  before: string;
  after: string;
  wallId: string;
  coalesceKey?: string;
  at: number;
}
export interface History { undo: HistoryEntry[]; redo: HistoryEntry[] }
export type Direction = "undo" | "redo";

export const MAX_STEPS = 60;
export const MAX_SNAPSHOT_CHARS = 12_000_000;
export const COALESCE_MS = 1200;

export const emptyHistory = (): History => ({ undo: [], redo: [] });

// Continuous inputs (typing a name, dragging a slider) pass a coalesceKey so
// a burst of small updates counts as the single step the person meant.
export function record(history: History, entry: HistoryEntry): void {
  if (entry.before === entry.after) return;
  const top = history.undo[history.undo.length - 1];
  if (
    entry.coalesceKey && top?.coalesceKey === entry.coalesceKey && top.boxId === entry.boxId &&
    !history.redo.length && entry.at - top.at < COALESCE_MS
  ) {
    top.after = entry.after;
    top.at = entry.at;
    // Typed and erased back to the start: nothing left to undo.
    if (top.before === top.after) history.undo.pop();
    return;
  }
  history.undo.push(entry);
  history.redo = [];
  // Keep the stack bounded, dropping the oldest first.
  const chars = (e: HistoryEntry) => e.before.length + e.after.length;
  let size = history.undo.reduce((sum, e) => sum + chars(e), 0);
  while (history.undo.length > 1 && (history.undo.length > MAX_STEPS || size > MAX_SNAPSHOT_CHARS)) {
    const dropped = history.undo.shift();
    if (dropped) size -= chars(dropped);
  }
}

export const canStep = (history: History, direction: Direction, boxId: string) =>
  history[direction].some((e) => e.boxId === boxId);

export type StepResult =
  | { status: "empty" }
  // Already replaced by someone else: the step is dropped so it can't block.
  | { status: "superseded" }
  | { status: "applied"; box: Box; wallId: string };

export function step(history: History, direction: Direction, current: Box): StepResult {
  const stack = history[direction];
  let idx = stack.length - 1;
  while (idx >= 0 && stack[idx]?.boxId !== current.id) idx--;
  const entry = stack[idx];
  if (!entry) return { status: "empty" };
  stack.splice(idx, 1);
  const from = JSON.parse(direction === "undo" ? entry.after : entry.before) as Box;
  const to = JSON.parse(direction === "undo" ? entry.before : entry.after) as Box;
  const box = normalizeBox(merge3(from, to, current) as Box);
  if (deepEqual(box, current)) return { status: "superseded" };
  history[direction === "undo" ? "redo" : "undo"].push(entry);
  return { status: "applied", box, wallId: entry.wallId };
}
