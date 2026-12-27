// Three-way merge for board documents, so two people editing the same
// shared box at once don't clobber each other. `base` is the version both
// started from, `mine` the incoming edit, `theirs` the current stored one.
// Rules: a side that didn't change a value yields to the side that did;
// arrays of id-bearing objects (notes, walls, placements, pins, yarns,
// enclosures, tags) merge per id, so additions from both sides survive and
// a deletion only wins over an unchanged item; when both sides changed the
// same leaf differently, the incoming edit wins that leaf only.
// The client reconciles refetches with its own copy, client/src/merge.ts,
// so its bundle never imports server code. The two files must stay identical;
// tests/merge.test.ts checks that.

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

// Structural equality, key order ignored. Stops at the first difference,
// so comparing two large documents does not serialise them.
export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a)) {
    return Array.isArray(b) && a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  }
  if (isPlainObject(a)) {
    if (!isPlainObject(b)) return false;
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length &&
      keys.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
  }
  if (Array.isArray(b) || isPlainObject(b)) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

function hasId(v: unknown): v is Record<string, unknown> & { id: string } {
  return isPlainObject(v) && typeof v.id === "string";
}

function mergeIdArrays(
  base: unknown[], mine: unknown[], theirs: unknown[],
): unknown[] {
  const baseById = new Map(base.filter(hasId).map((x) => [x.id, x]));
  const mineById = new Map(mine.filter(hasId).map((x) => [x.id, x]));
  const theirsById = new Map(theirs.filter(hasId).map((x) => [x.id, x]));
  const result = new Map<string, unknown>();

  for (const [id, mineItem] of mineById) {
    const baseItem = baseById.get(id);
    const theirsItem = theirsById.get(id);
    if (theirsItem !== undefined) {
      result.set(id, merge3(baseItem, mineItem, theirsItem));
    } else if (baseItem === undefined) {
      result.set(id, mineItem); // I added it
    } else if (!deepEqual(mineItem, baseItem)) {
      result.set(id, mineItem); // they deleted it, I changed it: change wins
    }
    // else: they deleted it and I left it alone -> stays deleted
  }
  for (const [id, theirsItem] of theirsById) {
    if (result.has(id) || mineById.has(id)) continue;
    const baseItem = baseById.get(id);
    if (baseItem === undefined) {
      result.set(id, theirsItem); // they added it
    } else if (!deepEqual(theirsItem, baseItem)) {
      result.set(id, theirsItem); // I deleted it, they changed it
    }
    // else: I deleted it and they left it alone -> stays deleted
  }
  // My order first (it is the order I am looking at), then their additions.
  const ordered: unknown[] = [];
  for (const item of mine) if (hasId(item) && result.has(item.id)) ordered.push(result.get(item.id));
  for (const item of theirs)
    if (hasId(item) && result.has(item.id) && !mineById.has(item.id)) ordered.push(result.get(item.id));
  return ordered;
}

export function merge3(base: unknown, mine: unknown, theirs: unknown): unknown {
  if (deepEqual(mine, base)) return theirs;
  if (deepEqual(theirs, base)) return mine;
  if (deepEqual(mine, theirs)) return mine;

  if (Array.isArray(mine) && Array.isArray(theirs)) {
    const baseArr = Array.isArray(base) ? base : [];
    const allIdObjects = [...baseArr, ...mine, ...theirs].every(hasId);
    if (allIdObjects) return mergeIdArrays(baseArr, mine, theirs);
    return mine;
  }

  if (isPlainObject(mine) && isPlainObject(theirs)) {
    const baseObj = isPlainObject(base) ? base : {};
    const out: Record<string, unknown> = {};
    const keys = new Set([...Object.keys(baseObj), ...Object.keys(mine), ...Object.keys(theirs)]);
    for (const key of keys) {
      const inBase = key in baseObj, inMine = key in mine, inTheirs = key in theirs;
      if (inMine && inTheirs) {
        out[key] = merge3(baseObj[key], mine[key], theirs[key]);
      } else if (inMine && !inTheirs) {
        // Deleted by them (or added by me): keep unless I left it unchanged.
        if (!inBase || !deepEqual(mine[key], baseObj[key])) out[key] = mine[key];
      } else if (!inMine && inTheirs) {
        if (!inBase || !deepEqual(theirs[key], baseObj[key])) out[key] = theirs[key];
      }
      // Deleted by both: omit.
    }
    return out;
  }

  return mine;
}
