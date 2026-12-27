// Sizes and positions on the wall. World coordinates throughout, so phones
// and desktops see the same board.
import { TAG_VERTICAL_MAX_H } from "../constants";
import type { Corner, Note, PinSide, Point, Rect, Tag, TagOrientation, Wall } from "../types";

export const firstLine = (text: string) => text.split("\n")[0]?.trim() ?? "";
export const noteLabel = (n: Note) => firstLine(n.text) || "無題";
export const tagOrientation = (t: Tag): TagOrientation =>
  t.orientation ?? (t.body ? "vertical" : "horizontal");

// without the next one starting underneath the previous. The vertical
// label is capped at one column height and wraps into extra columns
// (wider, not taller) past that.
export function estimateTagHeight(t: Tag): number {
  const open = !!t.body && !t.folded;
  if (!open && tagOrientation(t) === "vertical") {
    let px = 0;
    for (const ch of t.text) px += (ch.codePointAt(0) ?? 0) > 0x2e7f ? 20 : 8.5;
    return Math.min(TAG_VERTICAL_MAX_H, Math.max(24, px)) + (t.body ? 38 : 22);
  }
  const width = open ? 312 : 232;
  const lines = (s: string) => s.split("\n").reduce((sum, part) => {
    let w = 0;
    for (const ch of part) w += (ch.codePointAt(0) ?? 0) > 0x2e7f ? 14.5 : 7.3;
    return sum + Math.max(1, Math.ceil(w / width));
  }, 0);
  return 16 + lines(t.text) * 21 + (open ? lines(t.body) * 20 + 4 : 0);
}
export function noteSize(n: Note, folded: boolean): [number, number] {
  // Small notes: width is fixed per kind, height follows the text so a
  // one-liner stays a one-liner instead of a big empty square.
  const w = n.kind === "image" ? 152 : n.kind === "long" ? (folded ? 132 : 208) : 120;
  if (n.kind === "image") return [w, 168];
  const shown = n.kind === "long" && folded ? firstLine(n.text) : n.text;
  // Estimate wrapped lines by glyph width, so Latin text (the example board)
  // is not measured as if every character were full-width.
  const capacity = w - 20;
  let lines = 0;
  for (const part of shown.split("\n")) {
    let width = 0;
    for (const ch of part) width += (ch.codePointAt(0) ?? 0) > 0x2e7f ? 14.5 : 7.3;
    lines += Math.max(1, Math.ceil(width / capacity));
  }
  return [w, 34 + Math.min(lines, 18) * 20];
}
// The yarn curve between two anchors: a quadratic with a drooping sag.
// midX/midY is the curve's actual midpoint (not the control point below
// it), so tags hang right on the strand instead of floating under it.
export function yarnCurve(a: { x: number; y: number }, b: { x: number; y: number }, scale = 1) {
  const sag = Math.min(90 * scale, Math.hypot(b.x - a.x, b.y - a.y) * 0.14 + 14 * scale);
  const cx = (a.x + b.x) / 2;
  const cy = (a.y + b.y) / 2 + sag;
  return {
    cx, cy,
    midX: cx,
    midY: (a.y + b.y) / 2 + sag / 2,
    d: `M${a.x} ${a.y} Q${cx} ${cy} ${b.x} ${b.y}`,
  };
}

export const MIN_SCALE = 0.12;
export const MAX_SCALE = 3;
export const clampScale = (sc: number) => Math.max(MIN_SCALE, Math.min(MAX_SCALE, sc));

// Where the pin's centre is on a note of the given size, rotated with it.
// Yarn ends here, so this must use the measured size: guessing the height
// put the yarn above or below a side pin.
export function pinPoint(pos: Point, [w, h]: [number, number], rot: number, side: PinSide = "top"): Point {
  const local =
    side === "bottom" ? { x: w / 2, y: h - 5 }
    : side === "left" ? { x: 7, y: h / 2 }
    : side === "right" ? { x: w - 7, y: h / 2 }
    : { x: w / 2, y: 5 };
  const rad = (rot * Math.PI) / 180;
  const dx = local.x - w / 2, dy = local.y - h / 2;
  return {
    x: pos.x + w / 2 + dx * Math.cos(rad) - dy * Math.sin(rad),
    y: pos.y + h / 2 + dx * Math.sin(rad) + dy * Math.cos(rad),
  };
}

// Stretching an enclosure frame from one corner; the opposite corner stays
// put and the frame never shrinks below a usable size.
export function resizedEnclosure(orig: Rect, corner: Corner, dx: number, dy: number): Rect {
  const MIN_W = 70, MIN_H = 54;
  let { x, y, w, h } = orig;
  if (corner === "se" || corner === "ne") w = Math.max(MIN_W, orig.w + dx);
  if (corner === "sw" || corner === "nw") { x = Math.min(orig.x + dx, orig.x + orig.w - MIN_W); w = orig.x + orig.w - x; }
  if (corner === "se" || corner === "sw") h = Math.max(MIN_H, orig.h + dy);
  if (corner === "ne" || corner === "nw") { y = Math.min(orig.y + dy, orig.y + orig.h - MIN_H); h = orig.y + orig.h - y; }
  return { x, y, w, h };
}

// A tag dragged close to home snaps back onto the strand; it can never be
// dragged further than 400 from it.
export function tagOffset(dx: number, dy: number): Point {
  if (Math.hypot(dx, dy) < 12) return { x: 0, y: 0 };
  const len = Math.hypot(dx, dy);
  return len > 400 ? { x: (dx / len) * 400, y: (dy / len) * 400 } : { x: dx, y: dy };
}

// Pan and zoom that show everything on the wall.
export function fitWall(
  wall: Wall,
  sizeOf: (placementId: string) => [number, number],
  viewport: { width: number; height: number } | undefined,
  maxSc: number,
) {
  const pts: Point[] = [];
  for (const p of wall.placements) {
    const [pw, ph] = sizeOf(p.id);
    pts.push({ x: p.x, y: p.y }, { x: p.x + pw, y: p.y + ph });
  }
  for (const p of wall.pins) pts.push(p);
  for (const r of [...wall.enclosures, ...wall.backdrops])
    pts.push({ x: r.x, y: r.y }, { x: r.x + r.w, y: r.y + r.h });
  if (!pts.length || !viewport) return { tx: 30, ty: 30, sc: 1 };
  const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x));
  const minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
  const sc = Math.max(MIN_SCALE, Math.min(maxSc, Math.min(viewport.width / (maxX - minX + 80), viewport.height / (maxY - minY + 80))));
  return { sc, tx: (viewport.width - (maxX - minX) * sc) / 2 - minX * sc, ty: (viewport.height - (maxY - minY) * sc) / 2 - minY * sc };
}
