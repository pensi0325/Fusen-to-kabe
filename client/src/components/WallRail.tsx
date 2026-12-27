// The strip of wall names: tap or slide to switch, long-press to delete.
import { useEffect, useRef, type PointerEvent as RPE } from "react";
import type { Wall } from "../types";
import { Icons } from "./icons";

export function WallRail({ boxId, walls, wall, canEdit, onSelect, onTapActive, onRequestDelete, onAdd }: {
  boxId: string;
  walls: Wall[];
  wall: Wall;
  canEdit: boolean;
  onSelect: (id: string) => void;
  onTapActive: (w: Wall) => void;
  onRequestDelete: (w: Wall) => void;
  onAdd: () => void;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef(new Map<string, HTMLDivElement>());
  const railProgrammatic = useRef(false);
  const railScrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const railDrag = useRef<null | { startX: number; startScroll: number; moved: boolean }>(null);
  const longPress = useRef<null | { timer: ReturnType<typeof setTimeout>; x: number; y: number }>(null);
  const wallTap = useRef<null | { id: string; x: number; y: number; time: number }>(null);

  // Keep the selected chip centred. The scroll this causes must not count as
  // the person sliding to another wall.
  useEffect(() => {
    const rail = railRef.current;
    const chip = chipRefs.current.get(wall.id);
    if (!rail || !chip) return;
    railProgrammatic.current = true;
    rail.scrollTo({ left: chip.offsetLeft - rail.clientWidth / 2 + chip.clientWidth / 2, behavior: "smooth" });
    const t = setTimeout(() => { railProgrammatic.current = false; }, 500);
    return () => clearTimeout(t);
  }, [wall.id, boxId, walls.length]);

  // Sliding selects whichever wall comes to rest nearest the centre.
  const onRailScroll = () => {
    if (railProgrammatic.current) return;
    if (railScrollTimer.current) clearTimeout(railScrollTimer.current);
    railScrollTimer.current = setTimeout(() => {
      const rail = railRef.current;
      if (!rail || railProgrammatic.current) return;
      const center = rail.scrollLeft + rail.clientWidth / 2;
      let best: string | null = null;
      let bestDist = Infinity;
      for (const w of walls) {
        const chip = chipRefs.current.get(w.id);
        if (!chip) continue;
        const dist = Math.abs(chip.offsetLeft + chip.clientWidth / 2 - center);
        if (dist < bestDist) { bestDist = dist; best = w.id; }
      }
      if (best && best !== wall.id) onSelect(best);
    }, 90);
  };

  const cancelWallLongPress = () => {
    if (longPress.current) { clearTimeout(longPress.current.timer); longPress.current = null; }
  };
  const startWallLongPress = (e: RPE, w: Wall) => {
    cancelWallLongPress();
    const timer = setTimeout(() => {
      longPress.current = null;
      navigator.vibrate?.(15);
      onRequestDelete(w);
    }, 560);
    longPress.current = { timer, x: e.clientX, y: e.clientY };
  };

  return (
      <div className="relative z-20 flex items-center border-b-2 border-[var(--wood)] bg-[var(--surface)]/80">
        <div ref={railRef} role="listbox" aria-label="壁の選択。タップかスライドで切り替え、長押しで消去" tabIndex={0}
          className="no-scrollbar flex min-w-0 flex-1 touch-pan-x gap-2 overflow-x-auto overflow-y-hidden py-1.5 outline-none"
          style={{ paddingInline: "calc(50% - 42px)", scrollSnapType: "x mandatory" }}
          onScroll={onRailScroll}
          onWheel={(e) => {
            if (railRef.current && Math.abs(e.deltaY) > Math.abs(e.deltaX))
              railRef.current.scrollLeft += e.deltaY;
          }}
          onKeyDown={(e) => {
            const i = walls.findIndex((w) => w.id === wall.id);
            const next = walls[i + 1];
            const prev = walls[i - 1];
            if (e.key === "ArrowRight" && next) { e.preventDefault(); onSelect(next.id); }
            if (e.key === "ArrowLeft" && prev) { e.preventDefault(); onSelect(prev.id); }
            if ((e.key === "Delete" || e.key === "Backspace") && canEdit) { e.preventDefault(); onRequestDelete(wall); }
          }}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse" && railRef.current)
              railDrag.current = { startX: e.clientX, startScroll: railRef.current.scrollLeft, moved: false };
          }}
          onPointerMove={(e) => {
            if (longPress.current && Math.hypot(e.clientX - longPress.current.x, e.clientY - longPress.current.y) > 10)
              cancelWallLongPress();
            const d = railDrag.current;
            if (d && railRef.current) {
              const dx = e.clientX - d.startX;
              if (Math.abs(dx) > 4) d.moved = true;
              if (d.moved) railRef.current.scrollLeft = d.startScroll - dx;
            }
          }}
          onPointerUp={() => { railDrag.current = null; cancelWallLongPress(); }}
          onPointerCancel={() => { railDrag.current = null; wallTap.current = null; cancelWallLongPress(); }}>
          {walls.map((w) => {
            const active = w.id === wall.id;
            return (
              <div key={w.id} role="option" aria-selected={active} aria-label={`壁「${w.name}」`}
                ref={(el) => { if (el) chipRefs.current.set(w.id, el); else chipRefs.current.delete(w.id); }}
                className={`flex h-9 shrink-0 cursor-grab select-none items-center gap-1.5 rounded-full border px-4 active:cursor-grabbing ${
                  active ? "border-transparent bg-[var(--accent)] font-bold text-white shadow" : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"}`}
                style={{ scrollSnapAlign: "center", touchAction: "pan-x" }}
                title={active ? "タップで壁メモを見る" : "タップでこの壁に切り替え"}
                onPointerDown={(e) => {
                  wallTap.current = { id: w.id, x: e.clientX, y: e.clientY, time: Date.now() };
                  if (canEdit) startWallLongPress(e, w);
                }}
                onPointerUp={(e) => {
                  // A short, still press is a tap: switch walls. Sliding
                  // the rail (movement, or the browser taking over the
                  // gesture via pointercancel) and long-press delete
                  // (held past the threshold) must not also switch.
                  const tap = wallTap.current;
                  wallTap.current = null;
                  if (!tap || tap.id !== w.id) return;
                  if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 10) return;
                  if (Date.now() - tap.time > 500) return;
                  if (railDrag.current?.moved) return;
                  if (!active) onSelect(w.id);
                  // Tapping the current wall's name brings its memo back
                  // for a few seconds; it is not kept on the board.
                  else onTapActive(w);
                }}
                onContextMenu={(e) => e.preventDefault()}>
                <span className="max-w-[140px] truncate">{w.name}</span>
                <span className={`rounded-full px-1.5 text-[11px] ${active ? "bg-white/25" : "bg-[var(--surface)]"}`}>{w.placements.length}</span>
              </div>
            );
          })}
        </div>
        {canEdit && <button type="button" aria-label="新しい壁を作る" title="新しい壁"
          className="mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] shadow-sm"
          onClick={onAdd}>{Icons.plus}</button>}
        {/* No edit/view toggle up here: it crowded the rail and stuck out
            past its edge on phones. It lives at the end of the bottom
            dock instead (編集する / 見るだけ). */}
        <span aria-hidden="true" className="order-first shrink-0 pl-2 text-xs text-[var(--dim)]">◂ ▸</span>
      </div>
  );
}
