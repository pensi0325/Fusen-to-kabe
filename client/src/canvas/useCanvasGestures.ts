// Every pointer gesture on the wall: pan, pinch, moving and stretching things,
// pulling yarn, placing pins, tapping tags. Positions while dragging are kept
// here and written to the document once, on release, so a drag is one save and
// one undo step.
import { useRef, useState, type Dispatch, type PointerEvent as RPE, type RefObject, type SetStateAction } from "react";
import { fitWall, resizedEnclosure, tagOffset, clampScale } from "../model/geometry";
import { isTied, removePin, removePlacement, sameEndpoint, tieYarn, topZ } from "../model/wallOps";
import type {
  Backdrop, Box, Corner, Enclosure, Endpoint, Mode, Note, Pin, Placement, Point, Rect,
  Selection, Tag, View, Wall,
} from "../types";
import type { usePresence } from "../hooks/usePresence";
import { uid } from "../util";

export interface DragPositions {
  placements: Record<string, Point>;
  pins: Record<string, Point>;
  enc: (Rect & { id: string }) | null;
  backdrop: (Rect & { id: string }) | null;
}
export interface YarnDrag extends Point { from: Endpoint; hover: Endpoint | null }
export interface TagDrag { yarnId: string; tagId: string; dx: number; dy: number }

type Drag = {
  // Where the press started: in world units, except "pan" (screen units).
  startX: number; startY: number; origX: number; origY: number;
} & (
  | { kind: "pan"; tapYarn?: boolean; tapTag?: { yarnId: string; tagId: string } }
  | { kind: "place-pin" }
  | { kind: "rect" }
  | { kind: "yarn"; from: Endpoint }
  | { kind: "placement" | "pin"; id: string }
  | { kind: "enclosure"; id: string; origW: number; origH: number; contents: Pick<DragPositions, "placements" | "pins"> }
  | { kind: "enclosure-resize"; id: string; corner: Corner; origW: number; origH: number }
  | { kind: "backdrop" | "backdrop-resize"; id: string; origW: number; origH: number }
  | { kind: "tag"; id: string; yarnId: string }
);
type ActiveDrag = Drag & { startClientX: number; startClientY: number; active: boolean };

const NO_POSITIONS: DragPositions = { placements: {}, pins: {}, enc: null, backdrop: null };
const YARN_TIED = "毛糸で結びました。毛糸をタップすると札や矢印を付けられます";

// State that handlers must read the latest value of, not the one rendered.
function useLive<T>(initial: T) {
  const [value, setValue] = useState(initial);
  const ref = useRef(initial);
  const set = (next: T) => { ref.current = next; setValue(next); };
  return [value, ref, set] as const;
}

export interface GestureContext {
  containerRef: RefObject<HTMLDivElement | null>;
  bankRef: RefObject<HTMLElement | null>;
  view: View;
  setView: Dispatch<SetStateAction<View>>;
  canEdit: boolean;
  mode: Mode;
  wall: Wall;
  noteById: Map<string, Note>;
  sizeOf: (p: Placement) => [number, number];
  presence: ReturnType<typeof usePresence>;
  yarnFrom: Endpoint | null;
  setYarnFrom: (e: Endpoint | null) => void;
  setSelection: (s: Selection) => void;
  setMode: (m: Mode) => void;
  closePanel: () => void;
  setNotice: (s: string) => void;
  editWall: (fn: (w: Wall, b: Box) => void, coalesceKey?: string) => void;
  openEditor: (placementId: string, noteId: string) => void;
  toggleTagFold: (yarnId: string, tag: Tag) => void;
}

