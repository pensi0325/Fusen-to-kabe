// The box switcher: open, create, rename, share and delete boxes.
import { useState } from "react";
import type { Box, BoxMeta } from "../types";
import { Icons } from "./icons";

export function BoxSheet({ boxes, box, meta, canEdit, readOnly, viewMode, onClose, onOpen, onNew, onExample, onRename, onShare, onDelete }: {
  boxes: Box[];
  box: Box;
  meta: Record<string, BoxMeta>;
  canEdit: boolean;
  readOnly: boolean;
  viewMode: boolean;
  onClose: () => void;
  onOpen: (b: Box) => void;
  onNew: () => void;
  onExample: (lang: "en" | "ja") => void;
  onRename: (name: string) => void;
  onShare: (shared: boolean) => void;
  onDelete: () => void;
}) {
  // The sheet is unmounted on close, so the reconfirm never lingers.
  const [confirmDelete, setConfirmDelete] = useState(false);
  const boxMeta = meta[box.id];
  return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 pb-safe sm:items-center" role="dialog" aria-label="ボックスの切り替え">
          <button type="button" aria-label="ボックス切り替えを閉じる" className="absolute inset-0" onClick={onClose} />
          <div className="relative mb-3 max-h-full w-[min(96vw,440px)] overflow-y-auto rounded-2xl bg-[var(--surface)] p-4 shadow-2xl">
            <div className="flex items-center">
              <strong className="text-lg">ボックス</strong>
              <button type="button" aria-label="閉じる" className="ml-auto flex h-9 w-9 min-h-0 items-center justify-center rounded-full hover:bg-[var(--bg)]"
                onClick={onClose}>{Icons.x}</button>
            </div>
            <p className="mt-1 text-sm text-[var(--dim)]">
              個人ボックスは自分だけのもの。共有にすると、このスペースを共有した相手も見て編集できます（同時編集でも互いの変更は消えません）。
            </p>
            <ul className="mt-2 space-y-1.5">
              {boxes.map((b) => {
                const m = meta[b.id];
                return (
                <li key={b.id}>
                  <button type="button" aria-label={`ボックス「${b.name}」を開く`} aria-current={b.id === box.id || undefined}
                    className={`flex w-full items-center gap-2 rounded-xl px-3 py-1 text-left ${b.id === box.id ? "bg-[var(--wood)] font-bold text-white" : "bg-[var(--bg)]"}`}
                    onClick={() => onOpen(b)}>
                    <span className="min-w-0 flex-1 truncate">{b.name}</span>
                    <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${m?.shared ? "bg-[#1e8449] text-white" : "bg-[var(--surface)] text-[var(--dim)]"}`}>
                      {m?.shared ? "共有" : "個人"}
                    </span>
                    {m && !m.mine && (
                      <span className="shrink-0 text-xs opacity-80">{m.ownerName ?? "相手"}のボックス</span>
                    )}
                    <span className="shrink-0 text-xs opacity-80">付箋{b.notes.length}・壁{b.walls.length}</span>
                    {b.id === box.id && <span className="[&>svg]:h-4 [&>svg]:w-4">{Icons.check}</span>}
                  </button>
                </li>
                );
              })}
            </ul>
            {!readOnly && !viewMode && (
              <button type="button" aria-label="新しいボックスを作る"
                className="mt-2 w-full rounded-xl border border-dashed border-[var(--border)] px-3 py-1"
                onClick={onNew}>＋ 新しいボックス（個人）</button>
            )}
            {!readOnly && !viewMode && (
              <button type="button" aria-label="日本語の見本ボックス「見本：唐、660年ごろ」を開く、なければ追加する"
                className="mt-2 w-full rounded-xl border border-dashed border-[var(--border)] px-3 py-1"
                onClick={() => onExample("ja")}>＋ 見本ボード：唐、660年ごろ（日本語の見本）</button>
            )}
            {!readOnly && !viewMode && (
              <button type="button" aria-label="英語の見本ボックス Example Tang China を開く、なければ追加する"
                className="mt-2 w-full rounded-xl border border-dashed border-[var(--border)] px-3 py-1"
                onClick={() => onExample("en")}>＋ Example board: Tang China, c. 660（英語の見本）</button>
            )}
            <label className="mt-4 block text-sm text-[var(--dim)]">現在のボックス名
              <input aria-label="ボックスの名前" value={box.name} disabled={!canEdit}
                className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-base text-[var(--text)]"
                onChange={(e) => onRename(e.target.value)} />
            </label>
            {boxMeta && !boxMeta.mine && (
              <p className="mt-3 rounded-lg bg-[var(--bg)] px-3 py-2 text-sm text-[var(--dim)]">
                {boxMeta.ownerName ?? "相手"}さんの共有ボックスです。ここでの編集は、開いている全員の画面にそのまま反映されます。
              </p>
            )}
            {boxMeta?.mine && !readOnly && !viewMode && (
              <div className="mt-3 rounded-xl border border-[var(--border)] p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm">このボックスの共有</strong>
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${boxMeta.shared ? "bg-[#1e8449] text-white" : "bg-[var(--bg)] text-[var(--dim)]"}`}>
                    {boxMeta.shared ? "共有中" : "個人"}
                  </span>
                  <button type="button"
                    aria-label={boxMeta.shared ? "共有をやめて個人ボックスに戻す" : "このボックスを共有する"}
                    className={`ml-auto min-h-0 rounded-full px-3 py-1.5 text-sm font-bold ${boxMeta.shared ? "bg-[var(--bg)] text-[var(--text)]" : "bg-[#1e8449] text-white"}`}
                    onClick={() => onShare(!boxMeta.shared)}>
                    {boxMeta.shared ? "個人に戻す" : "共有する"}
                  </button>
                </div>
                <p className="mt-1.5 text-sm text-[var(--dim)]">
                  {boxMeta.shared
                    ? "スペースを共有した相手が、このボックスの付箋・壁・毛糸をいつでも編集できます。個人に戻すと相手の画面から消えます（ほかの個人ボックスは見えません）。"
                    : "「共有する」を押すまでは自分だけのボックスです。共有すると、スペースを共有した相手もこのボックスを編集できるようになります。"}
                </p>
              </div>
            )}
            {boxMeta?.mine && !viewMode && boxes.length > 1 && (
              confirmDelete ? (
                <div className="mt-3 flex flex-wrap gap-2" role="alert">
                  <button type="button" aria-label="本当にこのボックスを削除する" className="rounded-lg bg-[var(--accent)] px-3 font-bold text-white"
                    onClick={() => { setConfirmDelete(false); onDelete(); }}>本当に削除（付箋も壁も消えます）</button>
                  <button type="button" aria-label="ボックス削除をやめる" className="rounded-lg bg-[var(--bg)] px-3"
                    onClick={() => setConfirmDelete(false)}>やめる</button>
                </div>
              ) : (
                <button type="button" aria-label="このボックスを削除" className="mt-3 rounded-lg px-2 text-[var(--accent)]"
                  onClick={() => setConfirmDelete(true)}>このボックスを削除</button>
              )
            )}
          </div>
        </div>
  );
}
