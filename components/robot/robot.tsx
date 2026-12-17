"use client";
import { X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Percakapan, useSibuk } from "./percakapan";

function contohUntuk(jalur: string) {
  const unit = /^\/persona\/unit\/([A-Z]+)/.exec(jalur)?.[1];
  if (unit) return [`Ringkas kondisi akun ${unit}`, `Tanda risiko apa yang paling banyak di ${unit}?`];
  if (jalur.startsWith("/persona")) return ["Unit mana yang paling banyak akun Persona?", "Bagaimana kemajuan penertiban?"];
  if (jalur.startsWith("/official")) return ["Akun Official mana yang berhenti posting?", "Lima akun dengan pengikut terbanyak?"];
  return ["Ringkas kondisi akun Official", "Unit mana yang paling banyak akun berhenti?"];
}

/** Gambar datar sementara; pose berpikir saat menunggu jawaban. */
function Gambar({ pikir }: { pikir: boolean }) {
  return (
    <svg viewBox="0 0 48 48" className={pikir ? "rb-g rb-pikir" : "rb-g"} aria-hidden="true">
      <path d="M24 6v6" stroke="#E85002" strokeWidth="3" />
      <circle cx="24" cy="6" r="3" fill="#E85002" stroke="none" />
      <rect x="8" y="12" width="32" height="28" rx="10" fill="#171412" stroke="none" />
      <circle cx="24" cy="24" r="8" fill="#fff" stroke="none" />
      <circle className="rb-mata" cx="24" cy="24" r="4" fill="#E85002" stroke="none" />
      <path d="M18 35h12" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}

export function Robot({ siapa, aktif }: { siapa: string; aktif: boolean }) {
  const jalur = usePathname();
  const [buka, setBuka] = useState(false);
  const tombol = useRef<HTMLButtonElement>(null);
  const sibuk = useSibuk();
  const tutup = () => { setBuka(false); tombol.current?.focus(); };
  useEffect(() => {
    if (!buka) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") tutup(); };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [buka]);
  if (jalur === "/tanya") return null;
  return (
    <div className="rb">
      {buka ? (
        <section className="rb-p" role="dialog" aria-label="Tanya data">
          <div className="qh">
            <h3>Tanya data</h3>
            <button type="button" aria-label="Tutup" onClick={tutup}><X aria-hidden="true" /></button>
          </div>
          <Percakapan siapa={siapa} contoh={contohUntuk(jalur)} aktif={aktif} />
          {aktif ? null : <p><Link href="/admin/ai">Buka Admin › AI</Link></p>}
        </section>
      ) : null}
      <button ref={tombol} type="button" className="rb-t" aria-label="Buka Tanya data" aria-expanded={buka} onClick={() => setBuka(!buka)}>
        <Gambar pikir={sibuk} />
      </button>
    </div>
  );
}
