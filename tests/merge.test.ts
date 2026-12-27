import { describe, expect, test } from "bun:test";
import { deepEqual, merge3 } from "../server/src/merge";

const notes = (...list: [string, string][]) => ({ notes: list.map(([id, text]) => ({ id, text })) });

describe("merge3", () => {
  test("additions from both sides survive", () => {
    const base = notes(["a", "1"]);
    expect(merge3(base, notes(["a", "1"], ["b", "mine"]), notes(["a", "1"], ["c", "theirs"])))
      .toEqual(notes(["a", "1"], ["b", "mine"], ["c", "theirs"]));
  });
  test("edits to different fields of one item both apply", () => {
    const base = { list: [{ id: "a", text: "t", color: "y" }] };
    expect(merge3(base, { list: [{ id: "a", text: "new", color: "y" }] }, { list: [{ id: "a", text: "t", color: "blue" }] }))
      .toEqual({ list: [{ id: "a", text: "new", color: "blue" }] });
  });
  test("the incoming edit wins only the leaf both changed", () => {
    const base = { a: "0", b: "0" };
    expect(merge3(base, { a: "mine", b: "0" }, { a: "theirs", b: "theirs" })).toEqual({ a: "mine", b: "theirs" });
  });
  test("a deletion wins over an unchanged item only", () => {
    const base = notes(["a", "1"], ["b", "2"]);
    expect(merge3(base, notes(["b", "2"]), base)).toEqual(notes(["b", "2"]));
    expect(merge3(base, notes(["b", "2"]), notes(["a", "edited"], ["b", "2"]))).toEqual(notes(["b", "2"], ["a", "edited"]));
    expect(merge3(base, notes(["a", "edited"], ["b", "2"]), notes(["b", "2"]))).toEqual(notes(["a", "edited"], ["b", "2"]));
  });
  test("an optional field removed on one side stays removed", () => {
    expect(merge3({ a: 1, dx: 5 }, { a: 1 }, { a: 2, dx: 5 })).toEqual({ a: 2 });
  });
});

test("client and server copies are identical", async () => {
  const read = (p: string) => Bun.file(new URL(p, import.meta.url)).text();
  expect(await read("../client/src/merge.ts")).toBe(await read("../server/src/merge.ts"));
});

describe("deepEqual", () => {
  test("ignores key order and tells shapes apart", () => {
    expect(deepEqual({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 })).toBe(true);
    expect(deepEqual({ a: 1 }, { a: 1, b: undefined })).toBe(false);
    expect(deepEqual([], {})).toBe(false);
    expect(deepEqual(null, {})).toBe(false);
    expect(deepEqual(1, "1")).toBe(false);
  });
});
