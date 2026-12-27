import type { Backdrop } from "../types";

export function BackdropControls({ backdrop, canEdit, compact, index, onPatch, onReplace, onRemove, onClose }: {
  backdrop: Backdrop;
  canEdit: boolean;
  compact?: boolean;
  // Position in the wall's backdrop list, for naming this one of several.
  index?: number;
  onPatch: (patch: Partial<Backdrop>) => void;
  onReplace: () => void;
  onRemove: () => void;
  onClose?: () => void;
}) {
  const aspect = backdrop.h / backdrop.w;
  const name = `下地画像${index !== undefined && index >= 0 ? index + 1 : ""}`;
  return (
    <div>
      {!compact ? (
        <div className="flex items-center gap-1.5">
          <strong>{name}</strong>
          <span className="text-sm text-[var(--dim)]">左上の取っ手で移動、右下の丸で大きさ変更</span>
          {onClose && (
            <button type="button" aria-label="選択を閉じる" className="ml-auto rounded-lg px-2" onClick={onClose}>✕</button>
          )}
        </div>
      ) : (
        <strong className="text-sm">{name}</strong>
      )}
      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <label className="flex items-center gap-2 text-sm">大きさ
          <input type="range" aria-label={`${name}の大きさ`} min={240} max={3200} step={20}
            value={Math.round(backdrop.w)} disabled={!canEdit} className="w-36"
            onChange={(e) => {
              const w = Number(e.target.value);
              onPatch({ w, h: w * aspect });
            }} />
          <span className="text-xs text-[var(--dim)]">{Math.round(backdrop.w)}</span>
        </label>
        <label className="flex items-center gap-2 text-sm">濃さ
          <input type="range" aria-label={`${name}の濃さ`} min={0} max={100} step={5}
            value={Math.round(backdrop.opacity * 100)} disabled={!canEdit} className="w-28"
            onChange={(e) => onPatch({ opacity: Number(e.target.value) / 100 })} />
          <span className="text-xs text-[var(--dim)]">{Math.round(backdrop.opacity * 100)}%</span>
        </label>
        {canEdit && (
          <>
            <button type="button" aria-label={`${name}を差し替える`} className="rounded-lg bg-[var(--bg)] px-3"
              onClick={onReplace}>差し替える</button>
            <button type="button" aria-label={`${name}を外す`} className="rounded-lg bg-[var(--bg)] px-3 text-[var(--accent)]"
              onClick={onRemove}>外す</button>
          </>
        )}
      </div>
    </div>
  );
}
