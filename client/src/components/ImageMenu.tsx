// One image button, two ways to use the picture.
import type { ImagePurpose } from "../types";
import { Icons } from "./icons";

export function ImageMenu({ onPick, onClose }: { onPick: (p: ImagePurpose) => void; onClose: () => void }) {
  return (
        <div className="absolute bottom-16 left-1/2 z-40 w-[min(92vw,340px)] -translate-x-1/2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-2xl" role="menu" aria-label="画像の貼り方">
          <button type="button" role="menuitem" aria-label="写真付箋として貼る"
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-[var(--bg)]"
            onClick={() => onPick("note")}>
            <span className="text-[var(--dim)]">{Icons.image}</span>
            <span><strong className="block">写真付箋として貼る</strong>
            <span className="block text-xs text-[var(--dim)]">切り抜いて、付箋と同じように動かせます</span></span>
          </button>
          <button type="button" role="menuitem" aria-label="下地画像を敷く"
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-[var(--bg)]"
            onClick={() => onPick("backdrop")}>
            <span className="text-[var(--dim)]">{Icons.backdrop}</span>
            <span><strong className="block">下地画像を敷く</strong>
            <span className="block text-xs text-[var(--dim)]">地図や間取りを敷いて、その上に目印を置けます。何枚でも敷けます</span></span>
          </button>
          <button type="button" aria-label="画像メニューを閉じる"
            className="w-full rounded-xl px-3 py-1 text-sm text-[var(--dim)] hover:bg-[var(--bg)]"
            onClick={onClose}>やめる</button>
        </div>
  );
}
