import { describe, expect, test } from "bun:test";
import { boxJson } from "../client/src/model/boxJson";
import { applySaved, initialDoc, isDirty, reconcile, takeServer, type Base, type ServerBox } from "../client/src/model/sync";
import type { Box } from "../client/src/types";
import { box, clone } from "./fixtures";

const server = (b: Box, rev: number): ServerBox => ({ id: b.id, doc: boxJson(clone(b)), rev, mine: true, shared: true });
const loaded = () => {
  const base: Base = new Map();
  const doc = initialDoc([server(box("x", "a", "b"), 1)], base, (id) => box(id), () => "new");
  return { base, doc };
};
const texts = (b: Box) => b.notes.map((n) => n.text);
const changed = (b: Box, i: number, text: string) => { const n = clone(b); n.notes[i]!.text = text; return n; };

describe("reconcile", () => {
  test("unsaved edits merge with the server's newer version", () => {
    const { base, doc } = loaded();
    const local = { ...doc, boxes: [changed(doc.boxes[0]!, 0, "mine")] };
    const next = reconcile(local, [server(changed(doc.boxes[0]!, 1, "theirs"), 2)], base);
    expect(texts(next.boxes[0]!)).toEqual(["mine", "theirs"]);
    expect(isDirty(next.boxes[0]!, base)).toBe(true);
  });
  test("an answer older than what we have is ignored", () => {
    const { base, doc } = loaded();
    const newer = reconcile(doc, [server(changed(doc.boxes[0]!, 0, "v3"), 3)], base);
    expect(reconcile(newer, [server(changed(doc.boxes[0]!, 0, "v2"), 2)], base)).toBe(newer);
  });
  test("a box deleted or unshared on the server disappears; a new local one stays", () => {
    const { base, doc } = loaded();
    const local = { ...doc, boxes: [...doc.boxes, box("fresh")] };
    expect(reconcile(local, [], base).boxes.map((b) => b.id)).toEqual(["fresh"]);
  });
});

describe("a refetch while my save is in flight", () => {
  const flight = () => {
    const { base, doc } = loaded();
    const sent = changed(doc.boxes[0]!, 0, "sent");
    const deferred = new Map<string, ServerBox>();
    const during = (local: Box, srv: ServerBox) =>
      reconcile({ ...doc, boxes: [local] }, [srv], base, new Set(["x"]), deferred).boxes[0]!;
    return { base, doc, sent, deferred, during };
  };
  test("my own echo does not undo what I changed back meanwhile", () => {
    const { base, doc, sent, during } = flight();
    const reverted = changed(sent, 0, "a");
    const local = during(reverted, server(sent, 2));
    const next = applySaved(local, boxJson(sent), { rev: 2, doc: boxJson(sent) }, base);
    expect(texts(next)).toEqual(texts(doc.boxes[0]!));
    expect(isDirty(next, base)).toBe(true);
  });
  test("a later save by someone else is taken in after the answer", () => {
    const { base, sent, deferred, during } = flight();
    const local = during(sent, server(changed(sent, 1, "theirs"), 3));
    const saved = applySaved(local, boxJson(sent), { rev: 2, doc: boxJson(sent) }, base);
    expect(texts(takeServer(saved, deferred.get("x")!, base))).toEqual(["sent", "theirs"]);
  });
  test("typing into a new box survives its first echo", () => {
    const base: Base = new Map();
    const fresh = box("y", "typed after sending");
    const sent = box("y", "");
    const out = reconcile({ version: 1, boxes: [fresh] }, [server(sent, 1)], base, new Set(["y"]));
    expect(out.boxes[0]).toBe(fresh);
  });
});

describe("applySaved", () => {
  test("keeps edits made while the save was in flight", () => {
    const { base, doc } = loaded();
    const sent = changed(doc.boxes[0]!, 0, "sent");
    const later = changed(sent, 1, "typed later");
    const merged = changed(sent, 0, "sent");
    const next = applySaved(later, boxJson(sent), { rev: 2, doc: boxJson(merged) }, base);
    expect(texts(next)).toEqual(["sent", "typed later"]);
  });
  test("a late response does not roll back a newer version", () => {
    const { base, doc } = loaded();
    const newer = reconcile(doc, [server(changed(doc.boxes[0]!, 0, "v3"), 3)], base).boxes[0]!;
    expect(applySaved(newer, boxJson(doc.boxes[0]!), { rev: 2, doc: boxJson(doc.boxes[0]!) }, base)).toBe(newer);
    expect(base.get("x")!.rev).toBe(3);
  });
});
