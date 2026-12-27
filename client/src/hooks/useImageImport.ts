// Adding a picture goes through a crop step first; then it lands in the bank
// as a photo note, or fixed big under the whole wall as a backdrop.
import { useRef, useState } from "react";
import { api } from "../api";
import { IMAGE_TYPES } from "../constants";
import { cropToJpeg } from "../io/images";
import { noteSize } from "../model/geometry";
import { stickNote } from "../model/wallOps";
import type { Box, CropRect, CropSource, ImagePurpose, Note, Point, Selection, Wall } from "../types";
import { errorMessage, uid } from "../util";

export function useImageImport(ctx: {
  // Captured when the crop is confirmed, so the picture lands on the wall
  // that was open then even if the upload takes a while.
  // The wall is undefined if it was deleted in the meantime.
  editBox: (fn: (b: Box, w: Wall | undefined) => void) => void;
  stillEditing: () => boolean;
  spot: () => Point;
  center: () => Point;
  addUrls: (urls: Record<string, string>) => void;
  setSelection: (s: Selection) => void;
  setNotice: (s: string) => void;
}) {
  const [crop, setCrop] = useState<CropSource | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const purposeRef = useRef<ImagePurpose>("note");
  // When a backdrop is being replaced rather than added, its id.
  const replaceRef = useRef<string | null>(null);

  const pick = (purpose: ImagePurpose, replaceBackdropId?: string) => {
    purposeRef.current = purpose;
    replaceRef.current = replaceBackdropId ?? null;
    fileRef.current?.click();
  };
  const onFile = (file: File) => {
    // Some pickers ignore `accept`. An unknown type is left to the decoder.
    if (file.type && !IMAGE_TYPES.includes(file.type)) {
      ctx.setNotice("PNG・JPEG・WebP・GIF の画像だけ使えます");
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => setCrop({ url, name: file.name.replace(/\.[^.]+$/, ""), w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => { URL.revokeObjectURL(url); ctx.setNotice("画像を読み込めませんでした"); };
    img.src = url;
  };
  const cancel = () => {
    if (crop) URL.revokeObjectURL(crop.url);
    setCrop(null);
  };

  const commit = async (rect: CropRect) => {
    if (!crop) return;
    const src = crop;
    const purpose = purposeRef.current;
    const replaceId = replaceRef.current;
    setCrop(null);
    try {
      const { dataBase64, mimeType, aspect } = await cropToJpeg(src, rect, purpose);
      const r = await api.uploadImage({ dataBase64, mimeType });
      ctx.addUrls({ [r.key]: r.url });
      if (!ctx.stillEditing()) {
        ctx.setNotice("見るだけに切り替えたので、画像は貼りませんでした");
        return;
      }
      if (purpose === "backdrop") {
        const center = ctx.center();
        const newId = uid();
        let laid = false;
        ctx.editBox((_b, w) => {
          if (!w) return;
          laid = true;
          const prev = replaceId ? w.backdrops.find((bd) => bd.id === replaceId) : undefined;
          if (prev) {
            // Replacing keeps the frame and opacity; only the picture (and
            // its height, for the new aspect) changes.
            prev.imageKey = r.key;
            delete prev.imageData;
            delete prev.builtinImage;
            prev.h = prev.w * aspect;
            return;
          }
          const bw = 960;
          const bh = bw * aspect;
          // Cascade each added backdrop a little so its handle stays
          // reachable instead of stacking exactly on the previous one.
          const off = (w.backdrops.length % 5) * 44;
          w.backdrops.push({ id: newId, imageKey: r.key, x: center.x - bw / 2 + off, y: center.y - bh / 2 + off, w: bw, h: bh, opacity: 1 });
        });
        if (!laid) {
          ctx.setNotice("壁が消去されたので、下地画像は敷きませんでした");
          return;
        }
        ctx.setSelection({ type: "backdrop", id: replaceId ?? newId });
        ctx.setNotice(replaceId
          ? "下地画像を差し替えました"
          : "下地画像を敷きました。その上に付箋やピンを置けます。何枚でも敷けます（左上の取っ手で移動、右下で大きさ変更）");
      } else {
        const note: Note = { id: uid(), kind: "image", text: src.name, color: "white", imageKey: r.key };
        const placementId = uid();
        const spot = ctx.spot();
        let added = false, stuck = false;
        ctx.editBox((b, w) => {
          b.notes.push(note);
          added = true;
          if (!w) return;
          stickNote(w, placementId, note.id, spot.x, spot.y, noteSize(note, true));
          stuck = true;
        });
        if (stuck) ctx.setSelection({ type: "placement", id: placementId });
        ctx.setNotice(stuck ? "切り抜いてボックスに入れ、壁に貼りました"
          : added ? "壁が消去されたので、画像は付箋バンクに入れました"
          : "ボックスがなくなったので、画像は貼れませんでした");
      }
    } catch (e) {
      ctx.setNotice(`画像を取り込めませんでした: ${errorMessage(e)}`);
    } finally {
      URL.revokeObjectURL(src.url);
    }
  };

  return { crop, purpose: purposeRef.current, fileRef, pick, onFile, commit, cancel };
}
