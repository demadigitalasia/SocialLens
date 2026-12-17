"use client";
import { ChevronRight, Menu as IkonMenu, Search } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cocok, type Menu } from "./ikon";

// Halaman yang tidak ada di menu tetapi tetap perlu jejak.
const TAMBAHAN: Pick<Menu, "grup" | "href" | "judul" | "awalan">[] = [{ grup: "Admin", href: "/admin/sinkron", judul: "Refresh data" }];

export function BilahAtas({ menu, dataPer, laci, onLaci }: { menu: Menu[]; dataPer: string; laci: boolean; onLaci: () => void }) {
  const path = usePathname();
  const p = useSearchParams().get("p");
  const cari = useRef<HTMLInputElement>(null);
  const [gulir, setGulir] = useState(false);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const el = cari.current;
        if (el && el.offsetParent) el.focus();
        else {
          onLaci();
          setTimeout(() => document.querySelector<HTMLInputElement>(".sb-cari input")?.focus(), 50);
        }
      }
    };
    const g = () => setGulir(scrollY > 4);
    g();
    addEventListener("keydown", k);
    addEventListener("scroll", g, { passive: true });
    return () => {
      removeEventListener("keydown", k);
      removeEventListener("scroll", g);
    };
  }, [onLaci]);

  // Menu paling spesifik yang cocok dengan alamat sekarang.
  const m = [...menu, ...TAMBAHAN].filter((x) => cocok(x, path)).sort((a, b) => b.href.length - a.href.length)[0];
  const jejak = [m?.grup, m?.judul ?? "SocialLens", p && (m as Menu | undefined)?.sub?.some((s) => s.p === p) ? p : null].filter(Boolean) as string[];

  return (
    <div className="ba" data-gulir={gulir || undefined}>
      <button type="button" className="ba-menu" aria-label="Buka menu" aria-expanded={laci} aria-controls="sb" onClick={onLaci}>
        <IkonMenu aria-hidden="true" />
      </button>
      <ol className="ba-jejak" aria-label="Posisi halaman">
        {jejak.map((j, i) => (
          <li key={i} aria-current={i === jejak.length - 1 ? "page" : undefined}>
            {i ? <ChevronRight aria-hidden="true" /> : null}
            <span>{j}</span>
          </li>
        ))}
      </ol>
      <form className="ba-cari" role="search" action="/official">
        <Search aria-hidden="true" />
        <input ref={cari} type="search" name="q" aria-label="Cari akun Official" placeholder="Cari akun Official" />
        <kbd aria-hidden="true">⌘K</kbd>
      </form>
      <span className="ba-data" data-tip="Waktu salinan Google Sheets terakhir">
        <i aria-hidden="true" />
        Data {dataPer}
      </span>
    </div>
  );
}
