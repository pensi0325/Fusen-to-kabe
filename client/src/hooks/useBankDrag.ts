// Dragging a note out of the bank. It must never slip out of the finger: the
// item is touch-none (so the browser can't take the gesture for scrolling) and
// move/up are tracked on window. A drag along the bank scrolls the bank by
// hand, a drag toward the wall picks the note up. Dropping anywhere outside
// the bank sticks it to the nearest point on the wall. While looking, the same
// gesture only scrolls, and a tap opens the note to read.
import { useRef, useState, type PointerEvent as RPE, type RefObject } from "react";
import type { Ghost } from "../components/DragGhost";
import type { Note, Point } from "../types";

export function useBankDrag(ctx: {
  canEdit: boolean;
  duplicate: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  toWorld: (x: number, y: number) => Point;
  place: (noteId: string, duplicate: boolean, at: Point) => void;
  open: (noteId: string) => void;
  setNotice: (s: string) => void;
}) {
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const bankRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const start = (e: RPE, note: Note) => {
    if (e.button !== 0) return;
    const pointerId = e.pointerId;
    const startX = e.clientX, startY = e.clientY, alt = e.altKey;
    const side = window.matchMedia("(min-width: 1024px)").matches;
    const list = listRef.current;
    const startScroll = side ? (list?.scrollTop ?? 0) : (list?.scrollLeft ?? 0);
    let gesture: "undecided" | "scroll" | "drag" = "undecided";
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const dx = ev.clientX - startX, dy = ev.clientY - startY;
      if (gesture === "undecided") {
        if (Math.hypot(dx, dy) < 7) return;
        gesture = !ctx.canEdit ? "scroll" : side
          ? (Math.abs(dy) > Math.abs(dx) * 1.15 ? "scroll" : "drag")
          : (Math.abs(dx) > Math.abs(dy) * 1.15 ? "scroll" : "drag");
      }
      if (gesture === "scroll" && list) {
        if (side) list.scrollTop = startScroll - dy;
        else list.scrollLeft = startScroll - dx;
      } else if (gesture === "drag") {
        setGhost({ noteId: note.id, x: ev.clientX, y: ev.clientY });
      }
    };
    const finish = (ev: PointerEvent, cancelled: boolean) => {
      if (ev.pointerId !== pointerId) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      setGhost(null);
      if (cancelled) return;
      if (gesture === "undecided") { ctx.open(note.id); return; }
      if (gesture !== "drag") return;
      const inside = (r: DOMRect) => ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
      const bank = bankRef.current?.getBoundingClientRect();
      if (bank && inside(bank)) { ctx.setNotice("壁の上まで引っ張って離すと貼れます"); return; }
      const rect = ctx.containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const cx = Math.min(Math.max(ev.clientX, rect.left + 24), rect.right - 24);
      const cy = Math.min(Math.max(ev.clientY, rect.top + 24), rect.bottom - 24);
      ctx.place(note.id, ctx.duplicate || alt || ev.altKey, ctx.toWorld(cx, cy));
    };
    const up = (ev: PointerEvent) => finish(ev, false);
    const cancel = (ev: PointerEvent) => finish(ev, true);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
  };

  return { ghost, start, bankRef, listRef };
}
