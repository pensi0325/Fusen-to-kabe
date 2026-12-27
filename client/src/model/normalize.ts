// Bringing any saved document (old or new, ours or someone else's) into the
// current shape. Safe to run repeatedly: a second pass changes nothing.
import type { Box, Doc, Wall } from "../types";
import { uid } from "../util";

export const DATA_IMAGE_RE = /^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/;
export const validImageData = (v: string | undefined): v is string => !!v && DATA_IMAGE_RE.test(v);
export function normalizeBox(b: Box): Box {
  b.notes = b.notes ?? [];
  b.walls = b.walls?.length ? b.walls : [newWall("壁1")];
  for (const n of b.notes) {
    if (typeof n.text !== "string")
      n.text = [n.title, n.body].filter((s) => s && s.trim()).join("\n");
    delete n.title;
    delete n.body;
    // imageData is only ever an inline data URI (export/import format).
    // Anything else — above all an external URL planted in a shared or
    // imported document — is dropped so viewers never load it.
    if (!validImageData(n.imageData)) delete n.imageData;
  }
  for (const w of b.walls) {
    w.placements = w.placements ?? [];
    w.pins = w.pins ?? [];
    w.yarns = w.yarns ?? [];
    w.enclosures = w.enclosures ?? [];
    w.memo = w.memo ?? "";
    // Fold the legacy single backdrop into the list. The id is derived
    // from the wall so re-normalizing the same document is stable and
    // does not churn saves or merges.
    if (!Array.isArray(w.backdrops)) {
      w.backdrops = w.backdrop
        ? [{ ...w.backdrop, id: w.backdrop.id ?? `bd-${w.id}` }]
        : [];
    }
    delete w.backdrop;
    w.backdrops = w.backdrops.slice(0, 24).filter((bd) => {
      if (!bd || typeof bd.id !== "string") return false;
      for (const k of ["x", "y", "w", "h", "opacity"] as const)
        if (typeof bd[k] !== "number" || !Number.isFinite(bd[k])) return false;
      bd.w = Math.max(40, Math.min(8000, bd.w));
      bd.h = Math.max(40, Math.min(8000, bd.h));
      bd.opacity = Math.max(0, Math.min(1, bd.opacity));
      if (!validImageData(bd.imageData)) delete bd.imageData;
      if (bd.builtinImage !== "tang-660") delete bd.builtinImage;
      return true;
    });
    for (const p of w.placements)
      if (p.pinSide !== "top" && p.pinSide !== "bottom" && p.pinSide !== "left" && p.pinSide !== "right")
        delete p.pinSide;
    for (const y of w.yarns) {
      y.tags = y.tags ?? [];
      for (const t of y.tags) {
        if (t.orientation !== "vertical" && t.orientation !== "horizontal")
          delete t.orientation;
        // A planted or corrupt offset must not fling a tag off the wall.
        for (const k of ["dx", "dy"] as const) {
          const v = t[k];
          if (typeof v !== "number" || !Number.isFinite(v)) delete t[k];
          else t[k] = Math.max(-400, Math.min(400, v));
        }
      }
    }
  }
  return b;
}
export function normalizeDoc(d: Doc): Doc {
  for (const b of d.boxes) normalizeBox(b);
  return d;
}
export function newWall(name: string): Wall {
  return { id: uid(), name, memo: "", placements: [], pins: [], yarns: [], enclosures: [], backdrops: [] };
}

export function isUntouchedFirstBox(b: Box): boolean {
  return b.name === "最初のボックス" && b.notes.length === 0 && b.walls.length === 1 &&
    !!b.walls[0] && b.walls[0].placements.length === 0 && b.walls[0].pins.length === 0 &&
    b.walls[0].yarns.length === 0 && b.walls[0].enclosures.length === 0 &&
    !b.walls[0].backdrops.length && !b.walls[0].memo;
}