export function useCanvasGestures(ctx: GestureContext) {
  const { containerRef, view, canEdit, mode, wall, presence, yarnFrom } = ctx;
  const [dragPos, dragPosRef, setDragPos] = useLive<DragPositions | null>(null);
  const [yarnDrag, , setYarnDrag] = useLive<YarnDrag | null>(null);
  const [tagDrag, tagDragRef, setTagDrag] = useLive<TagDrag | null>(null);
  const [tempRect, tempRectRef, setTempRect] = useLive<Enclosure | null>(null);
  const drag = useRef<ActiveDrag | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const pinch = useRef<{ dist: number; midX: number; midY: number } | null>(null);
  const lastTap = useRef({ key: "", time: 0 });
  // A tag tap is handled on pointerup (so a drag doesn't also toggle it);
  // the click that follows must not toggle it again. Keyboard Enter/Space
  // fires click with no pointer events, and that one must work.
  const tagClickSuppress = useRef({ id: "", time: 0 });
  const suppressTagClick = (id: string) => { tagClickSuppress.current = { id, time: Date.now() }; };

  const toWorld = (clientX: number, clientY: number): Point => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: (clientX - rect.left - view.tx) / view.sc, y: (clientY - rect.top - view.ty) / view.sc };
  };
  const viewCenter = (): Point => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 100, y: 100 };
    return toWorld(rect.left + rect.width / 2, rect.top + rect.height / 2);
  };
  const fitView = (maxSc = 1.4) => {
    const sizes = new Map(wall.placements.map((p) => [p.id, ctx.noteById.has(p.noteId) ? ctx.sizeOf(p) : [120, 64] as [number, number]]));
    const rect = containerRef.current?.getBoundingClientRect();
    ctx.setView(fitWall(wall, (id) => sizes.get(id) ?? [120, 64], rect, maxSc));
  };
  const zoomAt = (clientX: number, clientY: number, zoomIn: boolean) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = clientX - rect.left, my = clientY - rect.top;
    ctx.setView((v) => {
      const sc = clampScale(v.sc * (zoomIn ? 1.1 : 0.9));
      return { sc, tx: mx - ((mx - v.tx) / v.sc) * sc, ty: my - ((my - v.ty) / v.sc) * sc };
    });
  };

  // Drop whatever is in progress without writing anything.
  const abort = () => {
    drag.current = null;
    setDragPos(null);
    setYarnDrag(null);
    setTagDrag(null);
    setTempRect(null);
  };

  // Returns false when this press is a second finger (a pinch, not a gesture
  // on whatever is under it).
  const begin = (e: RPE, d: Drag): boolean => {
    e.stopPropagation();
    try { containerRef.current?.setPointerCapture(e.pointerId); } catch { /* already released */ }
    if (e.isPrimary) pointers.current.clear(); // forget any release we never saw
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size > 1) { abort(); return false; }
    drag.current = { ...d, startClientX: e.clientX, startClientY: e.clientY, active: false };
    if (d.kind !== "pan" && d.kind !== "place-pin" && d.kind !== "rect" && d.kind !== "yarn")
      presence.hold(`${d.kind.replace("-resize", "")}:${d.id}`);
    return true;
  };
  const panFrom = (e: RPE, extra?: { tapYarn?: boolean; tapTag?: { yarnId: string; tagId: string } }) =>
    begin(e, { kind: "pan", startX: e.clientX, startY: e.clientY, origX: view.tx, origY: view.ty, ...extra });
  const startYarn = (e: RPE, from: Endpoint) => {
    const w = toWorld(e.clientX, e.clientY);
    if (!begin(e, { kind: "yarn", from, startX: w.x, startY: w.y, origX: w.x, origY: w.y })) return;
    ctx.setSelection(null);
    setYarnDrag({ from, x: w.x, y: w.y, hover: null });
  };
  // Someone else has it: say so and leave it alone.
  const taken = (e: RPE, holding: string, what: string) => {
    const holder = presence.heldBy(holding);
    if (!holder) return false;
    e.stopPropagation();
    ctx.setNotice(`${holder.name ?? "誰か"}が${what}を掴んでいます`);
    return true;
  };

  // ---------- connecting ----------
  const connect = (from: Endpoint, to: Endpoint) => {
    if (sameEndpoint(from, to)) return;
    if (isTied(wall, from, to)) { ctx.setNotice("その2つはもう毛糸で結ばれています"); return; }
    ctx.editWall((w) => tieYarn(w, from, to));
    ctx.setNotice(YARN_TIED);
  };
  const pickEndpoint = (ep: Endpoint) => {
    if (!yarnFrom) { ctx.setYarnFrom(ep); ctx.setNotice("毛糸の片端を持ちました。もう片方をタップ"); return; }
    if (sameEndpoint(yarnFrom, ep)) { ctx.setYarnFrom(null); ctx.setNotice(""); return; }
    ctx.setYarnFrom(null);
    connect(yarnFrom, ep);
  };
  // Put a free pin on the wall, optionally tying a held end to it.
  const dropPin = (at: Point, from: Endpoint | null): Pin => {
    const pin: Pin = { id: uid(), x: at.x, y: at.y };
    ctx.editWall((w) => {
      w.pins.push(pin);
      if (from) tieYarn(w, from, { type: "pin", id: pin.id });
    });
    ctx.setYarnFrom(null);
    return pin;
  };

  const isDoubleTap = (key: string) => {
    const now = Date.now();
    const dbl = lastTap.current.key === key && now - lastTap.current.time < 380;
    lastTap.current = { key: dbl ? "" : key, time: now };
    return dbl;
  };

  // ---------- presses ----------
  const onBackgroundDown = (e: RPE) => {
    const w = toWorld(e.clientX, e.clientY);
    const at = { startX: w.x, startY: w.y, origX: w.x, origY: w.y };
    if (mode === "pin" && canEdit) {
      // Placed on release, so the first finger of a pinch leaves no pin.
      begin(e, { kind: "place-pin", ...at });
      return;
    }
    if (mode === "enclose" && canEdit) {
      if (begin(e, { kind: "rect", ...at })) setTempRect({ id: "temp", x: w.x, y: w.y, w: 0, h: 0, label: "" });
      return;
    }
    ctx.setSelection(null);
    // In yarn mode a tap on empty wall drops a pin (and connects it if an
    // end is being held); dragging still pans.
    panFrom(e, { tapYarn: mode === "yarn" && canEdit });
  };

  // While looking, pressing anything only pans.
  const onPlacementDown = (e: RPE, p: Placement) => {
    if (!canEdit) { panFrom(e); return; }
    const ep: Endpoint = { type: "placement", id: p.id };
    // A held end may be tied even to something another person is holding.
    if (yarnFrom && !sameEndpoint(yarnFrom, ep)) { e.stopPropagation(); pickEndpoint(ep); return; }
    if (mode === "yarn") { startYarn(e, ep); return; }
    if (taken(e, `placement:${p.id}`, "この付箋")) return;
    ctx.setSelection({ type: "placement", id: p.id });
    const w = toWorld(e.clientX, e.clientY);
    begin(e, { kind: "placement", id: p.id, startX: w.x, startY: w.y, origX: p.x, origY: p.y });
  };
  const onNotePinDown = (e: RPE, p: Placement) => {
    if (canEdit) startYarn(e, { type: "placement", id: p.id });
    else panFrom(e);
  };
  const onPinDown = (e: RPE, pin: Pin) => {
    if (!canEdit) { panFrom(e); return; }
    const ep: Endpoint = { type: "pin", id: pin.id };
    if (yarnFrom && !sameEndpoint(yarnFrom, ep)) { e.stopPropagation(); pickEndpoint(ep); return; }
    if (mode === "yarn") { startYarn(e, ep); return; }
    if (taken(e, `pin:${pin.id}`, "このピン")) return;
    ctx.setSelection({ type: "pin", id: pin.id });
    const w = toWorld(e.clientX, e.clientY);
    begin(e, { kind: "pin", id: pin.id, startX: w.x, startY: w.y, origX: pin.x, origY: pin.y });
  };
  const onEnclosureDown = (e: RPE, enc: Enclosure) => {
    if (!canEdit) { panFrom(e); return; }
    if (taken(e, `enclosure:${enc.id}`, "この囲み")) return;
    ctx.closePanel();
    ctx.setSelection({ type: "enclosure", id: enc.id });
    const w = toWorld(e.clientX, e.clientY);
    // Whatever has its centre inside moves with the frame.
    const inside = (x: number, y: number) => x >= enc.x && x <= enc.x + enc.w && y >= enc.y && y <= enc.y + enc.h;
    const placements = wall.placements.filter((p) => {
      if (!ctx.noteById.has(p.noteId)) return false;
      const [pw, ph] = ctx.sizeOf(p);
      return inside(p.x + pw / 2, p.y + ph / 2);
    });
    const pins = wall.pins.filter((p) => inside(p.x, p.y));
    const positions = (items: { id: string; x: number; y: number }[]) =>
      Object.fromEntries(items.map((i) => [i.id, { x: i.x, y: i.y }]));
    begin(e, {
      kind: "enclosure", id: enc.id, startX: w.x, startY: w.y, origX: enc.x, origY: enc.y, origW: enc.w, origH: enc.h,
      contents: { placements: positions(placements), pins: positions(pins) },
    });
  };
  const onCornerDown = (e: RPE, enc: Enclosure, corner: Corner) => {
    if (taken(e, `enclosure:${enc.id}`, "この囲み")) return;
    ctx.closePanel();
    const w = toWorld(e.clientX, e.clientY);
    begin(e, { kind: "enclosure-resize", id: enc.id, corner, startX: w.x, startY: w.y, origX: enc.x, origY: enc.y, origW: enc.w, origH: enc.h });
  };
  const onBackdropDown = (e: RPE, bd: Backdrop, kind: "backdrop" | "backdrop-resize") => {
    if (taken(e, `backdrop:${bd.id}`, "下地画像")) return;
    if (kind === "backdrop") { ctx.closePanel(); ctx.setSelection({ type: "backdrop", id: bd.id }); }
    const w = toWorld(e.clientX, e.clientY);
    begin(e, { kind, id: bd.id, startX: w.x, startY: w.y, origX: bd.x, origY: bd.y, origW: bd.w, origH: bd.h });
  };
  const onTagDown = (e: RPE, yarnId: string, t: Tag) => {
    // Looking: a still tap opens the tag, a drag pans.
    if (!canEdit) { panFrom(e, { tapTag: { yarnId, tagId: t.id } }); return; }
    if (taken(e, `tag:${t.id}`, "この札")) { suppressTagClick(t.id); return; }
    const w = toWorld(e.clientX, e.clientY);
    begin(e, { kind: "tag", id: t.id, yarnId, startX: w.x, startY: w.y, origX: t.dx ?? 0, origY: t.dy ?? 0 });
  };

  // Tap or keyboard Enter/Space on a tag only opens or folds its body:
  // reading a tag must never drop you into the editor.
  const tapTag = (yarnId: string, tagId: string) => {
    const tag = wall.yarns.find((x) => x.id === yarnId)?.tags.find((x) => x.id === tagId);
    if (!tag) return;
    if (!tag.body) {
      if (canEdit) ctx.setNotice("札の編集は、毛糸自体をタップすると開きます");
      return;
    }
    ctx.toggleTagFold(yarnId, tag);
  };
  const onTagClick = (yarnId: string, tagId: string) => {
    const s = tagClickSuppress.current;
    if (s.id === tagId && Date.now() - s.time < 600) return;
    tapTag(yarnId, tagId);
  };

  const endpointAtPoint = (clientX: number, clientY: number): Endpoint | null => {
    const el = document.elementFromPoint(clientX, clientY)?.closest("[data-endpoint]");
    const [type, id] = el?.getAttribute("data-endpoint")?.split(":") ?? [];
    return (type === "placement" || type === "pin") && id ? { type, id } : null;
  };

  // ---------- move / release ----------
  const onMove = (e: RPE) => {
    if (e.pointerType === "mouse") presence.reportCursor(toWorld(e.clientX, e.clientY));
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const rect = containerRef.current?.getBoundingClientRect();
      if (a && b && rect) {
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        const midX = (a.x + b.x) / 2, midY = (a.y + b.y) / 2;
        const prev = pinch.current;
        if (prev && prev.dist > 0) {
          // Keep the world point under the fingers' midpoint under it.
          ctx.setView((v) => {
            const sc = clampScale(v.sc * (dist / prev.dist));
            const wx = (prev.midX - rect.left - v.tx) / v.sc;
            const wy = (prev.midY - rect.top - v.ty) / v.sc;
            return { sc, tx: midX - rect.left - wx * sc, ty: midY - rect.top - wy * sc };
          });
        }
        pinch.current = { dist, midX, midY };
      }
      abort();
      return;
    }
    const d = drag.current;
    if (!d) return;
    if (!d.active && Math.hypot(e.clientX - d.startClientX, e.clientY - d.startClientY) < 5) return;
    const wasActive = d.active;
    d.active = true;
    if (d.kind === "pan") {
      ctx.setView((v) => ({ ...v, tx: d.origX + e.clientX - d.startX, ty: d.origY + e.clientY - d.startY }));
      return;
    }
    if (d.kind === "tag" && !wasActive) {
      // Get the editor panel out of the way so the landing spot is visible.
      ctx.closePanel();
      ctx.setSelection(null);
    }
    const w = toWorld(e.clientX, e.clientY);
    const dx = w.x - d.startX, dy = w.y - d.startY;
    const moved = { x: d.origX + dx, y: d.origY + dy };
    switch (d.kind) {
      case "yarn": {
        const hover = endpointAtPoint(e.clientX, e.clientY);
        setYarnDrag({ from: d.from, x: w.x, y: w.y, hover: hover && !sameEndpoint(hover, d.from) ? hover : null });
        break;
      }
      case "rect":
        setTempRect({ id: "temp", x: Math.min(d.origX, w.x), y: Math.min(d.origY, w.y), w: Math.abs(w.x - d.origX), h: Math.abs(w.y - d.origY), label: "" });
        break;
      case "placement":
        setDragPos({ ...NO_POSITIONS, placements: { [d.id]: moved } });
        break;
      case "pin":
        setDragPos({ ...NO_POSITIONS, pins: { [d.id]: moved } });
        break;
      case "enclosure": {
        const shift = (from: Record<string, Point>) =>
          Object.fromEntries(Object.entries(from).map(([id, o]) => [id, { x: o.x + dx, y: o.y + dy }]));
        setDragPos({
          ...NO_POSITIONS,
          placements: shift(d.contents.placements), pins: shift(d.contents.pins),
          enc: { id: d.id, ...moved, w: d.origW, h: d.origH },
        });
        break;
      }
      case "enclosure-resize": {
        // Only the frame stretches; what is inside stays where it is.
        const r = resizedEnclosure({ x: d.origX, y: d.origY, w: d.origW, h: d.origH }, d.corner, dx, dy);
        setDragPos({ ...NO_POSITIONS, enc: { id: d.id, ...r } });
        break;
      }
      case "backdrop":
        setDragPos({ ...NO_POSITIONS, backdrop: { id: d.id, ...moved, w: d.origW, h: d.origH } });
        break;
      case "backdrop-resize": {
        const bw = Math.max(160, Math.min(6000, d.origW + dx));
        setDragPos({ ...NO_POSITIONS, backdrop: { id: d.id, x: d.origX, y: d.origY, w: bw, h: bw * (d.origH / d.origW) } });
        break;
      }
      case "tag": {
        const off = tagOffset(d.origX + dx, d.origY + dy);
        setTagDrag({ yarnId: d.yarnId, tagId: d.id, dx: off.x, dy: off.y });
        break;
      }
    }
  };

  const release = (e: RPE) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    presence.hold(null);
  };

  // Fingers that pressed a button or a strand, not the wall, are not tracked:
  // lifting one must leave the drag in progress alone.
  const tracked = (e: RPE) => pointers.current.has(e.pointerId);

  // The system took the pointer away: nothing was meant, so write nothing.
  const onCancel = (e: RPE) => { if (!tracked(e)) return; release(e); abort(); };

  const onUp = (e: RPE) => {
    if (!tracked(e)) return;
    release(e);
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const w = toWorld(e.clientX, e.clientY);
    switch (d.kind) {
      case "tag": {
        const moved = tagDragRef.current;
        setTagDrag(null);
        suppressTagClick(d.id);
        if (!d.active) { tapTag(d.yarnId, d.id); return; }
        if (moved?.tagId !== d.id) return;
        ctx.editWall((wl) => {
          const tag = wl.yarns.find((x) => x.id === d.yarnId)?.tags.find((x) => x.id === d.id);
          if (!tag) return;
          if (moved.dx === 0 && moved.dy === 0) { delete tag.dx; delete tag.dy; }
          else { tag.dx = Math.round(moved.dx); tag.dy = Math.round(moved.dy); }
        });
        ctx.setNotice("札の位置を動かしました。毛糸をタップすると札の編集が開きます");
        return;
      }
      case "place-pin": {
        const at = { x: d.origX, y: d.origY };
        const tied = !!yarnFrom;
        dropPin(at, yarnFrom);
        ctx.setNotice(tied ? YARN_TIED : "ピンを置きました。ピンを引っ張ると毛糸が伸びます");
        return;
      }
      case "rect": {
        const rect = tempRectRef.current;
        setTempRect(null);
        if (!rect || rect.w <= 50 || rect.h <= 42) return;
        const enc: Enclosure = { ...rect, id: uid(), label: "囲み" };
        ctx.editWall((wl) => wl.enclosures.push(enc));
        ctx.closePanel();
        ctx.setSelection({ type: "enclosure", id: enc.id });
        ctx.setMode("move");
        ctx.setNotice("囲みました。ラベルを掴むと中の付箋ごと動き、四隅の取っ手で大きさを変えられます");
        return;
      }
      case "yarn": {
        setYarnDrag(null);
        if (!d.active) { pickEndpoint(d.from); return; } // tap: hold / connect
        const target = endpointAtPoint(e.clientX, e.clientY);
        if (!target) {
          // Dropped on empty wall: leave a pin there and tie to it.
          dropPin(w, d.from);
          ctx.setNotice("ピンに毛糸を結びました。ピンは掴んで動かせます");
        } else if (!sameEndpoint(target, d.from)) {
          ctx.setYarnFrom(null);
          connect(d.from, target);
        }
        return;
      }
      case "pan": {
        if (d.active) return;
        if (d.tapTag) {
          suppressTagClick(d.tapTag.tagId);
          tapTag(d.tapTag.yarnId, d.tapTag.tagId);
        } else if (d.tapYarn) {
          const from = yarnFrom;
          const pin = dropPin(w, from);
          if (from) ctx.setNotice(YARN_TIED);
          else {
            ctx.setYarnFrom({ type: "pin", id: pin.id });
            ctx.setNotice("ピンを置いて片端を持ちました。結びたい付箋をタップ");
          }
        }
        return;
      }
    }
    // Things that moved: commit the transient position once.
    const final = dragPosRef.current;
    setDragPos(null);
    if (d.kind === "backdrop" || d.kind === "backdrop-resize") ctx.setSelection({ type: "backdrop", id: d.id });
    if (d.kind === "placement") {
      const bank = ctx.bankRef.current?.getBoundingClientRect();
      if (d.active && bank && e.clientX >= bank.left && e.clientX <= bank.right && e.clientY >= bank.top && e.clientY <= bank.bottom) {
        ctx.editWall((wl) => removePlacement(wl, d.id));
        ctx.setSelection(null);
        ctx.setNotice("壁から外してバンクに戻しました");
        return;
      }
      if (!d.active) {
        const p = wall.placements.find((x) => x.id === d.id);
        if (p && isDoubleTap(`placement:${d.id}`)) ctx.openEditor(p.id, p.noteId);
        else ctx.setNotice("ダブルタップで編集・ピンを引っ張ると毛糸・バンクへ戻すと外れます");
        return;
      }
    }
    if (d.kind === "pin" && !d.active) {
      if (isDoubleTap(`pin:${d.id}`)) {
        ctx.editWall((wl) => removePin(wl, d.id));
        ctx.setSelection(null);
        ctx.setNotice("ピンを抜きました");
      } else {
        ctx.setNotice("ピンを引っ張ると毛糸が伸びます。ダブルタップで抜けます");
      }
      return;
    }
    if (!d.active || !final) return;
    ctx.editWall((wl) => {
      for (const p of wl.placements) Object.assign(p, final.placements[p.id]);
      for (const p of wl.pins) Object.assign(p, final.pins[p.id]);
      for (const [list, rect] of [[wl.enclosures, final.enc], [wl.backdrops, final.backdrop]] as const) {
        const target = list.find((x) => x.id === rect?.id);
        if (target && rect) Object.assign(target, { x: rect.x, y: rect.y, w: rect.w, h: rect.h });
      }
      if (d.kind === "placement") {
        const p = wl.placements.find((x) => x.id === d.id);
        if (p) p.z = topZ(wl) + 1;
      }
    });
  };

  return {
    dragPos, yarnDrag, tagDrag, tempRect,
    busy: () => !!(drag.current || dragPos || yarnDrag || tagDrag),
    toWorld, viewCenter, fitView, zoomAt,
    onBackgroundDown, onMove, onUp, onCancel,
    onPlacementDown, onNotePinDown, onPinDown, onEnclosureDown, onCornerDown,
    onBackdropDown, onTagDown, onTagClick,
  };
}
export type Gestures = ReturnType<typeof useCanvasGestures>;
