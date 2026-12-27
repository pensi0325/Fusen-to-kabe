// The document and everything that keeps it safe: loading, merging with other
// people's changes, saving, and undo.
//
// The current document lives in a ref as well as in state, so edits, server
// answers and undo always build on the latest one without doing side effects
// inside React state updaters. Boxes in it are never mutated: an edit makes a
// new box object (see model/boxJson.ts).
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { createExampleBox } from "../exampleBoard";
import { boxJson } from "../model/boxJson";
import * as history from "../model/history";
import { applySaved, initialDoc, isDirty, reconcile, takeServer, type Base, type ServerBox } from "../model/sync";
import type { Box, BoxMeta, Doc } from "../types";
import { errorMessage, uid } from "../util";

const SAVE_DELAY = 500;
const retryDelay = (attempts: number) => Math.min(30_000, 1000 * 2 ** attempts);
interface Failure { json: string; attempts: number; retryAt: number; message: string }

export function useBoard() {
  const queryClient = useQueryClient();
  const stateQuery = useQuery({ queryKey: ["state"], queryFn: () => api.getState({}) });
  const [doc, setDocState] = useState<Doc | null>(null);
  const docRef = useRef<Doc | null>(null);
  const setDoc = useCallback((next: Doc | null) => {
    docRef.current = next;
    setDocState(next);
  }, []);
  const [meta, setMeta] = useState<Record<string, BoxMeta>>({});
  const [saveMsg, setSaveMsg] = useState("");
  const [saveTick, setSaveTick] = useState(0);
  const baseRef = useRef<Base>(new Map());
  const savingRef = useRef(new Set<string>());
  // Server versions that arrived while that box was being saved.
  const deferredRef = useRef(new Map<string, ServerBox>());
  const failuresRef = useRef(new Map<string, Failure>());
  // Only refs change while recording; the document change re-renders, which is
  // what refreshes the undo buttons.
  const historyRef = useRef(history.emptyHistory());

  const you = stateQuery.data?.you ?? null;
  const readOnly = !you || you.role === "view";

  // Bring in the server's boxes: on first load and on every refetch.
  useEffect(() => {
    const data = stateQuery.data;
    if (!data) return;
    setMeta((prev) => {
      const next: Record<string, BoxMeta> = {};
      for (const b of data.boxes)
        next[b.id] = { shared: b.shared, mine: b.mine, ownerName: b.ownerName, rev: b.rev };
      for (const [id, m] of Object.entries(prev)) if (!(id in next)) next[id] = m;
      return JSON.stringify(next) === JSON.stringify(prev) ? prev : next;
    });
    const prev = docRef.current;
    let next = prev
      ? reconcile(prev, data.boxes, baseRef.current, savingRef.current, deferredRef.current)
      : initialDoc(data.boxes, baseRef.current, createExampleBox, uid);
    // Nothing left to show: open on the example board again. Editors get it
    // saved as their own; viewers and guests just look at it locally.
    if (!next.boxes.length) next = { version: 1, boxes: [createExampleBox(uid())] };
    if (next !== prev) setDoc(next);
  }, [stateQuery.data, setDoc]);

  const replaceBox = useCallback((box: Box) => {
    const cur = docRef.current;
    if (cur) setDoc({ ...cur, boxes: cur.boxes.map((b) => (b.id === box.id ? box : b)) });
  }, [setDoc]);

  const saveBoxNow = useCallback(async (b: Box) => {
    if (savingRef.current.has(b.id)) return;
    savingRef.current.add(b.id);
    const sentJson = boxJson(b);
    const base = baseRef.current.get(b.id);
    try {
      const res = await api.saveBox({
        boxId: b.id, doc: sentJson,
        baseRev: base?.rev ?? 0, baseDoc: base?.json ?? sentJson,
      });
      failuresRef.current.delete(b.id);
      setMeta((prev) => ({
        ...prev,
        [b.id]: { ...(prev[b.id] ?? { shared: false, mine: true, ownerName: null }), rev: res.rev },
      }));
      const local = docRef.current?.boxes.find((x) => x.id === b.id);
      if (local) {
        const next = applySaved(local, sentJson, res, baseRef.current);
        if (next !== local) replaceBox(next);
      }
    } catch (e) {
      const attempts = (failuresRef.current.get(b.id)?.attempts ?? 0) + 1;
      failuresRef.current.set(b.id, {
        json: sentJson, attempts, retryAt: Date.now() + retryDelay(attempts), message: errorMessage(e),
      });
    } finally {
      savingRef.current.delete(b.id);
      // Anything newer than the answer (someone else saved after me).
      const later = deferredRef.current.get(b.id);
      deferredRef.current.delete(b.id);
      const local = docRef.current?.boxes.find((x) => x.id === b.id);
      if (later && local && baseRef.current.has(b.id)) {
        const next = takeServer(local, later, baseRef.current);
        if (next !== local) replaceBox(next);
      }
      setSaveTick((t) => t + 1);
    }
  }, [replaceBox]);

  // Debounced per-box save of whatever differs from its merge base. A failed
  // save waits longer each time (a fresh edit is tried right away) and its
  // reason stays on screen until it goes through.
  useEffect(() => {
    if (!doc) return;
    if (readOnly) { setSaveMsg(""); return; } // viewers and guests never write
    const dirty = doc.boxes.filter((b) => isDirty(b, baseRef.current));
    const failures = failuresRef.current;
    for (const id of failures.keys()) if (!dirty.some((b) => b.id === id)) failures.delete(id);
    const failed = dirty.map((b) => failures.get(b.id)).find(Boolean);
    setSaveMsg(failed ? `保存失敗: ${failed.message}` : dirty.length ? "保存中…" : "保存済み");
    if (!dirty.length) return;
    const waitFor = (b: Box) => {
      const f = failures.get(b.id);
      return f && f.json === boxJson(b) ? Math.max(0, f.retryAt - Date.now()) : 0;
    };
    const delay = Math.max(SAVE_DELAY, Math.min(...dirty.map(waitFor)) + 20);
    const t = setTimeout(() => { for (const b of dirty) if (!waitFor(b)) void saveBoxNow(b); }, delay);
    return () => clearTimeout(t);
  }, [doc, saveTick, saveBoxNow, readOnly]);

  // Switching apps or closing right after an edit must not wait out the delay.
  useEffect(() => {
    const flush = () => {
      if (document.visibilityState !== "hidden" || readOnly) return;
      for (const b of docRef.current?.boxes ?? []) if (isDirty(b, baseRef.current)) void saveBoxNow(b);
    };
    document.addEventListener("visibilitychange", flush);
    return () => document.removeEventListener("visibilitychange", flush);
  }, [readOnly, saveBoxNow]);

  // One edit to one box, remembered for undo. The caller checks permission.
  const editBox = useCallback((boxId: string, fn: (b: Box) => void, opts: { wallId: string; coalesceKey?: string }) => {
    const current = docRef.current?.boxes.find((b) => b.id === boxId);
    if (!current) return;
    const next = structuredClone(current);
    fn(next);
    const before = boxJson(current), after = boxJson(next);
    if (before === after) return;
    history.record(historyRef.current, { boxId, before, after, at: Date.now(), ...opts });
    replaceBox(next);
  }, [replaceBox]);

  const stepHistory = useCallback((direction: history.Direction, boxId: string): history.StepResult => {
    const current = docRef.current?.boxes.find((b) => b.id === boxId);
    if (!current) return { status: "empty" };
    const result = history.step(historyRef.current, direction, current);
    if (result.status === "applied") replaceBox(result.box);
    return result;
  }, [replaceBox]);

  const canStep = (direction: history.Direction, boxId: string) =>
    history.canStep(historyRef.current, direction, boxId);

  // A box made here and not saved yet: it is mine by construction.
  const addBox = useCallback((box: Box) => {
    const cur = docRef.current;
    if (!cur) return;
    setDoc({ ...cur, boxes: [...cur.boxes, box] });
    setMeta((prev) => ({ ...prev, [box.id]: { shared: false, mine: true, ownerName: null, rev: 0 } }));
  }, [setDoc]);

  const deleteBox = useCallback(async (boxId: string) => {
    await api.deleteBox({ boxId });
    baseRef.current.delete(boxId);
    const cur = docRef.current;
    if (cur) setDoc({ ...cur, boxes: cur.boxes.filter((b) => b.id !== boxId) });
  }, [setDoc]);

  const setShared = useCallback(async (boxId: string, shared: boolean) => {
    await api.setBoxShared({ boxId, shared });
    setMeta((prev) => {
      const m = prev[boxId];
      return m ? { ...prev, [boxId]: { ...m, shared } } : prev;
    });
  }, []);

  // Replace my personal boxes (restoring a backup), then load from scratch.
  const importBoxes = useCallback(async (boxes: Box[]) => {
    await api.importBoxes({ docs: boxes.map((b) => JSON.stringify(b)) });
    baseRef.current.clear();
    failuresRef.current.clear();
    deferredRef.current.clear();
    historyRef.current = history.emptyHistory();
    setMeta({});
    setDoc(null);
    // Reset, not just invalidate: the refetch may already have arrived before
    // the import answered, and identical data would not rebuild the document.
    await queryClient.resetQueries({ queryKey: ["state"] });
  }, [queryClient, setDoc]);

  return {
    doc, meta, readOnly, saveMsg, loadFailed: stateQuery.isError,
    editBox, stepHistory, canStep, addBox, deleteBox, setShared, importBoxes,
  };
}
