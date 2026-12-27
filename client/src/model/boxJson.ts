// Box objects that are in the document are never mutated (every edit makes a
// new one), so their JSON can be computed once. Saving, undo and sync all
// compare boxes by this string.
import type { Box } from "../types";

const cache = new WeakMap<Box, string>();
export function boxJson(box: Box): string {
  let json = cache.get(box);
  if (json === undefined) {
    json = JSON.stringify(box);
    cache.set(box, json);
  }
  return json;
}
