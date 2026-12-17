"use client";
import { useEffect, useRef } from "react";

/** Tooltip untuk semua elemen ber-atribut data-tip. */
export function Tip() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = ref.current!;
    const gerak = (e: PointerEvent) => {
      const x = (e.target as Element | null)?.closest?.("[data-tip]") as HTMLElement | null;
      t.hidden = !x;
      if (x) {
        t.textContent = x.dataset.tip ?? "";
        t.style.left = Math.min(e.clientX + 12, innerWidth - t.offsetWidth - 8) + "px";
        t.style.top = Math.min(e.clientY + 14, innerHeight - t.offsetHeight - 8) + "px";
      }
    };
    document.addEventListener("pointermove", gerak);
    return () => document.removeEventListener("pointermove", gerak);
  }, []);
  return <div id="tip" ref={ref} hidden />;
}
