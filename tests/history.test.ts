import { describe, expect, test } from "bun:test";
import { boxJson } from "../client/src/model/boxJson";
import { canStep, emptyHistory, record, step, type History } from "../client/src/model/history";
import type { Box } from "../client/src/types";
import { box, clone } from "./fixtures";

function edit(h: History, b: Box, fn: (b: Box) => void, at = 0, coalesceKey?: string): Box {
  const next = clone(b);
  fn(next);
  record(h, { boxId: b.id, before: boxJson(b), after: boxJson(next), wallId: "w1", at, coalesceKey });
  return next;
}
const texts = (b: Box) => b.notes.map((n) => n.text);

describe("undo / redo", () => {
  test("undo keeps a collaborator's later change to something else", () => {
    const h = emptyHistory();
    let b = edit(h, box("x", "a", "b"), (d) => { d.notes[0]!.text = "mine"; });
    b = clone(b);
    b.notes[1]!.text = "theirs";
    const undone = step(h, "undo", b);
    expect(undone.status === "applied" && texts(undone.box)).toEqual(["a", "theirs"]);
    const redone = undone.status === "applied" ? step(h, "redo", undone.box) : undone;
    expect(redone.status === "applied" && texts(redone.box)).toEqual(["mine", "theirs"]);
  });
  test("a step someone else already replaced is dropped", () => {
    const h = emptyHistory();
    let b = edit(h, box("x", "a"), (d) => { d.notes = []; });
    b = box("x", "a");
    expect(step(h, "undo", b).status).toBe("superseded");
    expect(canStep(h, "undo", "x")).toBe(false);
  });
  test("a burst of typing is one step", () => {
    const h = emptyHistory();
    let b = box("x", "");
    for (let i = 1; i <= 5; i++) b = edit(h, b, (d) => { d.notes[0]!.text = "abcde".slice(0, i); }, i * 100, "text");
    expect(h.undo).toHaveLength(1);
    const undone = step(h, "undo", b);
    expect(undone.status === "applied" && texts(undone.box)).toEqual([""]);
  });
  test("steps of one box are invisible from another", () => {
    const h = emptyHistory();
    edit(h, box("x", "a"), (d) => { d.name = "n"; });
    expect(step(h, "undo", box("y")).status).toBe("empty");
  });
});
