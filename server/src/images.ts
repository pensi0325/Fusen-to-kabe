// The picture formats that may be stored, and where a box document refers to
// stored pictures.

export type ImageType = "image/png" | "image/jpeg" | "image/webp" | "image/gif";

// Judged from the file's first bytes: the name and the declared type are
// whatever the sender says they are.
export function sniffImage(bytes: Uint8Array): ImageType | null {
  const has = (offset: number, signature: number[]) => signature.every((v, i) => bytes[offset + i] === v);
  const reads = (offset: number, text: string) => has(offset, [...text].map((c) => c.charCodeAt(0)));
  if (has(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (has(0, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (reads(0, "GIF87a") || reads(0, "GIF89a")) return "image/gif";
  if (reads(0, "RIFF") && reads(8, "WEBP")) return "image/webp";
  return null;
}

interface Referring { imageKey?: unknown }

// Every blob key a box document points at. An unreadable document has none.
export function imageKeysOf(doc: string): Set<string> {
  const keys = new Set<string>();
  const add = (item: Referring | null | undefined) => {
    if (typeof item?.imageKey === "string" && item.imageKey) keys.add(item.imageKey);
  };
  const list = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  try {
    const box = JSON.parse(doc) as { notes?: unknown; walls?: unknown } | null;
    for (const n of list<Referring | null>(box?.notes)) add(n);
    // Current documents carry a list of backdrops; older ones a single
    // backdrop. Both count until the box is next saved.
    for (const w of list<{ backdrops?: unknown; backdrop?: Referring | null } | null>(box?.walls)) {
      for (const bd of list<Referring | null>(w?.backdrops)) add(bd);
      add(w?.backdrop);
    }
  } catch { /* unreadable box */ }
  return keys;
}
