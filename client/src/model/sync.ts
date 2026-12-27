// Keeping the local document and the server's boxes in step. `base` holds,
// per box, the last server version incorporated: local edits are whatever
// differs from it, and both refetches and save responses merge against it,
// so neither side clobbers the other. These functions update `base` in place.
import { merge3 } from "../merge";
import type { Box, Doc } from "../types";
import { boxJson } from "./boxJson";
import { isUntouchedFirstBox, normalizeBox } from "./normalize";

export type Base = Map<string, { rev: number; json: string }>;
export interface ServerBox { id: string; doc: string; rev: number; mine: boolean; shared: boolean }

function readServerBox(s: ServerBox): Box {
  try {
    return normalizeBox(JSON.parse(s.doc) as Box);
  } catch {
    return normalizeBox({ id: s.id, name: "ボックス", notes: [], walls: [] });
  }
}

const mergeBoxes = (base: string, mine: Box, theirs: Box) =>
  normalizeBox(merge3(JSON.parse(base), mine, theirs) as Box);

// First load. With no visible boxes, or only the untouched box an earlier
// version created, open on the example board.
export function initialDoc(server: ServerBox[], base: Base, example: (id: string) => Box, newId: () => string): Doc {
  const boxes = server.map((s) => {
    const box = readServerBox(s);
    base.set(s.id, { rev: s.rev, json: boxJson(box) });
    return box;
  });
  const only = server[0];
  const first = boxes[0];
  if (!first) return { version: 1, boxes: [example(newId())] };
  if (boxes.length === 1 && only && only.mine && !only.shared && isUntouchedFirstBox(first))
    return { version: 1, boxes: [example(only.id)] };
  return { version: 1, boxes };
}

// Take in one newer server version of a box. A clean box takes the server
// copy; one with unsaved edits merges.
export function takeServer(box: Box, srv: ServerBox, base: Base): Box {
  const known = base.get(box.id);
  // Same version, or an answer that was overtaken by a newer save of ours.
  if (known && srv.rev <= known.rev) return box;
  const theirs = readServerBox(srv);
  const dirty = !!known && boxJson(box) !== known.json;
  const next = dirty ? mergeBoxes(known.json, box, theirs) : theirs;
  base.set(box.id, { rev: srv.rev, json: boxJson(theirs) });
  return next;
}

// A refetch: someone saved, or a box was shared, unshared or deleted. Returns
// `local` itself when nothing changed.
//
// While a save is in flight (`saving`), a newer server version may or may not
// contain what was just sent, so there is no right base to merge it against:
// it is put in `deferred`, to be taken in once the save has answered.
export function reconcile(
  local: Doc, server: ServerBox[], base: Base,
  saving: ReadonlySet<string> = new Set(), deferred: Map<string, ServerBox> = new Map(),
): Doc {
  const serverById = new Map(server.map((s) => [s.id, s]));
  let changed = false;
  const boxes: Box[] = [];
  for (const box of local.boxes) {
    const srv = serverById.get(box.id);
    const known = base.get(box.id);
    if (!srv) {
      if (known) { // was on the server, now gone: deleted or unshared
        base.delete(box.id);
        changed = true;
      } else {
        boxes.push(box); // brand-new local box, not saved yet
      }
      continue;
    }
    serverById.delete(box.id);
    if (saving.has(box.id)) {
      if (!known || srv.rev > known.rev) deferred.set(box.id, srv);
      boxes.push(box);
      continue;
    }
    const next = takeServer(box, srv, base);
    boxes.push(next);
    if (next !== box) changed = true;
  }
  for (const srv of serverById.values()) {
    const box = readServerBox(srv);
    base.set(srv.id, { rev: srv.rev, json: boxJson(box) });
    boxes.push(box);
    changed = true;
  }
  return changed ? { ...local, boxes } : local;
}

// The answer to my own save. `sentJson` is what I sent; I may have edited
// further since. Returns `local` itself when nothing needs to change.
export function applySaved(local: Box, sentJson: string, saved: { rev: number; doc: string }, base: Base): Box {
  const known = base.get(local.id);
  // A refetch already brought something newer, which includes this save.
  if (known && saved.rev < known.rev) return local;
  const stored = normalizeBox(JSON.parse(saved.doc) as Box);
  const storedJson = boxJson(stored);
  base.set(local.id, { rev: saved.rev, json: storedJson });
  const localJson = boxJson(local);
  const next = localJson === sentJson ? stored : mergeBoxes(sentJson, local, stored);
  return boxJson(next) === localJson ? local : next;
}

export const isDirty = (box: Box, base: Base) => base.get(box.id)?.json !== boxJson(box);
