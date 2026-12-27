// No menu for a selected note: double-tap edits, the pin drags yarn, dragging
// back to the bank removes it. Only yarn (tags/arrow), enclosures (name) and
// backdrops need a small editor, floating over the wall so the canvas never
// jumps.
import type { Backdrop, Box, Enclosure, Wall, Yarn } from "../types";
import { BackdropControls } from "./BackdropControls";
import { YarnEditor } from "./YarnEditor";

export function SelectionPanel({ selEnc, selBackdrop, selBackdropIndex, selYarn, canEdit, editWall, onReplaceBackdrop, setNotice, onClose }: {
  selEnc: Enclosure | undefined;
  selBackdrop: Backdrop | undefined;
  selBackdropIndex: number;
  selYarn: Yarn | undefined;
  canEdit: boolean;
  editWall: (fn: (w: Wall, b: Box) => void, coalesceKey?: string) => void;
  onReplaceBackdrop: (id: string) => void;
  setNotice: (s: string) => void;
  onClose: () => void;
}) {
  return (
        <div className="absolute inset-x-2 bottom-16 z-40 max-h-[52dvh] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 shadow-2xl">
          <div className="py-2">
            {selEnc && (
              <div className="flex flex-wrap items-center gap-1.5">
                <label className="flex items-center gap-1">囲みの名前
                  <input aria-label="囲みの名前" value={selEnc.label} disabled={!canEdit} className="w-36 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2"
                    onChange={(e) => editWall((w) => { const enc = w.enclosures.find((x) => x.id === selEnc.id); if (enc) enc.label = e.target.value; }, `enc-label:${selEnc.id}`)} />
                </label>
                <span className="text-sm text-[var(--dim)]">ラベルを掴むと中ごと動き、四隅の丸い取っ手を引っ張ると大きさを変えられます</span>
                {canEdit && <button type="button" aria-label="囲みを外す" className="rounded-lg bg-[var(--bg)] px-3 text-[var(--accent)]"
                  onClick={() => { editWall((w) => { w.enclosures = w.enclosures.filter((x) => x.id !== selEnc.id); }); onClose(); }}>囲みを外す</button>}
                <button type="button" aria-label="選択を閉じる" className="ml-auto rounded-lg px-2" onClick={() => onClose()}>✕</button>
              </div>
            )}
            {selBackdrop && (
              <BackdropControls backdrop={selBackdrop} canEdit={canEdit} index={selBackdropIndex}
                onPatch={(patch) => editWall((w) => {
                  const bd = w.backdrops.find((x) => x.id === selBackdrop.id);
                  if (bd) Object.assign(bd, patch);
                }, `backdrop:${selBackdrop.id}:${Object.keys(patch).sort().join(",")}`)}
                onReplace={() => onReplaceBackdrop(selBackdrop.id)}
                onRemove={() => {
                  editWall((w) => { w.backdrops = w.backdrops.filter((x) => x.id !== selBackdrop.id); });
                  onClose(); setNotice("下地画像を外しました");
                }}
                onClose={() => onClose()} />
            )}
            {selYarn && (
              <YarnEditor key={selYarn.id} yarn={selYarn} readOnly={!canEdit}
                onChange={(fn) => editWall((w) => { const y = w.yarns.find((x) => x.id === selYarn.id); if (y) fn(y); })}
                onDelete={() => { editWall((w) => { w.yarns = w.yarns.filter((x) => x.id !== selYarn.id); }); onClose(); }}
                onClose={() => onClose()} />
            )}
          </div>
        </div>
  );
}
