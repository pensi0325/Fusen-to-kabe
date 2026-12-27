import type { ReactNode } from "react";

// ---------- icons (stroke, currentColor) ----------
function Icon({ d, extra, dash }: { d: string; extra?: ReactNode; dash?: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} strokeDasharray={dash} />{extra}
    </svg>
  );
}
export const Icons = {
  move: <Icon d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5" />,
  yarn: <Icon d="M6.5 17.5c3.5-1 3-5.5 6.5-6.5s5-1.5 4.5-4.5" extra={<><circle cx="5" cy="19" r="2" /><circle cx="19" cy="5" r="2" /></>} />,
  pin: <Icon d="M12 21s-6.5-5.4-6.5-10.2A6.5 6.5 0 0 1 12 4a6.5 6.5 0 0 1 6.5 6.8C18.5 15.6 12 21 12 21z" extra={<circle cx="12" cy="10.5" r="2.3" />} />,
  enclose: <Icon d="M5 5h14v14H5z" dash="3.5 3" />,
  notePlus: <Icon d="M6 3h9l5 5v13H6zM15 3v5h5M12 11v6M9 14h6" />,
  image: <Icon d="M4 5h16v14H4zM4 16l5-5 3 3 3-3 5 5" extra={<circle cx="9" cy="9.5" r="1.6" />} />,
  memo: <Icon d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h4" />,
  fit: <Icon d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  archive: <Icon d="M4 4h16v5H4zM6 9v11h12V9M10 13h4" />,
  undo: <Icon d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />,
  redo: <Icon d="M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />,
  pencil: <Icon d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1zM14.5 6.5l3 3" />,
  eye: <Icon d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" extra={<circle cx="12" cy="12" r="3" />} />,
  chevron: <Icon d="M6 9l6 6 6-6" />,
  plus: <Icon d="M12 5v14M5 12h14" />,
  x: <Icon d="M6 6l12 12M18 6L6 18" />,
  check: <Icon d="M5 12.5l4.5 4.5L19 7.5" />,
  trash: <Icon d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" />,
  backdrop: <Icon d="M3 5h18v14H3zM3 16l6-6 4 4 3-3 5 5" extra={<circle cx="8.5" cy="9" r="1.6" />} />,
  people: <Icon d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16.5 4.6a3.5 3.5 0 0 1 0 6.8M18 14.7c2 .7 3.5 2.5 3.5 5.3" />,
};
