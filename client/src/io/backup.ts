// The backup is one JSON file with every visible box and its images inside.
import tangMapUrl from "../assets/tang-empire-c660.jpg";
import { normalizeBox, validImageData } from "../model/normalize";
import type { Backdrop, Box, Doc, Note } from "../types";
import { errorMessage, uid } from "../util";

const imagesOf = (box: Box): (Note | Backdrop)[] => [...box.notes, ...box.walls.flatMap((w) => w.backdrops)];

export const imageKeys = (doc: Doc) =>
  [...new Set(doc.boxes.flatMap((b) => imagesOf(b).map((x) => x.imageKey)).filter((k): k is string => !!k))];

// Only server-resolved blob URLs and the bundled map are ever fetched; a
// document-supplied external URL never is.
async function fetchDataUri(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    return validImageData(data) ? data : null;
  } catch {
    return null;
  }
}

// A copy of the document with images embedded. `missing` counts pictures
// that could not be fetched, so the person can be told.
export async function embedImages(doc: Doc, urls: Record<string, string>): Promise<{ doc: Doc; missing: number }> {
  const copy = structuredClone(doc);
  let missing = 0;
  for (const box of copy.boxes) {
    for (const item of imagesOf(box)) {
      const builtin = "builtinImage" in item && item.builtinImage === "tang-660";
      if (!item.imageKey && !builtin) continue; // none, or already inline
      const url = item.imageKey ? urls[item.imageKey] : tangMapUrl;
      const data = url ? await fetchDataUri(url) : null;
      if (!data) { missing++; continue; }
      item.imageData = data;
      if ("builtinImage" in item) delete item.builtinImage;
    }
  }
  return { doc: copy, missing };
}

export function backupFileName(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `付箋と壁-バックアップ-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.json`;
}

export function parseBackup(text: string): Doc {
  const parsed = JSON.parse(text) as Partial<Doc> | null;
  const isObject = (v: unknown) => typeof v === "object" && v !== null && !Array.isArray(v);
  if (!parsed || !Array.isArray(parsed.boxes) || !parsed.boxes.every(isObject)) throw new Error("形式が違います");
  if (!parsed.boxes.length) throw new Error("ボックスが1つも入っていません");
  return parsed as Doc;
}

// Turn a backup into boxes ready to save: images uploaded again, box ids
// fresh so an import can never take over someone's box. If any picture fails
// to upload this throws, because going on would replace the current boxes
// with copies that have lost it.
export async function prepareImport(imported: Doc, upload: (dataBase64: string, mimeType: string) => Promise<string>): Promise<Box[]> {
  const boxes = structuredClone(imported.boxes).map(normalizeBox);
  for (const box of boxes) {
    box.id = uid();
    for (const item of imagesOf(box)) {
      if (!item.imageData) continue;
      const [head, b64] = item.imageData.split(",");
      const mime = head?.match(/data:([^;]+)/)?.[1] ?? "image/jpeg";
      try {
        item.imageKey = await upload(b64 ?? "", mime);
      } catch (e) {
        throw new Error(`画像を保存できないため中止しました（今のボックスはそのままです）: ${errorMessage(e)}`);
      }
      delete item.imageData;
      if ("builtinImage" in item) delete item.builtinImage;
    }
  }
  return boxes;
}
