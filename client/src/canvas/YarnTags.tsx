// Yarn tags hang from the strand's actual midpoint: the tag's top edge sits on
// the curve, with a small red knot where the yarn passes through, so it reads
// as attached. A tag can be dragged away from that spot (out from behind
// whatever hides it); a thin thread from the midpoint knot keeps the
// attachment readable, and the offset follows the yarn when its ends move.
// A small or folded tag reads vertical or horizontal as chosen for it; an
// opened explanation spreads wide and horizontal so it reads like a card.
// The vertical writing mode lives on the label span, not the button: on the
// button it packed the columns against the right edge.
import { TAG_VERTICAL_MAX_H } from "../constants";
import { estimateTagHeight, tagOrientation, yarnCurve } from "../model/geometry";
import type { Scene } from "./scene";

export function YarnTags({ scene }: { scene: Scene }) {
  const { wall, canEdit, anchor, tagFolded, heldBy, g } = scene;
  return (
    <>
          {wall.yarns.flatMap((y) => {
            const a = anchor(y.from), b = anchor(y.to);
            if (!a || !b) return [];
            const curve = yarnCurve(a, b);
            const mx = curve.midX;
            const my = curve.midY;
            // Tags stack downward from the midpoint; estimate each one's
            // height so a tall vertical strip doesn't bury the next tag.
            let stackY = 0;
            const tagOffsets = y.tags.map((t) => {
              const offset = stackY;
              stackY += estimateTagHeight({ ...t, folded: tagFolded(t) }) + 8;
              return offset;
            });
            return y.tags.map((t, i) => {
              const dragging = g.tagDrag?.tagId === t.id ? g.tagDrag : null;
              const dx = dragging ? dragging.dx : (t.dx ?? 0);
              const dy = dragging ? dragging.dy : (t.dy ?? 0);
              const homeTop = my - 3 + (tagOffsets[i] ?? 0);
              const effFoldedTag = tagFolded(t);
              const foldedTag = !!t.body && effFoldedTag;
              const openTag = !!t.body && !effFoldedTag;
              const verticalTag = !openTag && tagOrientation(t) === "vertical";
              const left = mx + dx;
              const top = homeTop + dy;
              const moved = Math.hypot(dx, dy) > 8;
              const holder = heldBy(`tag:${t.id}`);
              return (
                <div key={t.id}>
                  {moved && (
                    <>
                      <div aria-hidden="true" className="absolute h-[2px] rounded-full bg-[#c0392b]/75"
                        style={{
                          left: mx, top: my, width: Math.hypot(left - mx, top - my), zIndex: 39,
                          transform: `rotate(${Math.atan2(top - my, left - mx)}rad)`, transformOrigin: "0 50%",
                        }} />
                      <span aria-hidden="true" className="absolute block h-[9px] w-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full shadow"
                        style={{ left: mx, top: my, zIndex: 39, background: "radial-gradient(circle at 35% 30%, #ff8a7a, #c0392b 70%)" }} />
                    </>
                  )}
                  <button type="button"
                    aria-label={`札「${t.text}」${t.body ? (effFoldedTag ? "を開く" : "を畳む") : ""}${canEdit ? "。ドラッグで位置を動かせる" : ""}`}
                    className={`note-paper absolute min-h-0 rounded-[3px] border border-[#cbb98f] bg-[#fffdf4] text-sm leading-snug text-[#2b2620] ${
                      verticalTag
                        ? `flex min-w-[42px] items-start justify-center px-2 pt-3.5 ${foldedTag ? "pb-6" : "pb-3"}`
                        : openTag
                          ? "w-[340px] whitespace-pre-wrap px-3 py-2 text-left"
                          : "max-w-[260px] whitespace-pre-wrap px-2.5 py-1.5 text-left"
                    }`}
                    style={{
                      left, top, transform: "translateX(-50%) rotate(-2deg)", zIndex: 40,
                      // The world container has no width, so shrink-to-fit
                      // would crush the tag to its longest word; size to
                      // the label instead, capped for horizontal tags.
                      width: openTag ? 340 : "max-content",
                      maxWidth: verticalTag || openTag ? undefined : 260,
                      touchAction: "none", cursor: canEdit ? "grab" : "pointer",
                      outline: holder ? `3px solid ${holder.color}` : dragging ? "3px solid var(--accent)" : "none",
                      outlineOffset: 2,
                    }}
                    onClick={() => g.onTagClick(y.id, t.id)}
                    onPointerDown={(e) => g.onTagDown(e, y.id, t)}>
                    {(i === 0 || moved) && (
                      <span aria-hidden="true" className="absolute left-1/2 top-0 block h-[9px] w-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full shadow"
                        style={{ background: "radial-gradient(circle at 35% 30%, #ff8a7a, #c0392b 70%)" }} />
                    )}
                    {verticalTag ? (
                      <>
                        <span className="block whitespace-pre-wrap"
                          style={{
                            writingMode: "vertical-rl", textOrientation: "mixed",
                            letterSpacing: "0.08em", lineHeight: 1.45,
                            maxHeight: TAG_VERTICAL_MAX_H,
                          }}>{t.text}</span>
                        {foldedTag && (
                          <span aria-hidden="true"
                            className="absolute bottom-1 left-1/2 -translate-x-1/2 text-xs leading-none text-[#7a6f5f]">▾</span>
                        )}
                      </>
                    ) : openTag ? (
                      <>
                        <strong className="block">{t.text}</strong>
                        <span className="mt-1 block whitespace-pre-wrap">{t.body}</span>
                      </>
                    ) : foldedTag ? (
                      <span className="flex items-start gap-1">
                        <span>{t.text}</span>
                        <span aria-hidden="true" className="shrink-0 text-xs leading-5 text-[#7a6f5f]">▾</span>
                      </span>
                    ) : (
                      t.text
                    )}
                  </button>
                </div>
              );
            });
          })}

    </>
  );
}
