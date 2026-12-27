// Wall name, wall memo, and the list of backdrops.
import type { Box, Wall } from "../types";
import { BackdropControls } from "./BackdropControls";

export function MemoPanel({ wall, canEdit, editWall, onPickBackdrop, onBackdropRemoved, setNotice, onClose }: {
  wall: Wall;
  canEdit: boolean;
  editWall: (fn: (w: Wall, b: Box) => void, coalesceKey?: string) => void;
  onPickBackdrop: (replaceId?: string) => void;
  onBackdropRemoved: (id: string) => void;
  setNotice: (s: string) => void;
  onClose: () => void;
}) {
  return (
        <section aria-label="壁メモと下地画像" className="absolute inset-x-2 bottom-16 z-40 max-h-[60dvh] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 shadow-2xl">
          <div className="flex flex-wrap items-center gap-2 py-2">
            <label className="flex items-center gap-1 font-bold">壁の名前
              <input aria-label="壁の名前" value={wall.name} disabled={!canEdit} className="w-36 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 font-normal"
                onChange={(e) => editWall((w) => { w.name = e.target.value; }, `wall-name:${wall.id}`)} />
            </label>
            {canEdit && <span className="text-xs text-[var(--dim)]">壁の消去は上の壁名を長押し</span>}
            <button type="button" aria-label="壁メモを閉じる" className="ml-auto rounded-lg px-2" onClick={() => onClose()}>✕</button>
          </div>
          <label className="block pb-3 text-sm text-[var(--dim)]">この壁は何のための壁？
            <textarea aria-label="壁メモの本文" value={wall.memo} rows={3} disabled={!canEdit}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2 text-base text-[var(--text)]"
              placeholder="例: 創作のネタ同士の関係を見る壁"
              onChange={(e) => editWall((w) => { w.memo = e.target.value; }, `wall-memo:${wall.id}`)} />
          </label>
          <div className="border-t border-[var(--border)] py-3">
            <strong className="text-sm">下地画像{wall.backdrops.length > 0 ? `（${wall.backdrops.length}枚）` : ""}</strong>
            <p className="mb-2 text-sm text-[var(--dim)]">地図や間取り、設定画を大きく敷いて、その上に付箋・ピン・毛糸で目印を置けます。何枚でも敷けます。</p>
            {wall.backdrops.map((bd, i) => (
              <div key={bd.id} className="mb-2 rounded-xl border border-[var(--border)] px-2.5 py-2">
                <BackdropControls backdrop={bd} canEdit={canEdit} compact index={i}
                  onPatch={(patch) => editWall((w) => {
                    const target = w.backdrops.find((x) => x.id === bd.id);
                    if (target) Object.assign(target, patch);
                  }, `backdrop:${bd.id}:${Object.keys(patch).sort().join(",")}`)}
                  onReplace={() => { onClose(); onPickBackdrop(bd.id); }}
                  onRemove={() => {
                    editWall((w) => { w.backdrops = w.backdrops.filter((x) => x.id !== bd.id); });
                    onBackdropRemoved(bd.id);
                    setNotice("下地画像を外しました");
                  }} />
              </div>
            ))}
            {canEdit ? (
              <button type="button" aria-label="下地画像を追加する" className="rounded-lg bg-[var(--bg)] px-3"
                onClick={() => { onClose(); onPickBackdrop(); }}>
                {wall.backdrops.length ? "下地画像をもう1枚敷く" : "下地画像を選ぶ"}
              </button>
            ) : wall.backdrops.length === 0 ? (
              <p className="text-sm text-[var(--dim)]">この壁には下地画像がありません。</p>
            ) : null}
          </div>
        </section>
  );
}
