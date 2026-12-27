// Keyboard: Delete removes the selection, Enter edits, Esc lets go, Ctrl/⌘+Z
// undoes one step (Shift or Ctrl+Y redoes). Inside a text field the browser's
// own text undo keeps working instead.
import { useEffect, useRef } from "react";

export function useKeyboard(handlers: {
  blocked: boolean; // a dialog is open
  escape: () => void;
  history: (direction: "undo" | "redo") => void;
  openSelected: () => void;
  deleteSelected: () => boolean;
}) {
  const latest = useRef(handlers);
  latest.current = handlers;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const h = latest.current;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      // Already used by what has focus (the wall rail, a resize handle).
      if (e.defaultPrevented || h.blocked) return;
      if (e.key === "Escape") { h.escape(); return; }
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (key === "z" || key === "y")) {
        e.preventDefault();
        h.history(e.shiftKey || key === "y" ? "redo" : "undo");
        return;
      }
      // Enter on a focused button presses that button, nothing else.
      if (e.key === "Enter" && t?.tagName !== "BUTTON") h.openSelected();
      if ((e.key === "Delete" || e.key === "Backspace") && h.deleteSelected()) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
