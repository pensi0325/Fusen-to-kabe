// Display URLs for the blob keys in the document.
import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { imageKeys } from "../io/backup";
import type { Doc } from "../types";

export async function resolveImageUrls(keys: string[]): Promise<Record<string, string>> {
  const urls: Record<string, string> = {};
  // The server takes at most 500 keys per request.
  for (let i = 0; i < keys.length; i += 500) {
    const r = await api.resolveImages({ keys: keys.slice(i, i + 500) });
    for (const im of r.images) if (im.url) urls[im.key] = im.url;
  }
  return urls;
}

export function useImageUrls(doc: Doc | null) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const addUrls = useCallback((more: Record<string, string>) => setUrls((prev) => ({ ...prev, ...more })), []);
  useEffect(() => {
    if (!doc) return;
    const keys = imageKeys(doc).filter((k) => !urls[k]);
    if (keys.length) resolveImageUrls(keys).then(addUrls).catch(() => {});
    // Only a changed document can bring new keys.
  }, [doc]);
  return { urls, addUrls };
}
