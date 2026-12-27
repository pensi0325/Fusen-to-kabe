// Who else is on this wall, and telling them where I am.
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSpaceViewer } from "@hatch/space-sdk/client";
import { api } from "../api";
import type { Point, PresencePerson } from "../types";

interface MyPresence {
  boxId: string | null; wallId: string | null;
  x: number | null; y: number | null; holding: string | null;
}

export function usePresence(boxId: string | undefined, wallId: string | undefined, readOnly: boolean) {
  const queryClient = useQueryClient();
  const viewer = useSpaceViewer();
  // Entries expire after 20s on the server; asking again now and then is what
  // makes a silent person's cursor actually leave the screen.
  const query = useQuery({ queryKey: ["presence"], queryFn: () => api.getPresence({}), refetchInterval: 10_000 });

  const others = useMemo<PresencePerson[]>(
    () => (query.data?.people ?? []).filter((p) => !p.self && p.boxId === boxId && p.wallId === wallId),
    [query.data, boxId, wallId],
  );
  const heldBy = useCallback((holding: string) => others.find((p) => p.holding === holding), [others]);

  // Report my own presence, throttled; holding changes go immediately.
  const state = useRef<MyPresence & { lastSent: number; timer: ReturnType<typeof setTimeout> | null }>(
    { boxId: null, wallId: null, x: null, y: null, holding: null, lastSent: 0, timer: null });
  const nameRef = useRef<string | null>(null);
  nameRef.current = viewer?.host.name ?? null;
  const send = useCallback((patch: Partial<MyPresence>, force = false) => {
    const st = state.current;
    Object.assign(st, patch);
    const flush = () => {
      st.timer = null;
      st.lastSent = Date.now();
      api.setPresence({
        boxId: st.boxId, wallId: st.wallId, x: st.x, y: st.y,
        holding: st.holding, name: nameRef.current,
      }).catch(() => {});
    };
    if (force || Date.now() - st.lastSent >= 400) {
      if (st.timer) clearTimeout(st.timer);
      flush();
    } else if (!st.timer) {
      st.timer = setTimeout(flush, 420);
    }
  }, []);

  useEffect(() => {
    if (readOnly || !boxId || !wallId) return;
    send({ boxId, wallId, holding: null }, true);
  }, [boxId, wallId, readOnly, send]);
  // Someone joining or leaving may strand a stale cursor; refresh.
  const presentCount = viewer?.present.length ?? 0;
  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey: ["presence"] });
  }, [presentCount, queryClient]);

  // Mouse only: a finger has no hover position.
  const reportCursor = useCallback((p: Point) => {
    if (readOnly || !boxId || !wallId) return;
    const st = state.current;
    if (st.x === null || Math.hypot(p.x - st.x, p.y - (st.y ?? 0)) > 6) send({ boxId, wallId, x: p.x, y: p.y });
  }, [readOnly, boxId, wallId, send]);
  // What I am holding, so others don't grab it too.
  const hold = useCallback((holding: string | null) => {
    if (readOnly || (holding === null && !state.current.holding)) return;
    send({ holding }, true);
  }, [readOnly, send]);

  return { others, heldBy, reportCursor, hold, present: viewer?.present ?? [] };
}
