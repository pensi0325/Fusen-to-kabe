import { expect, test } from "bun:test";
import { imageKeysOf, sniffImage } from "../server/src/images";

const bytes = (...parts: (string | number[])[]) =>
  Uint8Array.from(parts.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)));

test("the four allowed formats are recognised by their first bytes", () => {
  expect(sniffImage(bytes([0x89], "PNG\r\n", [0x1a, 0x0a]))).toBe("image/png");
  expect(sniffImage(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
  expect(sniffImage(bytes("GIF89a"))).toBe("image/gif");
  expect(sniffImage(bytes("GIF87a"))).toBe("image/gif");
  expect(sniffImage(bytes("RIFF", [1, 2, 3, 4], "WEBP"))).toBe("image/webp");
});

test("everything else is refused", () => {
  expect(sniffImage(bytes('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBeNull();
  expect(sniffImage(bytes("BM", [0, 0, 0, 0]))).toBeNull();
  expect(sniffImage(bytes("RIFF", [1, 2, 3, 4], "WAVE"))).toBeNull();
  expect(sniffImage(bytes())).toBeNull();
});

test("image keys come from notes, backdrop lists and the older single backdrop", () => {
  const doc = JSON.stringify({
    notes: [{ imageKey: "a" }, null, { text: "no picture" }],
    walls: [{ backdrops: [{ imageKey: "b" }] }, { backdrop: { imageKey: "c" } }, null],
  });
  expect([...imageKeysOf(doc)].sort()).toEqual(["a", "b", "c"]);
  expect(imageKeysOf("not json").size).toBe(0);
  expect(imageKeysOf("null").size).toBe(0);
});
