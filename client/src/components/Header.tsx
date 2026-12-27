import type { Box } from "../types";
import { Icons } from "./icons";

export function Header({ saveMsg, box, shared, present, onOpenBoxes }: {
  saveMsg: string;
  box: Box;
  shared: boolean;
  present: { id: string; name: string | null; owner: boolean }[];
  onOpenBoxes: () => void;
}) {
  return (
      <header className="z-30 border-b border-[var(--border)] bg-[var(--surface)] px-3 pt-safe">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center py-1.5">
          <span className="truncate text-xs text-[var(--dim)]" role="status">{saveMsg}</span>
          <button type="button" aria-label={`ボックス「${box.name}」。タップで別のボックスに切り替え`}
            title="タップでボックスを切り替え"
            className="flex min-w-0 items-center gap-1 rounded-full px-3 font-bold"
            onClick={onOpenBoxes}>
            <span className="max-w-[44vw] truncate text-lg">{box.name}</span>
            <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${shared ? "bg-[#1e8449] text-white" : "bg-[var(--bg)] text-[var(--dim)]"}`}>
              {shared ? "共有" : "個人"}
            </span>
            <span className="shrink-0 text-[var(--dim)] [&>svg]:h-4 [&>svg]:w-4">{Icons.chevron}</span>
          </button>
          <span className="flex items-center justify-end gap-1" aria-label="今このスペースを開いている人">
            {present.slice(0, 5).map((person) => (
              <span key={person.id} title={`${person.name ?? "名前なし"}${person.owner ? "（持ち主）" : ""}`}
                className="flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-sm"
                style={{ background: person.owner ? "var(--wood)" : "#2456a6" }}>
                {(person.name ?? "?").slice(0, 1)}
              </span>
            ))}
            {!present.length && (
              <span className="truncate text-xs text-[var(--dim)]">付箋{box.notes.length}・壁{box.walls.length}</span>
            )}
          </span>
        </div>
      </header>
  );
}
