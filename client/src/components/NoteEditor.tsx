import { useRef, useState } from "react";
import { COLOR_NAMES, COLORS } from "../constants";
import { changedFields } from "../model/patch";
import type { Kind, Note, PinSide } from "../types";

export function NoteEditor({ note, pinSide: initialPinSide, readOnly, onSave, onDelete, onRemoveFromWall, onClose }: {
  note: Note;
  // Set only when editing a note stuck on a wall: which edge its pin is on.
  pinSide?: PinSide;
  // Looking at the note (view mode / read-only): read it, change nothing.
  readOnly?: boolean;
  onSave: (patch: Partial<Note>, pinSide?: PinSide) => void;
  onDelete: () => void;
  onRemoveFromWall?: () => void;
  onClose: () => void;
}) {
  const [text, setText] = useState(note.text);
  const [kind, setKind] = useState<Kind>(note.kind);
  const [color, setColor] = useState(note.color);
  const [pinSide, setPinSide] = useState<PinSide>(initialPinSide ?? "top");
  const [confirmDelete, setConfirmDelete] = useState(false);
  // What the editor opened with: only changes from this are saved.
  const opened = useRef({ text: note.text.replace(/\s+$/, ""), kind: note.kind, color: note.color, pinSide: initialPinSide ?? "top" });
  const save = () => {
    const o = opened.current;
    const patch = changedFields(
      { text: o.text, kind: o.kind, color: o.color },
      { text: text.replace(/\s+$/, ""), kind, color },
    );
    onSave(patch, initialPinSide && pinSide !== o.pinSide ? pinSide : undefined);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 pb-safe sm:items-center" role="dialog" aria-label={readOnly ? "付箋を見る" : "付箋の編集"}>
      <div className="mb-3 max-h-full w-[min(96vw,520px)] overflow-y-auto rounded-2xl p-4 text-[#2b2620]"
        style={{ background: COLORS[color] ?? COLORS.yellow }}>
        <div className="mb-2 flex items-center">
          <strong className="text-lg">{readOnly ? "付箋" : "付箋を編集"}</strong>
          <button type="button" aria-label={readOnly ? "閉じる" : "編集を閉じる"} className="ml-auto rounded-lg px-2" onClick={onClose}>✕</button>
        </div>
        {!readOnly && note.kind !== "image" && (
          <div className="mb-2 flex gap-1.5" role="group" aria-label="付箋の種類">
            <button type="button" aria-label="小メモにする" aria-pressed={kind === "short"}
              className={`rounded-full px-3 ${kind === "short" ? "bg-[#2b2620] font-bold text-white" : "bg-white/60"}`}
              onClick={() => setKind("short")}>小メモ</button>
            <button type="button" aria-label="折りたたみ長メモにする" aria-pressed={kind === "long"}
              className={`rounded-full px-3 ${kind === "long" ? "bg-[#2b2620] font-bold text-white" : "bg-white/60"}`}
              onClick={() => setKind("long")}>折りたたみ長メモ</button>
          </div>
        )}
        <label className="mb-2 block text-sm">
          {readOnly
            ? "メモ"
            : kind === "long"
              ? "メモ（1行目だけが壁に出て、残りは折りたたまれます）"
              : note.kind === "image" ? "写真のメモ" : "メモ（1行目が大きく出ます）"}
          <textarea aria-label="付箋のメモ" value={text} onChange={(e) => setText(e.target.value)}
            rows={kind === "long" ? 9 : 4} autoFocus={!readOnly} readOnly={readOnly}
            className="mt-0.5 w-full rounded-lg border border-black/15 bg-white/70 p-2 text-base"
            placeholder={kind === "long" ? "見出しになる1行目\nここから下が解説" : "思いついたことをそのまま"} />
        </label>
        {!readOnly && <div className="mb-3 flex items-center gap-1.5" role="group" aria-label="付箋の色">
          {Object.keys(COLORS).map((c) => (
            <button key={c} type="button" aria-label={`色を${COLOR_NAMES[c]}にする`} aria-pressed={color === c}
              className="h-9 w-9 rounded-full border-2"
              style={{ background: COLORS[c], borderColor: color === c ? "#c0392b" : "rgba(0,0,0,.15)" }}
              onClick={() => setColor(c)} />
          ))}
        </div>}
        {!readOnly && initialPinSide && (
          <div className="mb-3 flex items-center gap-1.5" role="group" aria-label="ピンの位置">
            <span className="mr-1 text-sm">ピンの位置</span>
            {([["top", "上"], ["bottom", "下"], ["left", "左"], ["right", "右"]] as [PinSide, string][]).map(([side, label]) => (
              <button key={side} type="button" aria-label={`ピンを${label}にする`} aria-pressed={pinSide === side}
                className={`relative h-11 w-11 rounded-lg text-sm ${pinSide === side ? "bg-[#2b2620] font-bold text-white" : "bg-white/60"}`}
                onClick={() => setPinSide(side)}>
                <span aria-hidden="true" className="absolute block h-2.5 w-2.5 rounded-full bg-[#c0392b] shadow"
                  style={{
                    left: side === "left" ? 3 : side === "right" ? undefined : "50%",
                    right: side === "right" ? 3 : undefined,
                    top: side === "top" ? 3 : side === "bottom" ? undefined : "50%",
                    bottom: side === "bottom" ? 3 : undefined,
                    transform: side === "top" || side === "bottom" ? "translateX(-50%)" : "translateY(-50%)",
                  }} />
                {label}
              </button>
            ))}
            <span className="text-xs text-[#7a6f5f]">毛糸はこのピンから出ます</span>
          </div>
        )}
        {readOnly ? (
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-label="閉じる" className="rounded-lg bg-[#2b2620] px-4 font-bold text-white" onClick={onClose}>閉じる</button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-label="付箋を保存" className="rounded-lg bg-[#c0392b] px-4 font-bold text-white"
              onClick={save}>保存</button>
            <button type="button" aria-label="編集をやめる" className="rounded-lg bg-white/60 px-3" onClick={onClose}>やめる</button>
            {onRemoveFromWall && (
              <button type="button" aria-label="壁から外す" className="rounded-lg bg-white/60 px-3" onClick={onRemoveFromWall}>壁から外す</button>
            )}
            {confirmDelete ? (
              <button type="button" aria-label="本当に削除する" className="ml-auto rounded-lg bg-[#2b2620] px-3 font-bold text-white" onClick={onDelete}>
                本当に削除（全ての壁から消えます）
              </button>
            ) : (
              <button type="button" aria-label="付箋の原本を削除" className="ml-auto rounded-lg bg-white/60 px-3 text-[#c0392b]"
                onClick={() => setConfirmDelete(true)}>原本を削除</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
