// The board: what is open, which mode we are in, and how the parts connect.
// The document itself (loading, merging, saving, undo) is in hooks/useBoard;
// pointer gestures on the wall are in canvas/useCanvasGestures.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { CanvasOverlays } from "./canvas/CanvasOverlays";
import type { Scene } from "./canvas/scene";
import { useCanvasGestures } from "./canvas/useCanvasGestures";
import { WallCanvas } from "./canvas/WallCanvas";
import { BackupPanel } from "./components/BackupPanel";
import { BoxSheet } from "./components/BoxSheet";
import { CropDialog } from "./components/CropDialog";
import { DeleteWallDialog } from "./components/DeleteWallDialog";
import { DragGhost } from "./components/DragGhost";
import { Header } from "./components/Header";
import { ImageMenu } from "./components/ImageMenu";
import { MemoPanel } from "./components/MemoPanel";
import { NoteBank } from "./components/NoteBank";
import { NoteEditor } from "./components/NoteEditor";
import { SelectionPanel } from "./components/SelectionPanel";
import { ToolDock, type Panel } from "./components/ToolDock";
import { WallRail } from "./components/WallRail";
import { createExampleBox, createJapaneseExampleBox } from "./exampleBoard";
import { IMAGE_TYPES } from "./constants";
import { useBankDrag } from "./hooks/useBankDrag";
import { useBackup } from "./hooks/useBackup";
import { useBoard } from "./hooks/useBoard";
import { useImageImport } from "./hooks/useImageImport";
import { useImageUrls } from "./hooks/useImageUrls";
import { useKeyboard } from "./hooks/useKeyboard";
import { usePresence } from "./hooks/usePresence";
import { useWallMemo } from "./hooks/useWallMemo";
import { noteSize, pinPoint, resizedEnclosure } from "./model/geometry";
import { newWall } from "./model/normalize";
import { deleteNote, duplicateNote, removePin, removePlacement, stickNote } from "./model/wallOps";
import type {
  Box, Corner, Endpoint, Kind, Mode, Note, Placement, Point, Selection, Tag, View, Wall,
} from "./types";
import { errorMessage, uid } from "./util";

type EditWall = (fn: (w: Wall, b: Box) => void, coalesceKey?: string) => void;

