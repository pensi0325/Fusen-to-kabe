// What the layers of one wall need to draw themselves.
import type { PresencePerson, Endpoint, Mode, Placement, Point, Selection, Tag, View, Wall } from "../types";
import type { Gestures } from "./useCanvasGestures";

export interface Scene {
  wall: Wall;
  view: View;
  mode: Mode;
  canEdit: boolean;
  selection: Selection;
  yarnFrom: Endpoint | null;
  g: Gestures;
  heldBy: (holding: string) => PresencePerson | undefined;
  // Where the yarn attached to a note or pin ends, in world coordinates.
  anchor: (ep: Endpoint) => Point | null;
  tagFolded: (t: Tag) => boolean;
  placementFolded: (p: Placement) => boolean;
}
