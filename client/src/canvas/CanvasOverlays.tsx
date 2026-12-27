// What floats over the wall in screen space: the empty-wall note, the memo
// card, other people's cursors, the hint line and the zoom level.
import type { useWallMemo } from "../hooks/useWallMemo";
import type { Endpoint, Mode, PresencePerson, View, Wall } from "../types";

// A card lying over the wall keeps its presses to itself. Otherwise the wall
// captures the pointer and the card's buttons never get their click.
const overlayProps = {
  "data-overlay": true,
  onPointerDown: (e: { stopPropagation: () => void }) => e.stopPropagation(),
};

export function CanvasOverlays({ wall, view, mode, canEdit, mayEdit, memo, panelOpen, hintVisible, notice, yarnFrom, others, dragging, onOpenMemo }: {
  wall: Wall;
  view: View;
  mode: Mode;
  canEdit: boolean;
  mayEdit: boolean;
  memo: ReturnType<typeof useWallMemo>;
  panelOpen: boolean;
  hintVisible: boolean;
  notice: string;
  yarnFrom: Endpoint | null;
  others: PresencePerson[];
  dragging: boolean;
  onOpenMemo: () => void;
}) {
  return (
    <>
        {wall.placements.length === 0 && wall.pins.length === 0 && wall.backdrops.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 text-center">
            <p className="max-w-sm text-[var(--dim)]">
              まっさらな壁です。<br />
              {canEdit
                ? "付箋バンクから付箋や画像をドラッグして貼るか、画像ボタンから下地画像を敷いて、その上に目印を置いてみてください。"
                : mayEdit
                  ? "下の「編集する」を押すと、付箋を貼ったり下地画像を敷いたりできます。"
                  : "まだ何も貼られていません。"}
            </p>
          </div>
        )}
        {/* The wall memo is a transient card: it appears when the wall is
            opened and when its name is tapped, then goes away by itself
            (or with ✕). It must not sit on the board covering notes.
            Tapping its body opens the memo editor panel. */}
        {wall.memo.trim() && memo.visible && !panelOpen && (
          <section aria-label="壁メモ"
            className="memo-pop note-paper absolute left-3 top-3 z-30 w-[min(56vw,260px)] rounded-[4px] border border-[#cbb98f] bg-[#fffdf4]/95 text-[#2b2620]"
            onPointerEnter={memo.pause} onPointerLeave={memo.resume}
            onFocus={memo.pause}
            {...overlayProps}
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) memo.resume(); }}>
            <div className="flex items-center gap-1 px-2.5 pt-1.5">
              <strong className="text-xs tracking-wide text-[#7a6f5f]">壁メモ</strong>
              <button type="button" aria-label="壁メモを閉じる"
                className="ml-auto flex h-7 w-7 min-h-0 items-center justify-center rounded-full text-sm text-[#7a6f5f] hover:bg-black/5"
                onClick={memo.hide}>✕</button>
            </div>
            <button type="button" aria-label={canEdit ? "壁メモを編集する" : "壁メモを開く"}
              className="block max-h-[20dvh] w-full overflow-y-auto whitespace-pre-wrap break-words px-2.5 pb-2.5 text-left text-[13px] leading-snug"
              onClick={onOpenMemo}>
              {wall.memo}
            </button>
          </section>
        )}
        {/* other people's cursors, in screen space so they stay readable */}
        {others.map((person) => person.x !== null && person.y !== null && (
          <div key={person.key} aria-hidden="true" className="pointer-events-none absolute z-40"
            style={{ left: person.x * view.sc + view.tx, top: person.y * view.sc + view.ty }}>
            <svg width="18" height="22" viewBox="0 0 18 22" style={{ filter: "drop-shadow(0 1px 2px rgba(0,0,0,.4))" }}>
              <path d="M2 1 L16 12 L9.5 13.5 L12.5 20 L9 21.5 L6 14.5 L2 18 Z" fill={person.color} stroke="#fff" strokeWidth="1.4" />
            </svg>
            <span className="absolute left-4 top-3 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold text-white shadow"
              style={{ background: person.color }}>
              {person.name ?? "編集中"}
            </span>
          </div>
        ))}
        {dragging && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-2 rounded-2xl border-[3px] border-dashed border-[var(--accent)]/60" />
        )}
        {(mode !== "move" || notice) && hintVisible && (
          <p className="pointer-events-none absolute bottom-2 left-3 max-w-[calc(100%-96px)] rounded-2xl bg-[var(--surface)]/90 px-3 py-1 text-sm text-[var(--dim)] shadow" role="status">
            {mode === "yarn" && (yarnFrom ? "毛糸の片端を持っています。結びたい付箋かピンをタップ（何もない所でピンを置いて結ぶこともできます）" : "付箋やピンを引っ張るか、2つタップして結んでください")}
            {mode === "pin" && "何もないところをタップするとピンを置きます"}
            {mode === "enclose" && "壁の上をドラッグしてざっと囲んでください"}
            {mode === "move" && notice}
          </p>
        )}
        <span className="absolute bottom-2 right-3 rounded bg-[var(--surface)]/80 px-2 py-0.5 text-xs text-[var(--dim)]">
          {Math.round(view.sc * 100)}%
        </span>
    </>
  );
}
