// Every note of the box, newest first. Below the dock on phones, on the side
// on a wide screen.
import type { PointerEvent as RPE, RefObject } from "react";
import { COLORS } from "../constants";
import { noteLabel } from "../model/geometry";
import type { Box, Kind, Note } from "../types";
import { Icons } from "./icons";

export function NoteBank({ box, noteById, canEdit, imageUrls, addOpen, setAddOpen, duplicate, setDuplicate, bankRef, listRef, startDrag, onOpen, onPlace, onCreate, onPickImage }: {
  box: Box;
  noteById: Map<string, Note>;
  canEdit: boolean;
  imageUrls: Record<string, string>;
  addOpen: boolean;
  setAddOpen: (v: boolean) => void;
  duplicate: boolean;
  setDuplicate: (v: boolean) => void;
  bankRef: RefObject<HTMLElement | null>;
  listRef: RefObject<HTMLDivElement | null>;
  startDrag: (e: RPE, n: Note) => void;
  onOpen: (noteId: string) => void;
  onPlace: (noteId: string, duplicate: boolean) => void;
  onCreate: (kind: Kind) => void;
  onPickImage: () => void;
}) {
  return (
      <aside ref={bankRef} aria-label="付箋バンク" className="relative z-20 flex shrink-0 flex-col border-t-2 border-[var(--wood)] bg-[var(--surface)] pb-safe lg:w-[300px] lg:border-l-2 lg:border-t-0 lg:pb-0">
        <div className="flex items-center gap-2 px-3 py-1.5">
          <strong className="text-sm">付箋バンク</strong>
          <span className="text-xs text-[var(--dim)]">{box.notes.length}</span>
          {canEdit && <div className="ml-auto flex rounded-full bg-[var(--bg)] p-0.5 text-xs" role="group" aria-label="貼り方">
            <button type="button" aria-label="ドラッグでそのまま貼る" aria-pressed={!duplicate}
              className={`min-h-0 rounded-full px-2.5 py-1 ${!duplicate ? "bg-[var(--surface)] font-bold shadow-sm" : "text-[var(--dim)]"}`}
              onClick={() => setDuplicate(false)}>そのまま</button>
            <button type="button" aria-label="ドラッグで複製して貼る" aria-pressed={duplicate}
              className={`min-h-0 rounded-full px-2.5 py-1 ${duplicate ? "bg-[var(--surface)] font-bold shadow-sm" : "text-[var(--dim)]"}`}
              onClick={() => setDuplicate(true)}>複製</button>
          </div>}
          {canEdit && (
            <button type="button" aria-label="付箋バンクに追加" aria-expanded={addOpen} title="バンクに追加"
              className="flex h-9 w-9 min-h-0 items-center justify-center rounded-full bg-[var(--bg)]"
              onClick={() => setAddOpen(!addOpen)}>{Icons.plus}</button>
          )}
        </div>
        {addOpen && (
          <div className="flex gap-1.5 px-3 pb-2 lg:flex-col">
            <button type="button" aria-label="小メモをバンクに入れる" className="min-w-0 flex-1 whitespace-nowrap rounded-lg bg-[#ffe98a] px-2 text-sm font-bold text-[#2b2620]"
              onClick={() => { setAddOpen(false); onCreate("short"); }}>小メモ</button>
            <button type="button" aria-label="折りたたみ長メモをバンクに入れる" className="min-w-0 flex-1 whitespace-nowrap rounded-lg bg-[#cdeffd] px-2 text-sm font-bold text-[#2b2620]"
              onClick={() => { setAddOpen(false); onCreate("long"); }}>折りたたみ長メモ</button>
            <button type="button" aria-label="画像をバンクに入れる" className="min-w-0 flex-1 whitespace-nowrap rounded-lg bg-[var(--bg)] px-2 text-sm"
              onClick={() => { setAddOpen(false); onPickImage(); }}>画像</button>
          </div>
        )}
        {/* Phone bank is a horizontal strip only. overflow-y must be
            explicitly hidden: with overflow-x:auto alone it computes to
            auto, and the safe-area padding inside the fixed height made
            the notes taller than the strip, so they could be scrolled
            (and rubber-banded) up and down. Safe-area padding now lives
            on the aside, below the strip. */}
        <div ref={listRef} className="no-scrollbar flex h-[96px] touch-pan-x items-start gap-2 overflow-x-auto overflow-y-hidden overscroll-x-contain px-3 pb-2 pt-1 lg:h-auto lg:flex-1 lg:touch-pan-y lg:flex-col lg:items-stretch lg:overflow-x-hidden lg:overflow-y-auto lg:pb-3">
          {box.notes.length === 0 && (
            <p className="self-center text-sm text-[var(--dim)]">
              {canEdit ? "まだ空です。＋から付箋や画像をためて、壁へドラッグしてください。" : "まだ空です。"}
            </p>
          )}
          {[...box.notes].reverse().map((n) => {
            const rest = n.text.split("\n").slice(1).join(" ");
            return (
            <div key={n.id} role="button" tabIndex={0}
              aria-label={canEdit
                ? `付箋「${noteLabel(n)}」。ドラッグで壁に貼る、タップで編集`
                : `付箋「${noteLabel(n)}」。タップで読む`}
              title={canEdit ? "ドラッグで壁に貼る／タップで編集" : "タップで読む"}
              className="note-paper relative h-[84px] w-[92px] shrink-0 cursor-grab touch-none select-none overflow-hidden rounded-[4px] p-2 text-[#2b2620] active:cursor-grabbing lg:h-auto lg:min-h-[64px] lg:w-full"
              style={{ background: COLORS[n.color] ?? COLORS.yellow }}
              onPointerDown={(e) => startDrag(e, n)}
              onContextMenu={(e) => e.preventDefault()}
              onKeyDown={(e) => {
                if (e.key === "Enter") { e.preventDefault(); onOpen(n.id); }
                if (e.key === " " && canEdit) { e.preventDefault(); onPlace(n.id, duplicate); }
              }}>
              <span aria-hidden="true" className="absolute right-1.5 top-1.5 rounded bg-white/60 px-1 text-[10px] font-bold text-[#5c5344]">
                {n.kind === "long" ? "長" : n.kind === "image" ? "画" : "短"}
              </span>
              {n.kind === "image" && n.imageKey && imageUrls[n.imageKey] && (
                <img src={imageUrls[n.imageKey]} alt={noteLabel(n)} draggable={false}
                  className="mb-1 h-9 w-full border-4 border-white object-cover lg:h-14" />
              )}
              <strong className="block truncate pr-[18px] text-sm">{noteLabel(n)}</strong>
              {rest && <span className="block truncate text-xs text-[#5c5344]">{rest}</span>}
              {n.parentId && <span className="block truncate text-[10px] text-[#7a6f5f]">複製（元: {noteById.get(n.parentId) ? noteLabel(noteById.get(n.parentId) as Note) : "付箋"}）</span>}
            </div>
            );
          })}
        </div>
        <p className="hidden px-3 pb-2 text-xs text-[var(--dim)] lg:block">
          {canEdit ? "ドラッグで壁に貼る（Altドラッグで複製）・タップで編集" : "タップで付箋を読む"}
        </p>
      </aside>
  );
}
