import { describe, expect, test } from "bun:test";
import { backupFileName, parseBackup, prepareImport } from "../client/src/io/backup";
import { changedFields } from "../client/src/model/patch";
import { deleteNote, isTied, removePin, stickNote, tieYarn } from "../client/src/model/wallOps";
import { box } from "./fixtures";

const pin = { type: "pin" as const, id: "p" };

describe("wall edits", () => {
  test("yarn goes with what it was tied to", () => {
    const b = box("x", "a");
    const w = b.walls[0]!;
    stickNote(w, "s", "n0", 100, 100, [100, 60]);
    w.pins.push({ id: "p", x: 0, y: 0 });
    tieYarn(w, { type: "placement", id: "s" }, pin);
    expect(isTied(w, pin, { type: "placement", id: "s" })).toBe(true);
    removePin(w, "p");
    expect(w.yarns).toEqual([]);
    w.pins.push({ id: "p", x: 0, y: 0 });
    tieYarn(w, { type: "placement", id: "s" }, pin);
    deleteNote(b, "n0");
    expect([b.notes.length, w.placements.length, w.yarns.length]).toEqual([0, 0, 0]);
  });
  test("an editor writes back only what was changed in it", () => {
    expect(changedFields({ text: "a", color: "y" }, { text: "a", color: "blue" })).toEqual({ color: "blue" });
  });
});

describe("backup", () => {
  const withImage = () => {
    const b = box("x", "a");
    b.notes[0]!.imageData = "data:image/png;base64,AAAA";
    return { version: 1, boxes: [b] };
  };
  test("rejects files that would empty the board", () => {
    for (const text of ['{"boxes":[]}', '{"boxes":[1]}', "null", "{}"]) expect(() => parseBackup(text)).toThrow();
  });
  test("import gives boxes new ids and uploads images", async () => {
    const [b] = await prepareImport(withImage(), async () => "key");
    expect(b!.id).not.toBe("x");
    expect(b!.notes[0]).toMatchObject({ imageKey: "key" });
    expect(b!.notes[0]!.imageData).toBeUndefined();
  });
  test("a failed upload aborts instead of losing the picture", async () => {
    await expect(prepareImport(withImage(), async () => { throw new Error("no"); })).rejects.toThrow("中止");
  });
  test("file name uses the local date", () => {
    expect(backupFileName(new Date(2026, 0, 2, 3, 0))).toContain("2026-01-02");
  });
});
