// The panel for one strand of yarn: its arrow and its tags.
import { useRef, useState } from "react";
import { changedFields } from "../model/patch";
import { tagOrientation } from "../model/geometry";
import type { Tag, TagOrientation, Yarn } from "../types";
import { uid } from "../util";

function TagOrientationSwitch({ value, label, onPick }: {
  value: TagOrientation;
  label: string;
  onPick: (o: TagOrientation) => void;
}) {
  return (
    <span className="inline-flex overflow-hidden rounded-lg border border-[var(--border)]" role="group" aria-label={label}>
      {(["horizontal", "vertical"] as const).map((o) => (
        <button key={o} type="button"
          aria-label={`${label}を${o === "vertical" ? "縦書き" : "横書き"}にする`}
          aria-pressed={value === o}
          className={`px-2.5 ${value === o ? "bg-[var(--text)] font-bold text-[var(--bg)]" : "bg-[var(--bg)] text-[var(--dim)]"}`}
          onClick={() => onPick(o)}>{o === "vertical" ? "縦書き" : "横書き"}</button>
      ))}
    </span>
  );
}

export function YarnEditor({ yarn, readOnly, onChange, onDelete, onClose }: {
  yarn: Yarn;
  readOnly?: boolean;
  onChange: (fn: (y: Yarn) => void) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [body, setBody] = useState("");
  const [long, setLong] = useState(false);
  // Null until picked: a folded explanation tag defaults vertical, a plain
  // tag horizontal, matching tags that predate the choice.
  const [orientationChoice, setOrientationChoice] = useState<TagOrientation | null>(null);
  const newOrientation: TagOrientation = orientationChoice ?? (long ? "vertical" : "horizontal");
  // Editing an existing tag: its words and its folded explanation.
  // Adding an explanation to a plain tag (or clearing one) is the same
  // form, so a tag never has to be remade to grow a body.
  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editBody, setEditBody] = useState("");
  // What the form opened with: only changes from this are saved.
  const opened = useRef({ text: "", body: "" });
  const startEditTag = (t: Tag) => {
    opened.current = { text: t.text.trim(), body: t.body.replace(/\s+$/, "") };
    setEditingTagId(t.id);
    setEditText(t.text);
    setEditBody(t.body);
  };
  const saveEditTag = (t: Tag) => {
    if (!editText.trim()) return;
    const patch = changedFields(opened.current, { text: editText.trim(), body: editBody.replace(/\s+$/, "") });
    onChange((y) => {
      const tag = y.tags.find((x) => x.id === t.id);
      if (!tag) return;
      // A newly added explanation starts folded; an existing one keeps
      // its open/folded state.
      if (patch.body && !tag.body) tag.folded = true;
      Object.assign(tag, patch);
    });
    setEditingTagId(null);
  };
  const arrowLabel = { none: "矢印なし", forward: "矢印 →", back: "矢印 ←", both: "矢印 ⇄" }[yarn.arrow];
  const nextArrow = { none: "forward", forward: "back", back: "both", both: "none" } as const;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5">
        <strong className="mr-1">🧶 毛糸</strong>
        <button type="button" aria-label="矢印の向きを切り替える" disabled={readOnly} className="rounded-lg bg-[var(--bg)] px-3"
          onClick={() => onChange((y) => { y.arrow = nextArrow[y.arrow]; })}>{arrowLabel}{readOnly ? "" : "（タップで切替）"}</button>
        {!readOnly && <button type="button" aria-label="毛糸を外す" className="rounded-lg bg-[var(--bg)] px-3 text-[var(--accent)]" onClick={onDelete}>毛糸を外す</button>}
        <button type="button" aria-label="選択を閉じる" className="ml-auto rounded-lg px-2" onClick={onClose}>✕</button>
      </div>
      {yarn.tags.length > 0 && (
        <>
          {!readOnly && <p className="mt-2 text-sm text-[var(--dim)]">札は壁の上でドラッグすると、隠れない位置へ動かせます</p>}
          <ul className="mt-2 space-y-1.5">
            {yarn.tags.map((t) => (
              <li key={t.id} className="text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="max-w-full truncate rounded border border-[#cbb98f] bg-[#fffdf4] px-2 py-0.5 text-[#2b2620]">
                    {t.text}{t.body ? "（折りたたみ付き）" : ""}
                  </span>
                  {!readOnly && (
                    <button type="button" aria-label={`札「${t.text}」を編集する`} aria-expanded={editingTagId === t.id}
                      className="rounded-lg bg-[var(--bg)] px-2 font-bold"
                      onClick={() => (editingTagId === t.id ? setEditingTagId(null) : startEditTag(t))}>
                      {t.body ? "札を編集" : "解説を付ける"}
                    </button>
                  )}
                  {!readOnly && (
                    <TagOrientationSwitch value={tagOrientation(t)} label={`札「${t.text}」の向き`}
                      onPick={(o) => onChange((y) => {
                        const tag = y.tags.find((x) => x.id === t.id);
                        if (tag) tag.orientation = o;
                      })} />
                  )}
                  {!readOnly && (t.dx || t.dy) ? (
                    <button type="button" aria-label={`札「${t.text}」の位置を毛糸の真ん中に戻す`} className="rounded-lg bg-[var(--bg)] px-2"
                      onClick={() => onChange((y) => {
                        const tag = y.tags.find((x) => x.id === t.id);
                        if (tag) { delete tag.dx; delete tag.dy; }
                      })}>位置を戻す</button>
                  ) : null}
                  {!readOnly && (
                    <button type="button" aria-label={`札「${t.text}」を外す`} className="rounded-lg bg-[var(--bg)] px-2 text-[var(--accent)]"
                      onClick={() => onChange((y) => { y.tags = y.tags.filter((x) => x.id !== t.id); })}>札を外す</button>
                  )}
                </div>
                {t.body && editingTagId !== t.id && (
                  <p className="mt-0.5 line-clamp-2 whitespace-pre-wrap pl-1 text-xs text-[var(--dim)]">{t.body}</p>
                )}
                {!readOnly && editingTagId === t.id && (
                  <div className="mt-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5">
                    <label className="block text-sm">札の言葉
                      <input aria-label={`札「${t.text}」の言葉`} value={editText} autoFocus
                        onChange={(e) => setEditText(e.target.value)}
                        className="mt-0.5 block w-full max-w-sm rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2" />
                    </label>
                    <label className="mt-2 block text-sm">折りたたみ解説（普段は畳まれ、札をタップで開きます。空にすると小さい札に戻ります）
                      <textarea aria-label={`札「${t.text}」の折りたたみ解説`} value={editBody} rows={4}
                        onChange={(e) => setEditBody(e.target.value)}
                        className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 text-base" />
                    </label>
                    {!editText.trim() && (
                      <p className="mt-1 text-xs text-[var(--accent)]">札の言葉が空です。言葉を入れてください。</p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" aria-label={`札「${t.text}」の編集を保存する`} disabled={!editText.trim()}
                        className="rounded-lg bg-[var(--accent)] px-3 font-bold text-white disabled:opacity-40"
                        onClick={() => saveEditTag(t)}>札を保存</button>
                      <button type="button" aria-label="札の編集をやめる" className="rounded-lg bg-[var(--surface)] px-3"
                        onClick={() => setEditingTagId(null)}>やめる</button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {!readOnly && <div className="mt-2 flex flex-wrap items-end gap-1.5">
        <label className="text-sm">小さい札
          <input aria-label="札の言葉" value={text} onChange={(e) => setText(e.target.value)}
            className="mt-0.5 block w-44 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2" placeholder="例: 原因 / 対立 / 同じ人" />
        </label>
        <button type="button" aria-label="折りたたみ解説付きの札にする" aria-pressed={long}
          className={`rounded-lg px-3 ${long ? "bg-[var(--text)] font-bold text-[var(--bg)]" : "bg-[var(--bg)]"}`}
          onClick={() => setLong(!long)}>折りたたみ解説付き</button>
        <TagOrientationSwitch value={newOrientation} label="新しい札の向き"
          onPick={setOrientationChoice} />
        <button type="button" aria-label="札を毛糸に下げる" disabled={!text.trim()}
          className="rounded-lg bg-[var(--accent)] px-3 font-bold text-white disabled:opacity-40"
          onClick={() => {
            if (!text.trim()) return;
            onChange((y) => y.tags.push({
              id: uid(), text: text.trim(), body: long ? body.replace(/\s+$/, "") : "", folded: true,
              orientation: newOrientation,
            }));
            setText(""); setBody(""); setOrientationChoice(null);
          }}>札を下げる</button>
      </div>}
      {long && !readOnly && (
        <label className="mt-1 block text-sm">札の解説（普段は折りたたまれ、札をタップで開きます。後からでも付け替えられます）
          <textarea aria-label="札の解説" value={body} onChange={(e) => setBody(e.target.value)} rows={3}
            className="mt-0.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2" />
        </label>
      )}
    </div>
  );
}
