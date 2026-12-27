import { useEffect, useRef, useState, type PointerEvent as RPE } from "react";
import type { CropRect, CropSource, ImagePurpose } from "../types";
import { Icons } from "./icons";

export function CropDialog({ src, purpose, onConfirm, onCancel }: {
  src: CropSource;
  purpose: ImagePurpose;
  onConfirm: (rect: CropRect) => void;
  onCancel: () => void;
}) {
  const [rect, setRect] = useState<CropRect>({ x: 0.06, y: 0.06, w: 0.88, h: 0.88 });
  const [aspect, setAspect] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const hFor = (w: number, asp: number) => (w * src.w) / (asp * src.h);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const pickAspect = (asp: number | null) => {
    setAspect(asp);
    if (!asp) return;
    setRect((r) => {
      let w = Math.min(r.w, 0.92);
      let h = hFor(w, asp);
      if (h > 0.92) { h = 0.92; w = (h * asp * src.h) / src.w; }
      return {
        x: clamp(r.x + r.w / 2 - w / 2, 0, 1 - w),
        y: clamp(r.y + r.h / 2 - h / 2, 0, 1 - h),
        w, h,
      };
    });
  };

  const startDrag = (mode: string) => (e: RPE) => {
    e.preventDefault();
    e.stopPropagation();
    const box = boxRef.current;
    if (!box) return;
    const br = box.getBoundingClientRect();
    const startX = e.clientX, startY = e.clientY, orig = rect, pointerId = e.pointerId;
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const dx = (ev.clientX - startX) / br.width;
      const dy = (ev.clientY - startY) / br.height;
      if (mode === "move") {
        setRect({ x: clamp(orig.x + dx, 0, 1 - orig.w), y: clamp(orig.y + dy, 0, 1 - orig.h), w: orig.w, h: orig.h });
        return;
      }
      const right = orig.x + orig.w, bottom = orig.y + orig.h;
      let x = orig.x, y = orig.y, w = orig.w, h = orig.h;
      if (mode.includes("e")) w = clamp(orig.w + dx, 0.08, 1 - orig.x);
      if (mode.includes("w")) { x = clamp(orig.x + dx, 0, right - 0.08); w = right - x; }
      if (aspect) {
        h = hFor(w, aspect);
        y = mode.includes("n") ? bottom - h : orig.y;
        if (y < 0 || y + h > 1) {
          h = mode.includes("n") ? bottom : 1 - orig.y;
          y = mode.includes("n") ? 0 : orig.y;
          w = (h * aspect * src.h) / src.w;
          if (mode.includes("w")) x = right - w;
        }
      } else {
        if (mode.includes("s")) h = clamp(orig.h + dy, 0.08, 1 - orig.y);
        if (mode.includes("n")) { y = clamp(orig.y + dy, 0, bottom - 0.08); h = bottom - y; }
      }
      setRect({ x, y, w, h });
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const nudge = (dx: number, dy: number) =>
    setRect((r) => ({ ...r, x: clamp(r.x + dx, 0, 1 - r.w), y: clamp(r.y + dy, 0, 1 - r.h) }));
  const grow = (dw: number, dh: number) =>
    setRect((r) => {
      const w = clamp(r.w + dw, 0.08, 1 - r.x);
      const h = aspect ? Math.min(hFor(w, aspect), 1 - r.y) : clamp(r.h + dh, 0.08, 1 - r.y);
      return { ...r, w, h };
    });

  const corners = [
    { mode: "nw", label: "左上", cls: "left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize" },
    { mode: "ne", label: "右上", cls: "right-0 top-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize" },
    { mode: "sw", label: "左下", cls: "bottom-0 left-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize" },
    { mode: "se", label: "右下", cls: "bottom-0 right-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize" },
  ];
  const aspects: [string, number | null][] = [["自由", null], ["1:1", 1], ["4:3", 4 / 3], ["3:4", 3 / 4], ["16:9", 16 / 9]];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 pb-safe sm:items-center" role="dialog" aria-label="画像の切り抜き">
      <div className="mb-3 max-h-full w-[min(96vw,560px)] overflow-y-auto rounded-2xl bg-[var(--surface)] p-4 shadow-2xl">
        <div className="flex items-center gap-2">
          <strong className="text-lg">切り抜く</strong>
          <span className="truncate text-sm text-[var(--dim)]">{src.name}</span>
          <button type="button" aria-label="切り抜きをやめる" className="ml-auto flex h-9 w-9 min-h-0 shrink-0 items-center justify-center rounded-full hover:bg-[var(--bg)]"
            onClick={onCancel}>{Icons.x}</button>
        </div>
        <p className="mb-2 text-sm text-[var(--dim)]">枠をドラッグで移動、四隅で大きさを変えられます。</p>
        <div ref={boxRef} className="relative mx-auto touch-none select-none overflow-hidden rounded-lg bg-black"
          style={{ width: `min(100%, ${(52 * src.w) / src.h}dvh)`, aspectRatio: `${src.w} / ${src.h}` }}>
          <img src={src.url} alt="切り抜く画像" draggable={false} className="block h-full w-full" />
          <div tabIndex={0} aria-label="切り抜き範囲。ドラッグまたは矢印キーで移動"
            className="absolute cursor-move border-2 border-white outline-none focus-visible:border-[var(--accent)]"
            style={{
              left: `${rect.x * 100}%`, top: `${rect.y * 100}%`,
              width: `${rect.w * 100}%`, height: `${rect.h * 100}%`,
              boxShadow: "0 0 0 9999px rgba(0,0,0,.55)",
            }}
            onPointerDown={startDrag("move")}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 0.05 : 0.01;
              if (e.key === "ArrowLeft") { e.preventDefault(); nudge(-step, 0); }
              if (e.key === "ArrowRight") { e.preventDefault(); nudge(step, 0); }
              if (e.key === "ArrowUp") { e.preventDefault(); nudge(0, -step); }
              if (e.key === "ArrowDown") { e.preventDefault(); nudge(0, step); }
            }}>
            <span aria-hidden="true" className="absolute bottom-0 left-1/3 top-0 w-px bg-white/40" />
            <span aria-hidden="true" className="absolute bottom-0 left-2/3 top-0 w-px bg-white/40" />
            <span aria-hidden="true" className="absolute left-0 right-0 top-1/3 h-px bg-white/40" />
            <span aria-hidden="true" className="absolute left-0 right-0 top-2/3 h-px bg-white/40" />
            {corners.map((c) => (
              <button key={c.mode} type="button" aria-label={`切り抜き範囲の${c.label}をドラッグして大きさを変える（矢印キーでも可）`}
                className={`absolute flex h-9 w-9 min-h-0 touch-none items-center justify-center ${c.cls}`}
                onPointerDown={startDrag(c.mode)}
                onKeyDown={(e) => {
                  const step = e.shiftKey ? 0.05 : 0.01;
                  if (e.key === "ArrowRight") { e.preventDefault(); grow(step, 0); }
                  if (e.key === "ArrowLeft") { e.preventDefault(); grow(-step, 0); }
                  if (e.key === "ArrowDown") { e.preventDefault(); grow(0, step); }
                  if (e.key === "ArrowUp") { e.preventDefault(); grow(0, -step); }
                }}>
                <span aria-hidden="true" className="block h-4 w-4 rounded-[4px] border-2 border-[#2b2620] bg-white shadow" />
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="切り抜きの縦横比">
          {aspects.map(([label, asp]) => (
            <button key={label} type="button" aria-label={`縦横比を${label}にする`} aria-pressed={aspect === asp}
              className={`min-h-0 rounded-full px-3 py-1.5 text-sm ${aspect === asp ? "bg-[var(--text)] font-bold text-[var(--bg)]" : "bg-[var(--bg)] text-[var(--dim)]"}`}
              onClick={() => pickAspect(asp)}>{label}</button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" aria-label={purpose === "backdrop" ? "切り抜いて下地画像にする" : "切り抜いて壁に貼る"} className="rounded-lg bg-[var(--accent)] px-4 font-bold text-white"
            onClick={() => onConfirm(rect)}>{purpose === "backdrop" ? "切り抜いて下地にする" : "切り抜いて貼る"}</button>
          <button type="button" aria-label={purpose === "backdrop" ? "切り抜かずにそのまま下地画像にする" : "切り抜かずにそのまま壁に貼る"} className="rounded-lg bg-[var(--bg)] px-3"
            onClick={() => onConfirm({ x: 0, y: 0, w: 1, h: 1 })}>そのまま{purpose === "backdrop" ? "下地にする" : "貼る"}</button>
          <button type="button" aria-label="画像の追加をやめる" className="ml-auto rounded-lg px-3 text-[var(--dim)]"
            onClick={onCancel}>やめる</button>
        </div>
      </div>
    </div>
  );
}
