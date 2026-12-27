// The wall memo is a transient card, not furniture: it shows when a wall is
// opened or switched to and when its name is tapped, then goes away by itself
// so it never sits over the board.
import { useCallback, useEffect, useRef, useState } from "react";

export function useWallMemo(boxId: string | undefined, wallId: string | undefined, memo: string) {
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Stop the countdown while the card is hovered or focused.
  const pause = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const hide = useCallback(() => { pause(); setVisible(false); }, [pause]);
  const resume = useCallback(() => {
    pause();
    timer.current = setTimeout(() => setVisible(false), 2_500);
  }, [pause]);
  const show = useCallback((text: string) => {
    if (!text.trim()) { hide(); return; }
    pause();
    setVisible(true);
    // Longer memos stay longer: 5 to 12 seconds.
    const ms = Math.min(12_000, Math.max(5_000, 4_000 + text.length * 35));
    timer.current = setTimeout(() => setVisible(false), ms);
  }, [hide, pause]);

  // Keyed on which wall is open, not on the text: editing does not re-pop it.
  useEffect(() => { show(memo); }, [boxId, wallId]);
  useEffect(() => pause, [pause]);

  return { visible, show, hide, pause, resume };
}
