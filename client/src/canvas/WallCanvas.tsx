// The infinite wall: dotted background, the layers on it (bottom to top:
// backdrops, enclosures, notes, yarn, tags, pins) and what floats over it.
import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { noteLabel } from "../model/geometry";
import type { Corner, Note, Placement, Point, View } from "../types";
import { BackdropLayer } from "./BackdropLayer";
import { EnclosureLayer } from "./EnclosureLayer";
import { FreePins } from "./FreePins";
import { PlacementNote, type PlacementActions } from "./PlacementNote";
import type { Scene } from "./scene";
import { YarnLayer } from "./YarnLayer";
import { YarnTags } from "./YarnTags";

export function WallCanvas({ scene, containerRef, noteById, imageUrls, onOpenNote, onFold, onMeasure, onResizeEnclosure, onSelectYarn, children }: {
  scene: Scene;
  containerRef: RefObject<HTMLDivElement | null>;
  noteById: Map<string, Note>;
  imageUrls: Record<string, string>;
  onOpenNote: (p: Placement) => void;
  onFold: (p: Placement) => void;
  onMeasure: (placementId: string, w: number, h: number) => void;
  onResizeEnclosure: (id: string, corner: Corner, dx: number, dy: number) => void;
  onSelectYarn: (id: string) => void;
  children: ReactNode;
}) {
  const { wall, view, mode, canEdit, selection, yarnFrom, g, heldBy } = scene;

  const latest = useRef({ g, onOpenNote, onFold });
  latest.current = { g, onOpenNote, onFold };
  const actions = useMemo<PlacementActions>(() => ({
    press: (e, p) => latest.current.g.onPlacementDown(e, p),
    pinPress: (e, p) => latest.current.g.onNotePinDown(e, p),
    open: (p) => latest.current.onOpenNote(p),
    fold: (p) => latest.current.onFold(p),
    measure: onMeasure,
  }), [onMeasure]);

  // Wheel zooms around the cursor. A native listener, because React's is
  // passive and a trackpad pinch would zoom the whole page as well.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as Element).closest("[data-overlay]")) return; // let cards scroll
      e.preventDefault();
      if (e.deltaY) latest.current.g.zoomAt(e.clientX, e.clientY, e.deltaY < 0);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [containerRef]);

  const worldStyle = (v: View) => ({ transform: `translate(${v.tx}px,${v.ty}px) scale(${v.sc})`, transformOrigin: "0 0" });
  const position = (p: Placement): Point => g.dragPos?.placements[p.id] ?? p;

  return (
    <div ref={containerRef} role="application" aria-label={`壁「${wall.name}」のキャンバス`}
      className="relative flex-1 touch-none overflow-hidden"
      style={{
        background: "var(--wall)",
        backgroundImage: "radial-gradient(var(--border) 1.2px, transparent 1.2px)",
        backgroundSize: `${28 * view.sc}px ${28 * view.sc}px`,
        backgroundPosition: `${view.tx}px ${view.ty}px`,
        cursor: mode === "move" ? "grab" : "crosshair",
      }}
      onPointerDown={g.onBackgroundDown} onPointerMove={g.onMove} onPointerUp={g.onUp} onPointerCancel={g.onCancel}>
      <div className="absolute left-0 top-0" style={worldStyle(view)}>
        <BackdropLayer scene={scene} imageUrls={imageUrls} />
        <EnclosureLayer scene={scene} onResize={onResizeEnclosure} />
        {wall.placements.map((p) => {
          const n = noteById.get(p.noteId);
          if (!n) return null;
          const pos = position(p);
          const parent = n.parentId ? noteById.get(n.parentId) : undefined;
          const holder = heldBy(`placement:${p.id}`);
          return (
            <PlacementNote key={p.id} p={p} n={n} parentLabel={parent ? noteLabel(parent) : null}
              x={pos.x} y={pos.y} folded={scene.placementFolded(p)} canEdit={canEdit}
              highlighted={(selection?.type === "placement" && selection.id === p.id) || (yarnFrom?.type === "placement" && yarnFrom.id === p.id)}
              offered={mode === "yarn" && canEdit}
              yarnHover={g.yarnDrag?.hover?.type === "placement" && g.yarnDrag.hover.id === p.id}
              holderColor={holder?.color} holderName={holder?.name}
              imageUrl={n.imageKey ? imageUrls[n.imageKey] : undefined}
              actions={actions} />
          );
        })}
      </div>
      <YarnLayer scene={scene} onSelect={onSelectYarn} />
      <div className="absolute left-0 top-0" style={worldStyle(view)}>
        <YarnTags scene={scene} />
        <FreePins scene={scene} />
      </div>
      {children}
    </div>
  );
}
