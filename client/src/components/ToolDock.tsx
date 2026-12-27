// The bottom menu, icons only. The edit/view switch is always at the far end.
import type { ReactNode } from "react";
import type { Mode } from "../types";
import { Icons } from "./icons";

export type Panel = "none" | "memo" | "backup";

export function ToolDock({ canEdit, mayEdit, mode, canUndo, canRedo, imageMenu, panel, onMode, onUndo, onRedo, onNewNote, onImageMenu, onMemo, onFit, onBackup, onEdit, onLook }: {
  canEdit: boolean;
  mayEdit: boolean;
  mode: Mode;
  canUndo: boolean;
  canRedo: boolean;
  imageMenu: boolean;
  panel: Panel;
  onMode: (m: Mode) => void;
  onUndo: () => void;
  onRedo: () => void;
  onNewNote: () => void;
  onImageMenu: () => void;
  onMemo: () => void;
  onFit: () => void;
  onBackup: () => void;
  onEdit: () => void;
  onLook: () => void;
}) {
  return (
      <nav aria-label="ツール" className="z-30 flex items-center justify-center gap-0 border-t-2 border-[var(--wood)] bg-[var(--surface)] px-0.5 py-1.5 min-[400px]:gap-0.5 sm:gap-1 sm:px-2">
        {canEdit && ([
          ["move", Icons.move, "移動"],
          ["yarn", Icons.yarn, "毛糸"],
          ["pin", Icons.pin, "ピン"],
          ["enclose", Icons.enclose, "囲む"],
        ] as [Mode, ReactNode, string][]).map(([m, icon, label]) => (
          <button key={m} type="button" aria-label={`${label}モード`} aria-pressed={mode === m} title={label}
            onClick={() => onMode(m)}
            className={`flex h-11 w-[26px] min-[390px]:w-[30px] min-[430px]:w-8 min-[470px]:w-9 shrink-0 min-h-0 items-center justify-center rounded-xl sm:w-11 ${mode === m ? "bg-[var(--text)] text-[var(--bg)] shadow" : "text-[var(--dim)] hover:bg-[var(--bg)]"}`}>
            {icon}
          </button>
        ))}
        {canEdit && <span aria-hidden="true" className="mx-0.5 hidden h-7 w-px bg-[var(--border)] min-[470px]:block sm:mx-1" />}
        {canEdit && (
          <button type="button" aria-label="一つ戻る" title="一つ戻る（Ctrl+Z）" disabled={!canUndo}
            className="flex h-11 w-[26px] min-[390px]:w-[30px] min-[430px]:w-8 min-[470px]:w-9 shrink-0 min-h-0 items-center justify-center rounded-xl text-[var(--dim)] hover:bg-[var(--bg)] disabled:opacity-30 disabled:hover:bg-transparent sm:w-11"
            onClick={onUndo}>{Icons.undo}</button>
        )}
        {canEdit && (
          <button type="button" aria-label="やり直す" title="やり直す（Ctrl+Shift+Z）" disabled={!canRedo}
            className="flex h-11 w-[26px] min-[390px]:w-[30px] min-[430px]:w-8 min-[470px]:w-9 shrink-0 min-h-0 items-center justify-center rounded-xl text-[var(--dim)] hover:bg-[var(--bg)] disabled:opacity-30 disabled:hover:bg-transparent sm:w-11"
            onClick={onRedo}>{Icons.redo}</button>
        )}
        {canEdit && <>
        <button type="button" aria-label="新しい付箋を作って壁に貼る" title="新しい付箋"
          className="flex h-11 w-[26px] min-[390px]:w-[30px] min-[430px]:w-8 min-[470px]:w-9 shrink-0 min-h-0 items-center justify-center rounded-xl sm:w-11 bg-[#ffe98a] text-[#2b2620] shadow-sm"
          onClick={onNewNote}>{Icons.notePlus}</button>
        <button type="button" aria-label="画像を貼る" title="画像を貼る" aria-expanded={imageMenu}
          className={`flex h-11 w-[26px] min-[390px]:w-[30px] min-[430px]:w-8 min-[470px]:w-9 shrink-0 min-h-0 items-center justify-center rounded-xl sm:w-11 ${imageMenu ? "bg-[var(--text)] text-[var(--bg)]" : "text-[var(--dim)] hover:bg-[var(--bg)]"}`}
          onClick={onImageMenu}>{Icons.image}</button>
        </>}
        <span aria-hidden="true" className="mx-0.5 hidden h-7 w-px bg-[var(--border)] min-[470px]:block sm:mx-1" />
        <button type="button" aria-label="壁メモを開く" aria-pressed={panel === "memo"} title="壁メモ"
          className={`flex h-11 w-[26px] min-[390px]:w-[30px] min-[430px]:w-8 min-[470px]:w-9 shrink-0 min-h-0 items-center justify-center rounded-xl sm:w-11 ${panel === "memo" ? "bg-[var(--text)] text-[var(--bg)]" : "text-[var(--dim)] hover:bg-[var(--bg)]"}`}
          onClick={onMemo}>{Icons.memo}</button>
        <button type="button" aria-label="全体を表示" title="全体を表示"
          className="flex h-11 w-[26px] min-[390px]:w-[30px] min-[430px]:w-8 min-[470px]:w-9 shrink-0 min-h-0 items-center justify-center rounded-xl sm:w-11 text-[var(--dim)] hover:bg-[var(--bg)]"
          onClick={onFit}>{Icons.fit}</button>
        <button type="button" aria-label="バックアップ" aria-pressed={panel === "backup"} title="バックアップ"
          className={`flex h-11 w-[26px] min-[390px]:w-[30px] min-[430px]:w-8 min-[470px]:w-9 shrink-0 min-h-0 items-center justify-center rounded-xl sm:w-11 ${panel === "backup" ? "bg-[var(--text)] text-[var(--bg)]" : "text-[var(--dim)] hover:bg-[var(--bg)]"}`}
          onClick={onBackup}>{Icons.archive}</button>
        {/* The edit/view toggle sits at the far end of the dock, in the
            same spot in both modes: 編集する while looking, an eye to go
            back to 見るだけ while editing (labelled once there's room). */}
        <span aria-hidden="true" className="mx-0.5 hidden h-7 w-px bg-[var(--border)] min-[470px]:block sm:mx-1" />
        {mayEdit && !canEdit && (
          <button type="button" aria-label="編集モードに入る" title="編集モードに入る"
            className="ml-1 flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 font-bold text-white shadow [&>svg]:h-5 [&>svg]:w-5"
            onClick={onEdit}>
            {Icons.pencil}編集する
          </button>
        )}
        {canEdit && (
          <button type="button" aria-label="見るだけモードに戻る" title="見るだけモードに戻る"
            className="ml-0.5 flex h-11 w-[26px] shrink-0 items-center justify-center gap-1.5 rounded-xl text-[var(--dim)] hover:bg-[var(--bg)] min-[390px]:w-[30px] min-[430px]:w-8 min-[470px]:w-9 sm:w-auto sm:px-3"
            onClick={onLook}>
            {Icons.eye}
            <span className="hidden text-sm font-bold sm:inline">見るだけ</span>
          </button>
        )}
        {!mayEdit && (
          <span className="ml-1 shrink-0 rounded-full bg-[var(--bg)] px-2.5 py-1 text-xs font-bold text-[var(--dim)]">見るだけ</span>
        )}
      </nav>
  );
}
