// The note following the finger while it is dragged out of the bank.
import { COLORS } from "../constants";
import { noteLabel } from "../model/geometry";
import type { Note } from "../types";

export interface Ghost { noteId: string; x: number; y: number }

export function DragGhost({ ghost: dragGhost, note: n, imageUrls }: { ghost: Ghost; note: Note; imageUrls: Record<string, string> }) {
  return (
          <div aria-hidden="true" className="note-paper pointer-events-none fixed z-[60] w-[108px] rounded-[4px] p-2 text-[#2b2620]"
            style={{
              left: dragGhost.x, top: dragGhost.y,
              transform: "translate(-50%,-50%) rotate(-3deg) scale(1.04)",
              background: COLORS[n.color] ?? COLORS.yellow,
            }}>
            {n.kind === "image" && n.imageKey && imageUrls[n.imageKey] && (
              <img src={imageUrls[n.imageKey]} alt="" draggable={false} className="mb-1 h-12 w-full border-4 border-white object-cover" />
            )}
            <strong className="block truncate text-sm">{noteLabel(n)}</strong>
            {n.text.split("\n").slice(1).join(" ") && (
              <span className="block truncate text-xs text-[#5c5344]">{n.text.split("\n").slice(1).join(" ")}</span>
            )}
          </div>
  );
}
