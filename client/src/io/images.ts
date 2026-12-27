// Crop and shrink a picked picture to the JPEG that gets stored.
import type { CropRect, CropSource, ImagePurpose } from "../types";

export async function cropToJpeg(src: CropSource, rect: CropRect, purpose: ImagePurpose) {
  const img = new Image();
  await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error("読み込み失敗")); img.src = src.url; });
  const sx = rect.x * src.w, sy = rect.y * src.h;
  const sw = Math.max(1, rect.w * src.w), sh = Math.max(1, rect.h * src.h);
  // Backdrops are looked at big, so keep more resolution than a note.
  const scale = Math.min(1, (purpose === "backdrop" ? 2400 : 1200) / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // JPEG has no transparency: without this, clear areas turn black.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  }
  const dataBase64 = canvas.toDataURL("image/jpeg", 0.87).split(",")[1] ?? "";
  return { dataBase64, mimeType: "image/jpeg", aspect: canvas.height / canvas.width };
}
