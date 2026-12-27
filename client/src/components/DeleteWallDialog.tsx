// Reconfirm after a long-press on a wall name.
import type { Wall } from "../types";

export function DeleteWallDialog({ target, last, onConfirm, onClose }: {
  target: Wall;
  last: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 pb-safe" role="alertdialog" aria-label="壁の消去確認">
          <div className="w-[min(92vw,400px)] rounded-2xl bg-[var(--surface)] p-4 shadow-2xl">
            {last ? (
              <>
                <strong className="text-lg">最後の壁です</strong>
                <p className="mt-1 text-sm text-[var(--dim)]">最後の壁は消去できません。先に新しい壁を作ってから、こちらを長押ししてください。</p>
                <div className="mt-3 flex justify-end">
                  <button type="button" aria-label="わかった" className="rounded-lg bg-[var(--bg)] px-4"
                    onClick={() => onClose()}>わかった</button>
                </div>
              </>
            ) : (
              <>
                <strong className="text-lg">壁「{target.name}」を消去しますか？</strong>
                <p className="mt-1 text-sm text-[var(--dim)]">
                  貼ってある付箋{target.placements.length}枚・毛糸{target.yarns.length}本・囲み{target.enclosures.length}つも一緒に消えます。付箋の原本はバンクに残ります。
                </p>
                <div className="mt-3 flex justify-end gap-2">
                  <button type="button" aria-label="壁の消去をやめる" className="rounded-lg bg-[var(--bg)] px-4"
                    onClick={() => onClose()}>やめる</button>
                  <button type="button" aria-label="壁を消去する" className="rounded-lg bg-[var(--accent)] px-4 font-bold text-white"
                    onClick={onConfirm}>消去する</button>
                </div>
              </>
            )}
          </div>
        </div>
  );
}
