// Writing the backup file and restoring from one.
import { useState } from "react";
import { api } from "../api";
import type { BackupLink } from "../components/BackupPanel";
import { backupFileName, embedImages, imageKeys, parseBackup, prepareImport } from "../io/backup";
import { deliverFile } from "../io/deliverFile";
import type { Box, Doc } from "../types";
import { errorMessage } from "../util";
import { resolveImageUrls } from "./useImageUrls";

export function useBackup(ctx: {
  doc: Doc | null;
  imageUrls: Record<string, string>;
  addUrls: (urls: Record<string, string>) => void;
  importBoxes: (boxes: Box[]) => Promise<void>;
  setNotice: (s: string) => void;
  onImported: () => void;
}) {
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [link, setLink] = useState<BackupLink | null>(null);
  const [pending, setPending] = useState<Doc | null>(null);

  // Export must never look dead, above all on a phone: say it is working, hand
  // the file over (share sheet / download), and leave a tappable link in the
  // panel as a fallback that needs no async step.
  const exportJson = async () => {
    if (exporting) return;
    if (!ctx.doc) { ctx.setNotice("まだ読み込み中です。少し待ってからもう一度押してください"); return; }
    setExporting(true);
    ctx.setNotice("バックアップを作成しています…");
    try {
      // Pictures whose URL has not arrived yet must still go into the file.
      const wanted = imageKeys(ctx.doc).filter((k) => !ctx.imageUrls[k]);
      const found = wanted.length ? await resolveImageUrls(wanted).catch(() => ({})) : {};
      const { doc, missing } = await embedImages(ctx.doc, { ...ctx.imageUrls, ...found });
      const name = backupFileName();
      const content = JSON.stringify(doc, null, 2);
      const blob = new Blob([content], { type: "application/json" });
      setLink((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return { url: URL.createObjectURL(blob), name, size: blob.size };
      });
      const how = await deliverFile(name, content, "application/json");
      const message = how === "shared"
        ? "バックアップを渡しました。保存先を選んでください（下のリンクからも保存できます）"
        : how === "cancelled"
          ? "共有をやめました。下の「作成したバックアップを保存」から保存できます"
          : "バックアップを作成しました。ダウンロードが始まらない時は、下のリンクをタップしてください";
      ctx.setNotice(missing ? `注意: 画像${missing}枚を取り込めませんでした。通信を確かめて作り直してください` : message);
    } catch (e) {
      ctx.setNotice(`バックアップを作れませんでした: ${errorMessage(e)}`);
    } finally {
      setExporting(false);
    }
  };

  const chooseFile = async (file: File) => {
    try {
      setPending(parseBackup(await file.text()));
    } catch (e) {
      ctx.setNotice(`読み込めませんでした: ${errorMessage(e)}`);
    }
  };

  const restore = async () => {
    if (!pending || importing) return;
    setImporting(true);
    ctx.setNotice("バックアップを読み戻しています…");
    try {
      const boxes = await prepareImport(pending, async (dataBase64, mimeType) => {
        const r = await api.uploadImage({ dataBase64, mimeType });
        ctx.addUrls({ [r.key]: r.url });
        return r.key;
      });
      await ctx.importBoxes(boxes);
      setPending(null);
      ctx.onImported();
      ctx.setNotice("バックアップを読み戻しました（共有ボックスはそのままです）");
    } catch (e) {
      ctx.setNotice(`読み戻せませんでした: ${errorMessage(e)}`);
    } finally {
      setImporting(false);
    }
  };

  return { exporting, importing, link, pending, exportJson, chooseFile, restore, cancel: () => setPending(null) };
}
