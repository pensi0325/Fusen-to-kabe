// Yarn is drawn in screen space, in an SVG the size of the wall. The old
// 12000x12000 world-space SVG hit-tested fine but its strokes were dropped by
// the phone's rasterizer, so the yarn existed yet was invisible. Screen space
// also keeps the yarn a constant, readable thickness at any zoom. Layer order:
// above placements (photos included, so the string reads across them) and
// below the tags and pins that hang on it.
import { yarnCurve } from "../model/geometry";
import type { Scene } from "./scene";

export function YarnLayer({ scene, onSelect }: { scene: Scene; onSelect: (yarnId: string) => void }) {
  const { wall, selection, canEdit, view, anchor, g } = scene;
  return (
        <svg className="absolute inset-0 h-full w-full" style={{ pointerEvents: "none" }} aria-hidden="true">
          {wall.yarns.map((y) => {
            const aw = anchor(y.from), bw = anchor(y.to);
            if (!aw || !bw) return null;
            const a = { x: aw.x * view.sc + view.tx, y: aw.y * view.sc + view.ty };
            const b = { x: bw.x * view.sc + view.tx, y: bw.y * view.sc + view.ty };
            const curve = yarnCurve(a, b, view.sc);
            const d = curve.d;
            // The arrowhead belongs to the board, so it scales with the
            // zoom like the notes do; only the yarn strand itself keeps
            // a constant readable thickness. It sits on the curve a
            // little before the pin, pointing along the curve's own
            // direction there — aiming from the sagging control point
            // made it lean sideways against the note it pointed at.
            const curvePoint = (t: number) => ({
              x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * curve.cx + t * t * b.x,
              y: (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * curve.cy + t * t * b.y,
            });
            const arrowHead = (forward: boolean) => {
              const len = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
              const back = Math.min(0.22, (34 * view.sc) / len);
              const tTip = forward ? 1 - back * 0.35 : back * 0.35;
              const tBase = forward ? 1 - back : back;
              const tip = curvePoint(tTip);
              const base = curvePoint(tBase);
              const ang = Math.atan2(tip.y - base.y, tip.x - base.x);
              const wing = 17 * view.sc;
              return `M${tip.x} ${tip.y} L${tip.x - Math.cos(ang - 0.45) * wing} ${tip.y - Math.sin(ang - 0.45) * wing} M${tip.x} ${tip.y} L${tip.x - Math.cos(ang + 0.45) * wing} ${tip.y - Math.sin(ang + 0.45) * wing}`;
            };
            const selected = selection?.type === "yarn" && selection.id === y.id;
            return (
              <g key={y.id}>
                <path d={d} fill="none" stroke="transparent" strokeWidth={28}
                  style={{ pointerEvents: canEdit ? "stroke" : "none", cursor: "pointer" }}
                  onPointerDown={(e) => { e.stopPropagation(); onSelect(y.id); }} />
                <path d={d} fill="none" stroke={selected ? "#e05a4a" : "#c0392b"} strokeWidth={selected ? 5 : 3.5} strokeLinecap="round" style={{ pointerEvents: "none" }} />
                {(y.arrow === "forward" || y.arrow === "both") && <path d={arrowHead(true)} stroke="#c0392b" strokeWidth={3.5 * view.sc} fill="none" strokeLinecap="round" style={{ pointerEvents: "none" }} />}
                {(y.arrow === "back" || y.arrow === "both") && <path d={arrowHead(false)} stroke="#c0392b" strokeWidth={3.5 * view.sc} fill="none" strokeLinecap="round" style={{ pointerEvents: "none" }} />}
              </g>
            );
          })}
          {g.yarnDrag && (() => {
            const aw = anchor(g.yarnDrag.from);
            if (!aw) return null;
            const a = { x: aw.x * view.sc + view.tx, y: aw.y * view.sc + view.ty };
            const bx = g.yarnDrag.x * view.sc + view.tx, by = g.yarnDrag.y * view.sc + view.ty;
            const mx = (a.x + bx) / 2;
            const my = (a.y + by) / 2 + Math.min(70 * view.sc, Math.hypot(bx - a.x, by - a.y) * 0.12 + 10 * view.sc);
            return (
              <g style={{ pointerEvents: "none" }}>
                <path d={`M${a.x} ${a.y} Q${mx} ${my} ${bx} ${by}`} fill="none"
                  stroke="#e05a4a" strokeWidth={3.5} strokeDasharray="7 6" strokeLinecap="round" />
                <circle cx={bx} cy={by} r={7} fill="#e05a4a" />
              </g>
            );
          })()}
        </svg>
  );
}
