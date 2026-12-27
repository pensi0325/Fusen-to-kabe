// The saved data format (box documents and the backup file) plus the small
// UI-only types shared between components. Fields of the saved format must
// never be renamed or removed; additions have to be optional.

export type Kind = "short" | "long" | "image";

// A note is one piece of text: the first line is what shows on the wall,
// the rest is there when it matters. title/body are legacy fields from the
// first version, merged into text on load.
export interface Note {
  id: string; kind: Kind; text: string; color: string;
  imageKey?: string; imageData?: string; parentId?: string;
  title?: string; body?: string;
}

export type PinSide = "top" | "bottom" | "left" | "right";
// pinSide: which edge of the stuck note its red pin sits on (default top),
// so yarn can leave from the side facing where it is going.
export interface Placement {
  id: string; noteId: string; x: number; y: number; rot: number; z: number;
  folded: boolean; pinSide?: PinSide;
}
export interface Pin { id: string; x: number; y: number }
export interface Endpoint { type: "placement" | "pin"; id: string }

// orientation: how the tag's label reads while it is a small/folded tag.
// Absent means the old default (folded explanation tags vertical, plain
// tags horizontal). An opened explanation always spreads out horizontal.
export type TagOrientation = "vertical" | "horizontal";
export interface Tag {
  id: string; text: string; body: string; folded: boolean;
  // How far the tag has been dragged from its home under the strand's
  // midpoint, so it can be moved out from behind whatever hides it while
  // still following the yarn when the endpoints move.
  dx?: number; dy?: number; orientation?: TagOrientation;
}
export interface Yarn {
  id: string; from: Endpoint; to: Endpoint;
  arrow: "none" | "forward" | "back" | "both"; tags: Tag[];
}
export interface Enclosure { id: string; x: number; y: number; w: number; h: number; label: string }

// A big image fixed under everything on a wall: a map, floor plan, or
// reference picture that notes, pins, and yarn are placed on top of.
// A wall can carry several, layered in array order.
export interface Backdrop {
  id: string; imageKey?: string; imageData?: string; builtinImage?: "tang-660";
  x: number; y: number; w: number; h: number; opacity: number;
}
export interface Wall {
  id: string; name: string; memo: string;
  placements: Placement[]; pins: Pin[]; yarns: Yarn[];
  enclosures: Enclosure[]; backdrops: Backdrop[];
  backdrop?: (Omit<Backdrop, "id"> & { id?: string }) | null; // legacy, read-only
}
export interface Box { id: string; name: string; notes: Note[]; walls: Wall[] }
export interface Doc { version: number; boxes: Box[] }

// ---------- UI state ----------
export type Mode = "move" | "yarn" | "pin" | "enclose";
export type Selection = { type: "placement" | "pin" | "yarn" | "enclosure" | "backdrop"; id: string } | null;
export type Corner = "nw" | "ne" | "sw" | "se";
export interface Point { x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }
export interface View { tx: number; ty: number; sc: number }
// Server-side facts about a box that are not part of the box document.
export interface BoxMeta { shared: boolean; mine: boolean; ownerName: string | null; rev: number }
export interface PresencePerson {
  key: string; name: string | null; boxId: string | null; wallId: string | null;
  x: number | null; y: number | null; holding: string | null; color: string; self: boolean;
}
export type CropRect = Rect; // fractions of the image
export interface CropSource { url: string; name: string; w: number; h: number }
export type ImagePurpose = "note" | "backdrop";
