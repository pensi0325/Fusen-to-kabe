import { useRef } from "react";
import type { Doc } from "../types";

export interface BackupLink { url: string; name: string; size: number }

export function BackupPanel({ canEdit, exporting, importing, backupLink, confirmImport, onExport, onImportFile, onImport, onCancelImport, onClose }: {
  canEdit: boolean;
  exporting: boolean;
  importing: boolean;
  backupLink: BackupLink | null;
  confirmImport: Doc | null;
  onExport: () => void;
  onImportFile: (f: File) => void;
  onImport: () => void;
  onCancelImport: () => void;
  onClose: () => void;
}) {
  const importRef = useRef<HTMLInputElement>(null);
  return (
        <section aria-label="バックアップ" className="absolute inset-x-2 bottom-16 z-40 max-h-[60dvh] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 shadow-2xl">
          <div className="flex items-center py-2">
            <strong>バックアップ</strong>
            <button type="button" aria-label="バックアップパネルを閉じる" className="ml-auto rounded-lg px-2" onClick={onClose}>✕</button>
          </div>
          <div className="flex flex-wrap gap-2 pb-2">
            <button type="button" aria-label="バックアップJSONを書き出す" disabled={exporting}
              className="rounded-lg bg-[var(--wood)] px-3 font-bold text-white disabled:opacity-50" onClick={onExport}>
              {exporting ? "作成しています…" : "バックアップを書き出す（JSON・画像入り）"}
            </button>
            {canEdit && (
              <button type="button" aria-label="バックアップを読み戻す" className="rounded-lg bg-[var(--bg)] px-3"
                onClick={() => importRef.current?.click()} disabled={importing}>バックアップを読み戻す</button>
            )}
            <input ref={importRef} type="file" accept="application/json,.json" className="hidden" aria-label="バックアップファイルを選ぶ"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) onImportFile(f); e.target.value = ""; }} />
          </div>
          {backupLink && (
            <p className="pb-2">
              <a href={backupLink.url} download={backupLink.name}
                aria-label="作成したバックアップを保存する"
                className="inline-flex min-h-9 items-center rounded-lg border border-[var(--wood)] px-3 font-bold text-[var(--wood)]">
                作成したバックアップを保存（{Math.max(1, Math.round(backupLink.size / 1024))}KB）
              </a>
              <span className="mt-1 block text-xs text-[var(--dim)]">ダウンロードが始まらなかった時は、こちらをタップしてください。</span>
            </p>
          )}
          {canEdit && confirmImport && (
            <div className="mb-3 rounded-lg border border-[var(--accent)] p-3" role="alert">
              <p className="mb-2">読み戻すと、自分の個人ボックスが置き換わります（読み戻すボックス{confirmImport.boxes.length}個、共有ボックスはそのまま）。続けますか？</p>
              <div className="flex gap-2">
                <button type="button" aria-label="置き換えて読み戻す" className="rounded-lg bg-[var(--accent)] px-3 font-bold text-white"
                  disabled={importing} onClick={onImport}>{importing ? "読み戻しています…" : "置き換える"}</button>
                <button type="button" aria-label="読み戻しをやめる" className="rounded-lg bg-[var(--bg)] px-3"
                  disabled={importing} onClick={onCancelImport}>やめる</button>
              </div>
            </div>
          )}
          <p className="pb-3 text-sm text-[var(--dim)]">JSONは画像も含めた、今見えているボックスの全データです。読み戻すと自分の個人ボックスが置き換わり、共有ボックスには触りません。読み戻しは編集モードでできます。</p>
        </section>
  );
}
