import { describe, expect, test } from "bun:test";
import { normalizeBox } from "../client/src/model/normalize";
import type { Box } from "../client/src/types";

// The shape early versions saved: title/body, a single backdrop, no lists.
const old = () => ({
  id: "b", name: "古い",
  notes: [{ id: "n", kind: "short", color: "yellow", title: "題", body: "本文" }],
  walls: [{ id: "w", name: "壁", backdrop: { x: 0, y: 0, w: 100, h: 80, opacity: 1, imageKey: "k" } }],
}) as unknown as Box;

describe("normalizeBox", () => {
  test("reads old data", () => {
    const b = normalizeBox(old());
    expect(b.notes[0]!.text).toBe("題\n本文");
    expect(b.walls[0]!.backdrops).toEqual([{ x: 0, y: 0, w: 100, h: 80, opacity: 1, imageKey: "k", id: "bd-w" }]);
    expect(b.walls[0]!.placements).toEqual([]);
    expect(b.walls[0]!.memo).toBe("");
  });
  test("a second pass changes nothing", () => {
    const once = JSON.stringify(normalizeBox(old()));
    expect(JSON.stringify(normalizeBox(JSON.parse(once)))).toBe(once);
  });
  test("drops external image URLs", () => {
    const b = old();
    b.notes[0]!.imageData = "https://example.com/track.png";
    expect(normalizeBox(b).notes[0]!.imageData).toBeUndefined();
  });
});