export function App() {
  const board = useBoard();
  const { doc, meta, readOnly, editBox } = board;
  const { urls: imageUrls, addUrls } = useImageUrls(doc);

  // ---------- what is open ----------
  const [boxId, setBoxId] = useState("");
  const [wallId, setWallId] = useState("");
  const box = doc?.boxes.find((b) => b.id === boxId) ?? doc?.boxes[0];
  const wall = box?.walls.find((w) => w.id === wallId) ?? box?.walls[0];
  const noteById = useMemo(() => new Map((box?.notes ?? []).map((n) => [n.id, n])), [box]);
  const boxMeta = box ? meta[box.id] : undefined;

  // Keep the ids pointing at what is shown, so a box or wall appearing
  // earlier in the list later on doesn't pull the view somewhere else.
  useEffect(() => {
    if (box && box.id !== boxId) setBoxId(box.id);
    if (wall && wall.id !== wallId) setWallId(wall.id);
  }, [box, wall, boxId, wallId]);

  const [view, setView] = useState<View>({ tx: 30, ty: 30, sc: 1 });
  const [mode, setMode] = useState<Mode>("move");
  // The board opens for looking, not editing: taps open folded notes and
  // tags, drags pan, and nothing can be moved or changed by accident.
  const [viewMode, setViewMode] = useState(true);
  // `mayEdit` is permission; `canEdit` also requires edit mode, so every
  // edit guard stays shut while looking. Saving keys off permission only, so
  // switching back to looking never strands an unsaved edit.
  const mayEdit = !!box && !readOnly && (!boxMeta || boxMeta.mine || boxMeta.shared);
  const canEdit = mayEdit && !viewMode;
  // Read by work that finishes later (an upload) than the render it began in.
  const canEditRef = useRef(false);
  canEditRef.current = canEdit;

  // ---------- transient interface state ----------
  const [selection, setSelection] = useState<Selection>(null);
  const [yarnFrom, setYarnFrom] = useState<Endpoint | null>(null);
  const [panel, setPanel] = useState<Panel>("none");
  const [imageMenu, setImageMenu] = useState(false);
  const [boxSheet, setBoxSheet] = useState(false);
  const [bankAddOpen, setBankAddOpen] = useState(false);
  const [bankDuplicate, setBankDuplicate] = useState(false);
  const [confirmDeleteWall, setConfirmDeleteWall] = useState<Wall | null>(null);
  // The note in the editor; placementId when it was opened from the wall.
  const [editing, setEditing] = useState<{ noteId: string; placementId: string | null } | null>(null);
  const [notice, setNotice] = useState("");

  const memo = useWallMemo(box?.id, wall?.id, wall?.memo ?? "");
  const presence = usePresence(box?.id, wall?.id, readOnly);
  const closePanel = useCallback(() => setPanel("none"), []);

  const selectWall = useCallback((id: string) => {
    setWallId(id);
    setSelection(null);
    setYarnFrom(null);
    setNotice("");
  }, []);
  const openBox = (b: Box) => {
    setBoxId(b.id);
    selectWall(b.walls[0]?.id ?? "");
    setBoxSheet(false);
  };

  // ---------- editing ----------
  // Every change goes through these two; both refuse while looking.
  const editCurrentBox = (fn: (b: Box) => void, coalesceKey?: string) => {
    if (!canEditRef.current || !box || !wall) return;
    editBox(box.id, fn, { wallId: wall.id, coalesceKey });
  };
  const editWall: EditWall = (fn, coalesceKey) => {
    const id = wall?.id;
    editCurrentBox((b) => {
      const w = b.walls.find((x) => x.id === id);
      if (w) fn(w, b);
    }, coalesceKey);
  };

  // ---------- reading: folds are local ----------
  // Fold/unfold done while looking never writes to the shared document.
  // Keyed "placement:<id>" / "tag:<id>".
  const [localFold, setLocalFold] = useState<Record<string, boolean>>({});
  const effectiveFold = (key: string, saved: boolean) => (canEdit ? saved : (localFold[key] ?? saved));
  const placementFolded = (p: Placement) => effectiveFold(`placement:${p.id}`, p.folded);
  const tagFolded = (t: Tag) => effectiveFold(`tag:${t.id}`, t.folded);

  const toggleFold = (p: Placement) => {
    if (!canEdit) {
      setLocalFold((prev) => ({ ...prev, [`placement:${p.id}`]: !placementFolded(p) }));
      return;
    }
    editWall((w) => {
      const target = w.placements.find((x) => x.id === p.id);
      if (target) target.folded = !target.folded;
    });
  };
  const toggleTagFold = (yarnId: string, tag: Tag) => {
    if (!canEdit) {
      setLocalFold((prev) => ({ ...prev, [`tag:${tag.id}`]: !tagFolded(tag) }));
      return;
    }
    editWall((w) => {
      const target = w.yarns.find((x) => x.id === yarnId)?.tags.find((x) => x.id === tag.id);
      if (target) target.folded = !target.folded;
    });
  };

  // ---------- sizes and anchors ----------
  // Real rendered size of each stuck note, measured after layout. noteSize is
  // only a first guess; yarn anchors need the truth, above all for photo
  // notes whose height depends on the picture.
  const [measured, setMeasured] = useState<Record<string, [number, number]>>({});
  const onMeasure = useCallback((placementId: string, w: number, h: number) => {
    setMeasured((prev) => {
      const old = prev[placementId];
      if (old && Math.abs(old[0] - w) <= 1 && Math.abs(old[1] - h) <= 1) return prev;
      return { ...prev, [placementId]: [w, h] };
    });
  }, []);
  const sizeOf = (p: Placement): [number, number] => {
    const n = noteById.get(p.noteId);
    return measured[p.id] ?? (n ? noteSize(n, placementFolded(p)) : [120, 64]);
  };

  // ---------- the wall ----------
  const containerRef = useRef<HTMLDivElement>(null);
  // The bank drag and the wall gestures need each other; these break the loop.
  const gestureRef = useRef<ReturnType<typeof useCanvasGestures> | null>(null);

  const placeNoteAt = (noteId: string, duplicate: boolean, at: Point) => {
    if (!canEdit) { setNotice("このボックスは見るだけです"); return; }
    const original = noteById.get(noteId);
    if (!original) return;
    const placementId = uid();
    editWall((w, b) => {
      const note = duplicate ? duplicateNote(b, noteId) : original;
      if (note) stickNote(w, placementId, note.id, at.x, at.y, noteSize(original, true));
    });
    setSelection({ type: "placement", id: placementId });
    setNotice(duplicate ? "複製して貼りました（以後は別々に育ちます）" : "そのまま貼りました（直すと全部に反映されます）");
  };

  const openNote = (noteId: string, placementId: string | null = null) => setEditing({ noteId, placementId });

  const bank = useBankDrag({
    canEdit,
    duplicate: bankDuplicate,
    containerRef,
    toWorld: (x, y) => gestureRef.current?.toWorld(x, y) ?? { x: 0, y: 0 },
    place: placeNoteAt,
    open: openNote,
    setNotice,
  });

  const g = useCanvasGestures({
    containerRef,
    bankRef: bank.bankRef,
    view,
    setView,
    canEdit,
    mode,
    // Hooks run before the loading screen returns; nothing can be pressed then.
    wall: wall ?? EMPTY_WALL,
    noteById,
    sizeOf,
    presence,
    yarnFrom,
    setYarnFrom,
    setSelection,
    setMode,
    closePanel,
    setNotice,
    editWall,
    openEditor: (placementId, noteId) => openNote(noteId, placementId),
    toggleTagFold,
  });
  gestureRef.current = g;

  // A spot near the middle of the screen, scattered so new things don't stack.
  const scatteredCenter = (): Point => {
    const c = g.viewCenter();
    const jitter = () => (Math.random() - 0.5) * 160;
    return { x: c.x + jitter(), y: c.y + jitter() };
  };

  // Fit the wall to the screen when it is opened.
  const fitted = useRef("");
  useEffect(() => {
    if (!box || !wall) return;
    const key = `${box.id}:${wall.id}`;
    if (fitted.current === key) return;
    // A moment later, so the notes have been measured.
    const t = setTimeout(() => { fitted.current = key; gestureRef.current?.fitView(1); }, 60);
    return () => clearTimeout(t);
  }, [box?.id, wall?.id]);

  // ---------- notes ----------
  const createNote = (kind: Kind, stick: boolean) => {
    if (!canEdit) { setNotice("このボックスは見るだけです"); return; }
    const note: Note = { id: uid(), kind, text: "", color: kind === "long" ? "blue" : "yellow" };
    const placementId = uid();
    const at = scatteredCenter();
    const wallNow = wall?.id;
    // Creating and sticking are one gesture, so one edit and one undo step.
    editCurrentBox((b) => {
      b.notes.push(note);
      const w = stick ? b.walls.find((x) => x.id === wallNow) : undefined;
      if (w) stickNote(w, placementId, note.id, at.x, at.y, noteSize(note, true));
    });
    if (stick) setSelection({ type: "placement", id: placementId });
    openNote(note.id, stick ? placementId : null);
  };

  const image = useImageImport({
    editBox: (fn) => {
      const id = wall?.id;
      editCurrentBox((b) => fn(b, b.walls.find((w) => w.id === id)));
    },
    stillEditing: () => canEditRef.current,
    spot: scatteredCenter,
    center: () => g.viewCenter(),
    addUrls,
    setSelection,
    setNotice,
  });
  const pickImage = (purpose: "note" | "backdrop", replaceBackdropId?: string) => {
    if (!canEdit) { setNotice("このボックスは見るだけです"); return; }
    setImageMenu(false);
    image.pick(purpose, replaceBackdropId);
  };

  const backup = useBackup({
    doc,
    imageUrls,
    addUrls,
    importBoxes: board.importBoxes,
    setNotice,
    onImported: () => {
      setBoxId("");
      setWallId("");
      setSelection(null);
      setEditing(null);
      setPanel("none");
      fitted.current = "";
    },
  });

  // ---------- boxes ----------
  // Open the example board in the given language, adding it as a new personal
  // box first if it isn't there yet. The two languages are told apart by
  // their starter note's id.
  const openExample = (lang: "en" | "ja") => {
    if (!doc) return;
    const marker = lang === "ja" ? "ja-tang-start" : "tang-start";
    let target = doc.boxes.find((b) => b.notes.some((n) => n.id === marker));
    if (!target) {
      target = lang === "ja" ? createJapaneseExampleBox(uid()) : createExampleBox(uid());
      board.addBox(target);
    }
    openBox(target);
  };
  const newBox = () => {
    if (!doc) return;
    const created: Box = { id: uid(), name: `ボックス${doc.boxes.length + 1}`, notes: [], walls: [newWall("壁1")] };
    board.addBox(created);
    openBox(created);
  };
  const shareBox = (shared: boolean) => {
    if (!box) return;
    board.setShared(box.id, shared)
      .then(() => setNotice(shared
        ? "共有ボックスにしました。このスペースを共有した相手も編集できます"
        : "個人ボックスに戻しました"))
      .catch((e) => setNotice(`共有設定を変えられませんでした: ${errorMessage(e)}`));
  };
  const removeBox = () => {
    if (!doc || !box) return;
    const target = box;
    const next = doc.boxes.find((b) => b.id !== target.id);
    board.deleteBox(target.id)
      .then(() => {
        if (next) openBox(next);
        setNotice(`ボックス「${target.name}」を削除しました`);
      })
      .catch((e) => setNotice(`削除できませんでした: ${errorMessage(e)}`));
    setBoxSheet(false);
  };

  // ---------- walls ----------
  const addWall = () => {
    if (!box) return;
    const created = newWall(`壁${box.walls.length + 1}`);
    editCurrentBox((b) => b.walls.push(created));
    selectWall(created.id);
  };
  const deleteWall = (target: Wall) => {
    if (!box || !wall) return;
    const rest = box.walls.filter((w) => w.id !== target.id);
    editCurrentBox((b) => { b.walls = b.walls.filter((w) => w.id !== target.id); });
    if (wall.id === target.id) selectWall(rest[0]?.id ?? "");
    setConfirmDeleteWall(null);
    setNotice(`壁「${target.name}」を消去しました`);
  };
  const tapActiveWall = (w: Wall) => {
    if (w.memo.trim()) memo.show(w.memo);
    else setNotice("この壁には壁メモがありません。下のメモボタンから書けます");
  };

  // ---------- undo, modes, keyboard ----------
  const applyHistory = (direction: "undo" | "redo") => {
    if (!box || !canEdit || g.busy()) return;
    const result = board.stepHistory(direction, box.id);
    if (result.status === "empty") {
      setNotice(direction === "undo" ? "戻せる変更はまだありません" : "やり直せる変更はありません");
      return;
    }
    if (result.status === "superseded") {
      setNotice(direction === "undo"
        ? "その変更はすでに置き換わっていました。もう一度押すとさらに戻ります"
        : "その変更はすでに置き換わっていました");
      return;
    }
    setSelection(null);
    setYarnFrom(null);
    setEditing(null);
    if (result.box.walls.some((w) => w.id === result.wallId)) setWallId(result.wallId);
    setNotice(direction === "undo" ? "一つ戻しました" : "やり直しました");
  };

  const enterEditMode = () => {
    setViewMode(false);
    setNotice("編集モードです。付箋や毛糸を動かしたり、ダブルタップで編集できます");
  };
  const enterViewMode = () => {
    setViewMode(true);
    setMode("move");
    setSelection(null);
    setYarnFrom(null);
    setImageMenu(false);
    setBankAddOpen(false);
    setEditing(null);
    backup.cancel();
    setNotice("見るだけモードです。札や長メモはタップで開けます");
  };

  useKeyboard({
    blocked: !!(editing || boxSheet || confirmDeleteWall || image.crop),
    escape: () => {
      setSelection(null);
      setYarnFrom(null);
      setMode("move");
      setPanel("none");
      setImageMenu(false);
    },
    history: applyHistory,
    openSelected: () => {
      if (!canEdit || selection?.type !== "placement") return;
      const p = wall?.placements.find((x) => x.id === selection.id);
      if (p) openNote(p.noteId, p.id);
    },
    deleteSelected: () => {
      if (!canEdit || !selection) return false;
      const { type, id } = selection;
      // Backdrops are removed with their own button only.
      if (type !== "backdrop") editWall((w) => {
        if (type === "placement") removePlacement(w, id);
        else if (type === "pin") removePin(w, id);
        else if (type === "yarn") w.yarns = w.yarns.filter((y) => y.id !== id);
        else w.enclosures = w.enclosures.filter((x) => x.id !== id);
      });
      setSelection(null);
      return true;
    },
  });

  if (!doc || !box || !wall) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        <SafeAreaTopScrim backgroundColor="var(--bg)" />
        <p className="p-6">
          {board.loadFailed ? "読み込みに失敗しました。再読み込みしてください。" : "壁を開いています…"}
        </p>
      </div>
    );
  }

  // ---------- what to draw ----------
  const anchor = (ep: Endpoint): Point | null => {
    if (ep.type === "pin") {
      const pin = wall.pins.find((x) => x.id === ep.id);
      return pin ? (g.dragPos?.pins[pin.id] ?? { x: pin.x, y: pin.y }) : null;
    }
    const p = wall.placements.find((x) => x.id === ep.id);
    if (!p || !noteById.has(p.noteId)) return null;
    return pinPoint(g.dragPos?.placements[p.id] ?? p, sizeOf(p), p.rot, p.pinSide);
  };
  const scene: Scene = {
    wall, view, mode, canEdit, selection, yarnFrom, g,
    heldBy: presence.heldBy, anchor, tagFolded, placementFolded,
  };
  const resizeEnclosureByKey = (id: string, corner: Corner, dx: number, dy: number) => {
    editWall((w) => {
      const enc = w.enclosures.find((x) => x.id === id);
      if (enc) Object.assign(enc, resizedEnclosure(enc, corner, dx, dy));
    }, `enc-size:${id}`);
  };

  const selYarn = selection?.type === "yarn" ? wall.yarns.find((y) => y.id === selection.id) : undefined;
  const selEnc = selection?.type === "enclosure" ? wall.enclosures.find((x) => x.id === selection.id) : undefined;
  const selBackdrop = selection?.type === "backdrop" ? wall.backdrops.find((x) => x.id === selection.id) : undefined;
  const editingNote = editing ? noteById.get(editing.noteId) : undefined;
  const editingPlacement = editing?.placementId ? wall.placements.find((p) => p.id === editing.placementId) : undefined;
  const ghostNote = bank.ghost ? noteById.get(bank.ghost.noteId) : undefined;
  const closeSelection = () => setSelection(null);

  return (
    <div className="flex h-dvh-safe flex-col bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <Header saveMsg={board.saveMsg} box={box} shared={!!boxMeta?.shared} present={presence.present}
        onOpenBoxes={() => setBoxSheet(true)} />
      <input ref={image.fileRef} type="file" accept={IMAGE_TYPES.join(",")} className="hidden" aria-label="画像ファイルを選ぶ"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) image.onFile(f); e.target.value = ""; }} />
      <WallRail boxId={box.id} walls={box.walls} wall={wall} canEdit={canEdit}
        onSelect={selectWall} onTapActive={tapActiveWall} onRequestDelete={setConfirmDeleteWall} onAdd={addWall} />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
          <WallCanvas scene={scene} containerRef={containerRef} noteById={noteById} imageUrls={imageUrls}
            onOpenNote={(p) => openNote(p.noteId, p.id)} onFold={toggleFold} onMeasure={onMeasure}
            onResizeEnclosure={resizeEnclosureByKey}
            onSelectYarn={(id) => { setPanel("none"); setSelection({ type: "yarn", id }); }}>
            <CanvasOverlays wall={wall} view={view} mode={mode} canEdit={canEdit} mayEdit={mayEdit}
              memo={memo} panelOpen={panel === "memo"}
              hintVisible={panel === "none" && !selYarn && !selEnc && !selBackdrop}
              notice={notice} yarnFrom={yarnFrom} others={presence.others} dragging={!!bank.ghost}
              onOpenMemo={() => { memo.hide(); setSelection(null); setPanel("memo"); }} />
          </WallCanvas>

          {(selYarn || selEnc || selBackdrop) && !g.dragPos?.enc && (
            <SelectionPanel selEnc={selEnc} selBackdrop={selBackdrop}
              selBackdropIndex={selBackdrop ? wall.backdrops.indexOf(selBackdrop) : -1} selYarn={selYarn}
              canEdit={canEdit} editWall={editWall} onReplaceBackdrop={(id) => pickImage("backdrop", id)}
              setNotice={setNotice} onClose={closeSelection} />
          )}
          {panel === "memo" && (
            <MemoPanel wall={wall} canEdit={canEdit} editWall={editWall}
              onPickBackdrop={(replaceId) => pickImage("backdrop", replaceId)}
              onBackdropRemoved={(id) => setSelection((s) => (s?.type === "backdrop" && s.id === id ? null : s))}
              setNotice={setNotice} onClose={closePanel} />
          )}
          {panel === "backup" && (
            <BackupPanel canEdit={canEdit} exporting={backup.exporting} importing={backup.importing}
              backupLink={backup.link} confirmImport={backup.pending}
              onExport={() => void backup.exportJson()} onImportFile={(f) => void backup.chooseFile(f)}
              onImport={() => { if (canEditRef.current) void backup.restore(); }}
              onCancelImport={backup.cancel} onClose={closePanel} />
          )}
          {imageMenu && canEdit && <ImageMenu onPick={pickImage} onClose={() => setImageMenu(false)} />}

          <ToolDock canEdit={canEdit} mayEdit={mayEdit} mode={mode}
            canUndo={board.canStep("undo", box.id)} canRedo={board.canStep("redo", box.id)}
            imageMenu={imageMenu} panel={panel}
            onMode={(m) => { setMode(m); if (m === "move" || m === "enclose") setYarnFrom(null); }}
            onUndo={() => applyHistory("undo")} onRedo={() => applyHistory("redo")}
            onNewNote={() => createNote("short", true)}
            onImageMenu={() => { setPanel("none"); setImageMenu(!imageMenu); }}
            onMemo={() => { memo.hide(); setSelection(null); setPanel(panel === "memo" ? "none" : "memo"); }}
            onFit={() => g.fitView()}
            onBackup={() => { setSelection(null); setPanel(panel === "backup" ? "none" : "backup"); }}
            onEdit={enterEditMode} onLook={enterViewMode} />
        </div>

        <NoteBank box={box} noteById={noteById} canEdit={canEdit} imageUrls={imageUrls}
          addOpen={bankAddOpen} setAddOpen={setBankAddOpen}
          duplicate={bankDuplicate} setDuplicate={setBankDuplicate}
          bankRef={bank.bankRef} listRef={bank.listRef} startDrag={bank.start}
          onOpen={openNote} onPlace={(id, duplicate) => placeNoteAt(id, duplicate, scatteredCenter())}
          onCreate={(kind) => createNote(kind, false)} onPickImage={() => pickImage("note")} />
      </div>

      {bank.ghost && ghostNote && <DragGhost ghost={bank.ghost} note={ghostNote} imageUrls={imageUrls} />}

      {boxSheet && (
        <BoxSheet boxes={doc.boxes} box={box} meta={meta} canEdit={canEdit} readOnly={readOnly} viewMode={viewMode}
          onClose={() => setBoxSheet(false)} onOpen={openBox} onNew={newBox} onExample={openExample}
          onRename={(name) => editCurrentBox((b) => { b.name = name; }, `box-name:${box.id}`)}
          onShare={shareBox} onDelete={removeBox} />
      )}
      {confirmDeleteWall && (
        <DeleteWallDialog target={confirmDeleteWall} last={box.walls.length <= 1}
          onConfirm={() => deleteWall(confirmDeleteWall)} onClose={() => setConfirmDeleteWall(null)} />
      )}
      {image.crop && (
        <CropDialog key={image.crop.url} src={image.crop} purpose={image.purpose}
          onConfirm={(rect) => void image.commit(rect)} onCancel={image.cancel} />
      )}
      {editingNote && (
        <NoteEditor key={editingNote.id} note={editingNote} readOnly={!canEdit}
          pinSide={editing?.placementId ? (editingPlacement?.pinSide ?? "top") : undefined}
          onSave={(patch, pinSide) => {
            editCurrentBox((b) => {
              const n = b.notes.find((x) => x.id === editingNote.id);
              if (n) Object.assign(n, patch);
              if (!pinSide) return;
              for (const w of b.walls) {
                const p = w.placements.find((x) => x.id === editing?.placementId);
                if (p) p.pinSide = pinSide;
              }
            });
            setEditing(null);
          }}
          onDelete={() => { editCurrentBox((b) => deleteNote(b, editingNote.id)); setEditing(null); }}
          onRemoveFromWall={editing?.placementId ? () => {
            const id = editing.placementId;
            if (id) editWall((w) => removePlacement(w, id));
            setSelection(null);
            setEditing(null);
            setNotice("壁から外しました（原本はバンクに残っています）");
          } : undefined}
          onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

const EMPTY_WALL = newWall("");
