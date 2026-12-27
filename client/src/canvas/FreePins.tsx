import type { Scene } from "./scene";

export function FreePins({ scene }: { scene: Scene }) {
  const { wall, selection, yarnFrom, mode, canEdit, heldBy, g } = scene;
  return (
    <>
          {/* free pins */}
          {wall.pins.map((pin) => {
            const pos = g.dragPos?.pins[pin.id] ?? pin;
            const yarnHover = g.yarnDrag?.hover?.type === "pin" && g.yarnDrag.hover.id === pin.id;
            const yarnHeld = yarnFrom?.type === "pin" && yarnFrom.id === pin.id;
            const holder = heldBy(`pin:${pin.id}`);
            return (
              <button key={pin.id} type="button" data-endpoint={`pin:${pin.id}`}
                aria-label="ピン。引っ張って毛糸を結ぶ、ダブルタップで抜く"
                className="absolute flex h-10 w-10 min-h-0 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
                style={{ left: pos.x, top: pos.y, zIndex: 50, touchAction: "none", cursor: mode === "yarn" ? "crosshair" : "grab" }}
                onPointerDown={(e) => g.onPinDown(e, pin)}>
                <span aria-hidden="true" className="block h-[20px] w-[20px] rounded-full shadow"
                  style={{
                    background: "radial-gradient(circle at 35% 30%, #7ab8ff, #2456a6 70%)",
                    outline: yarnHover ? "4px solid #e67e22" : holder ? `3px solid ${holder.color}` : yarnHeld || (selection?.type === "pin" && selection.id === pin.id) ? "3px solid var(--accent)" : mode === "yarn" && canEdit ? "2px dashed rgba(192,57,43,.45)" : "none",
                    outlineOffset: 2,
                  }} />
              </button>
            );
          })}
    </>
  );
}
