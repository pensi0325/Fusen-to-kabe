// Hand a generated file to the person. On phones (above all inside an
// in-app webview) a detached anchor click is silently ignored, and the
// async work before it can also lose the tap's user-activation, so:
// prefer the share sheet when the platform offers file sharing, and
// otherwise click an anchor that is actually in the document. Returns
// how it went so the caller can also leave a tappable link behind.
export async function deliverFile(name: string, content: string, type: string): Promise<"shared" | "download" | "cancelled"> {
  const blob = new Blob([content], { type });
  const nav = navigator as Navigator & {
    canShare?: (data: { files: File[] }) => boolean;
    share?: (data: { files: File[]; title?: string }) => Promise<void>;
  };
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  if (coarse && nav.canShare && nav.share) {
    try {
      const file = new File([blob], name, { type });
      if (nav.canShare({ files: [file] })) {
        await nav.share({ files: [file], title: name });
        return "shared";
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      // Share refused (often: activation lost during async prep).
      // Fall through to the anchor download and the in-panel link.
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return "download";
}
