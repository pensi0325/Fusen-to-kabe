// Dashed frames. The frame lets the pointer through so what is inside can be
// grabbed; only the name label and the corner handles take it.
import type { Corner } from "../types";
import type { Scene } from "./scene";

export function EnclosureLayer({ scene, onResize }: {
  scene: Scene;
  onResize: (id: string, corner: Corner, dx: number, dy: number) => void;
}) {
  const { wall, selection, canEdit, view, g } = scene;
  // Corner handles keep a constant on-screen size at any zoom.
  const handleSize = Math.min(110, 36 / view.sc);
  return (
    <>
          {/* enclosures */}
          {[...wall.enclosures, ...(g.tempRect ? [g.tempRect] : [])].map((enc) => {
            const at = g.dragPos?.enc?.id === enc.id ? g.dragPos.enc : enc;
            return (
            <div key={enc.id} className="absolute rounded-[22px] border-[3px] border-dashed"
              style={{
                left: at.x, top: at.y, width: at.w, height: at.h,
                borderColor: selection?.type === "enclosure" && selection.id === enc.id ? "var(--accent)" : "rgba(138,109,75,.8)",
                background: "rgba(255,250,240,.22)", pointerEvents: "none", zIndex: selection?.type === "enclosure" && selection.id === enc.id ? 60 : 0,
              }}>
              {enc.id !== "temp" && (
                <button type="button" aria-label={`囲み「${enc.label}」を掴んで動かす`}
                  className="note-paper absolute -top-4 left-4 rounded-full bg-[var(--surface)] px-3 font-bold"
                  style={{ pointerEvents: "auto", cursor: "grab", touchAction: "none" }}
                  onPointerDown={(e) => g.onEnclosureDown(e, enc)}>
                  {enc.label} ⠿
                </button>
              )}
              {enc.id !== "temp" && canEdit && selection?.type === "enclosure" && selection.id === enc.id &&
                ([
                  { corner: "nw", name: "左上", cursor: "nwse-resize", pos: { left: -handleSize / 2, top: -handleSize / 2 } },
                  { corner: "ne", name: "右上", cursor: "nesw-resize", pos: { right: -handleSize / 2, top: -handleSize / 2 } },
                  { corner: "sw", name: "左下", cursor: "nesw-resize", pos: { left: -handleSize / 2, bottom: -handleSize / 2 } },
                  { corner: "se", name: "右下", cursor: "nwse-resize", pos: { right: -handleSize / 2, bottom: -handleSize / 2 } },
                ] as const).map((hd) => (
                  <button key={hd.corner} type="button"
                    aria-label={`囲み「${enc.label}」の${hd.name}の角を引っ張って大きさを変える`}
                    title="引っ張って囲みの大きさを変える（矢印キーでも調整）"
                    className="absolute flex min-h-0 items-center justify-center rounded-full bg-[var(--accent)] shadow"
                    style={{
                      ...hd.pos, width: handleSize, height: handleSize,
                      border: `${Math.max(2, 3 / view.sc)}px solid #fff`,
                      pointerEvents: "auto", cursor: hd.cursor, touchAction: "none",
                    }}
                    onPointerDown={(e) => g.onCornerDown(e, enc, hd.corner)}
                    onKeyDown={(e) => {
                      const step = e.shiftKey ? 40 : 10;
                      const dx = e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0;
                      const dy = e.key === "ArrowDown" ? step : e.key === "ArrowUp" ? -step : 0;
                      if (!dx && !dy) return;
                      e.preventDefault();
                      onResize(enc.id, hd.corner, dx, dy);
                    }}>
                    <span className="block rounded-full bg-white" style={{ width: handleSize / 3, height: handleSize / 3 }} />
                  </button>
                ))}
            </div>
          );
          })}
    </>
  );
}
