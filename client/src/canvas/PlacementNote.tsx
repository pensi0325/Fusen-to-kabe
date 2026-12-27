// One note stuck on a wall. Memoised: panning, zooming or dragging something
// else does not re-render it.
import { memo, useLayoutEffect, useRef, type PointerEvent as RPE } from "react";
import { COLORS } from "../constants";
import { noteLabel, noteSize } from "../model/geometry";
import type { Note, Placement } from "../types";

// The same object for the life of the wall, so it never forces a re-render.
export interface PlacementActions {
  press: (e: RPE, p: Placement) => void;
  pinPress: (e: RPE, p: Placement) => void;
  open: (p: Placement) => void;
  fold: (p: Placement) => void;
  measure: (placementId: string, w: number, h: number) => void;
}

export const PlacementNote = memo(function PlacementNote({ p, n, parentLabel, x, y, folded, canEdit, highlighted, offered, yarnHover, holderColor, holderName, imageUrl, actions }: {
  p: Placement;
  n: Note;
  parentLabel: string | null;
  x: number;
  y: number;
  folded: boolean;
  canEdit: boolean;
  highlighted: boolean; // selected, or holding one end of a yarn
  offered: boolean; // yarn mode: can be tied to
  yarnHover: boolean;
  holderColor: string | undefined;
  holderName: string | null | undefined;
  imageUrl: string | undefined;
  actions: PlacementActions;
}) {
  const elementRef = useRef<HTMLDivElement>(null);
  // Yarn anchors need the rendered size (a photo's height depends on the
  // picture), so report it whenever it changes.
  const { measure } = actions;
  useLayoutEffect(() => {
    const el = elementRef.current;
    if (!el) return;
    const report = () => measure(p.id, el.offsetWidth, el.offsetHeight);
    report();
    const observer = new ResizeObserver(report);
    observer.observe(el, { box: "border-box" });
    return () => observer.disconnect();
  }, [p.id, measure]);

  const [w] = noteSize(n, folded);
  const lines = n.text.split("\n");
  const head = lines[0] ?? "";
  const rest = lines.slice(1).join("\n");
  const foldedLong = n.kind === "long" && folded;
  const pinSide = p.pinSide ?? "top";
    const pinPad = pinSide === "top" ? "px-2 pb-2 pt-5"
      : pinSide === "bottom" ? "px-2 pb-5 pt-2"
      : pinSide === "left" ? "py-2 pl-6 pr-2"
      : "py-2 pl-2 pr-6";
    const pinPosClass = pinSide === "top" ? "left-1/2 top-0 -translate-x-1/2 -translate-y-1/3"
      : pinSide === "bottom" ? "bottom-0 left-1/2 -translate-x-1/2 translate-y-1/3"
      : pinSide === "left" ? "left-0 top-1/2 -translate-x-1/3 -translate-y-1/2"
      : "right-0 top-1/2 translate-x-1/3 -translate-y-1/2";
  return (
      <div role="button" tabIndex={0} data-endpoint={`placement:${p.id}`}
        ref={elementRef}
        aria-label={canEdit
          ? `付箋「${noteLabel(n)}」。ドラッグで移動、ピンを引っ張ると毛糸、ダブルタップで編集`
          : `付箋「${noteLabel(n)}」`}
        className={`note-paper absolute cursor-grab select-none rounded-[3px] text-[#2b2620] active:cursor-grabbing ${pinPad}`}
        style={{
          left: x, top: y, width: w, zIndex: p.z + 10,
          background: COLORS[n.color] ?? COLORS.yellow,
          transform: `rotate(${p.rot}deg)`,
          outline: yarnHover ? "4px solid #e67e22" : holderColor ? `3px solid ${holderColor}` : highlighted ? "3px solid var(--accent)" : offered ? "2px dashed rgba(192,57,43,.45)" : "none",
          outlineOffset: 2,
          touchAction: "none",
        }}
        onPointerDown={(e) => actions.press(e, p)}
        onDoubleClick={() => { if (canEdit) actions.open(p); }}>
        {holderColor && (
          <span className="absolute -top-7 left-0 max-w-full truncate rounded-full px-2 py-0.5 text-[11px] font-bold text-white shadow"
            style={{ background: holderColor }}>
            {holderName ?? "編集中"}
          </span>
        )}
        <button type="button" aria-label={`付箋「${noteLabel(n)}」のピン（${{ top: "上", bottom: "下", left: "左", right: "右" }[pinSide]}）。引っ張って毛糸を結ぶ`}
          title="引っ張って毛糸を結ぶ（位置はダブルタップの編集で変えられます）"
          className={`absolute flex h-8 w-10 min-h-0 items-center justify-center rounded-full ${pinPosClass}`}
          style={{ touchAction: "none", cursor: "crosshair" }}
          onPointerDown={(e) => actions.pinPress(e, p)}>
          <span aria-hidden="true" className="block h-[17px] w-[17px] rounded-full shadow"
            style={{ background: "radial-gradient(circle at 35% 30%, #ff8a7a, #c0392b 70%)" }} />
        </button>
        {n.kind === "image" && (
          imageUrl
            ? <img src={imageUrl} alt={noteLabel(n)} className="mb-1 block w-full border-[5px] border-white object-cover" style={{ maxHeight: 128 }} draggable={false} />
            : <div className="mb-1 flex h-[104px] items-center justify-center border-[5px] border-white bg-[#e8dcc4] text-sm text-[#7a6f5f]">画像を読み込み中…</div>
        )}
        {head
          ? <strong className="block break-words text-[15px] leading-snug">{head}</strong>
          : <span className="block text-[15px] text-[#7a6f5f]">（空の付箋）</span>}
        {!foldedLong && rest && (
          <span className="block whitespace-pre-wrap break-words text-sm leading-snug">{rest}</span>
        )}
        {foldedLong && rest && <span className="block text-xs text-[#7a6f5f]">…続きあり</span>}
        {n.parentId && <span className="mt-0.5 block truncate text-[10px] text-[#7a6f5f]">複製（元: {parentLabel ?? "付箋"}）</span>}
        {n.kind === "long" && (
          <button type="button" aria-label={folded ? `付箋「${noteLabel(n)}」を開く` : `付箋「${noteLabel(n)}」を畳む`}
            title={folded ? "開く" : "畳む"}
            className="absolute -bottom-2 -right-2 flex h-7 w-7 min-h-0 items-center justify-center rounded-full bg-[#2b2620] text-sm font-bold text-white shadow"
            style={{ touchAction: "none" }}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => actions.fold(p)}>
            {folded ? "▸" : "▾"}
          </button>
        )}
      </div>
  );
});
