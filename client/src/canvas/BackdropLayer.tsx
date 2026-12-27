// Big images fixed under everything, layered in the order they were laid down.
import tangMapUrl from "../assets/tang-empire-c660.jpg";
import { validImageData } from "../model/normalize";
import type { Scene } from "./scene";

export function BackdropLayer({ scene, imageUrls }: { scene: Scene; imageUrls: Record<string, string> }) {
  const { wall, selection, canEdit, heldBy, g } = scene;
  return (
    <>
          {/* backdrops: big images fixed under everything, layered in
              the order they were laid down */}
          {wall.backdrops.map((bd, bdIndex) => {
            const pos = g.dragPos?.backdrop?.id === bd.id ? g.dragPos.backdrop : bd;
            const selected = selection?.type === "backdrop" && selection.id === bd.id;
            const holder = heldBy(`backdrop:${bd.id}`);
            return (
              <div key={bd.id} className="absolute" style={{ left: pos.x, top: pos.y, width: pos.w, height: pos.h, zIndex: -1 }}>
                {(bd.imageKey && imageUrls[bd.imageKey]) || validImageData(bd.imageData) || bd.builtinImage === "tang-660"
                  ? <img src={(bd.imageKey && imageUrls[bd.imageKey]) || (validImageData(bd.imageData) ? bd.imageData : tangMapUrl)} alt="壁の下地画像" draggable={false}
                      className="block h-full w-full select-none rounded-[4px] object-cover shadow-[0_10px_36px_rgba(60,45,20,.35)]"
                      style={{ opacity: bd.opacity, outline: selected ? "3px solid var(--accent)" : holder ? `3px solid ${holder.color}` : "1px solid rgba(60,45,20,.25)", outlineOffset: 2, pointerEvents: "none" }} />
                  : <div className="flex h-full w-full items-center justify-center rounded-[4px] bg-[#e8dcc4] text-[#7a6f5f]" style={{ opacity: bd.opacity }}>下地画像を読み込み中…</div>}
                {canEdit && (
                  <button type="button" aria-label={`下地画像${bdIndex + 1}を掴んで動かす`}
                    title="掴んで下地画像を動かす"
                    className="note-paper absolute -top-4 left-4 flex items-center gap-1 rounded-full bg-[var(--surface)] px-3 text-sm font-bold"
                    style={{ cursor: "grab", touchAction: "none" }}
                    onPointerDown={(e) => g.onBackdropDown(e, bd, "backdrop")}>
                    下地{wall.backdrops.length > 1 ? bdIndex + 1 : ""} ⠿
                  </button>
                )}
                {canEdit && selected && (
                  <button type="button" aria-label={`下地画像${bdIndex + 1}の大きさを変える`}
                    title="引っ張って大きさを変える"
                    className="absolute -bottom-3 -right-3 flex h-9 w-9 min-h-0 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow"
                    style={{ cursor: "nwse-resize", touchAction: "none" }}
                    onPointerDown={(e) => g.onBackdropDown(e, bd, "backdrop-resize")}>
                    ⤡
                  </button>
                )}
              </div>
            );
          })}
    </>
  );
}
