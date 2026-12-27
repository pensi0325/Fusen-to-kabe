// Edits to a box or wall. Each mutates the copy it is given.
import type { Box, Endpoint, Note, Wall } from "../types";
import { uid } from "../util";

export const sameEndpoint = (a: Endpoint, b: Endpoint) => a.type === b.type && a.id === b.id;

export const isTied = (wall: Wall, a: Endpoint, b: Endpoint) =>
  wall.yarns.some((y) =>
    (sameEndpoint(y.from, a) && sameEndpoint(y.to, b)) ||
    (sameEndpoint(y.from, b) && sameEndpoint(y.to, a)));

export function tieYarn(wall: Wall, from: Endpoint, to: Endpoint): void {
  wall.yarns.push({ id: uid(), from, to, arrow: "none", tags: [] });
}

// Yarn tied to something that goes away goes with it.
function dropYarnsOn(wall: Wall, type: Endpoint["type"], ids: Set<string>): void {
  const hit = (e: Endpoint) => e.type === type && ids.has(e.id);
  wall.yarns = wall.yarns.filter((y) => !hit(y.from) && !hit(y.to));
}

export function removePlacement(wall: Wall, placementId: string): void {
  wall.placements = wall.placements.filter((p) => p.id !== placementId);
  dropYarnsOn(wall, "placement", new Set([placementId]));
}

export function removePin(wall: Wall, pinId: string): void {
  wall.pins = wall.pins.filter((p) => p.id !== pinId);
  dropYarnsOn(wall, "pin", new Set([pinId]));
}

export function deleteNote(box: Box, noteId: string): void {
  box.notes = box.notes.filter((n) => n.id !== noteId);
  for (const w of box.walls) {
    const removed = new Set(w.placements.filter((p) => p.noteId === noteId).map((p) => p.id));
    w.placements = w.placements.filter((p) => p.noteId !== noteId);
    dropYarnsOn(w, "placement", removed);
  }
}

export const topZ = (wall: Wall) => Math.max(0, ...wall.placements.map((p) => p.z));

// A new note stuck at (cx, cy), slightly tilted, on top of the others.
export function stickNote(wall: Wall, placementId: string, noteId: string, cx: number, cy: number, [w, h]: [number, number]): void {
  wall.placements.push({
    id: placementId, noteId, x: cx - w / 2, y: cy - h / 2,
    rot: (Math.random() - 0.5) * 4, z: topZ(wall) + 1, folded: true,
  });
}

export function duplicateNote(box: Box, noteId: string): Note | null {
  const orig = box.notes.find((n) => n.id === noteId);
  if (!orig) return null;
  const copy: Note = { ...structuredClone(orig), id: uid(), parentId: orig.id };
  box.notes.push(copy);
  return copy;
}
