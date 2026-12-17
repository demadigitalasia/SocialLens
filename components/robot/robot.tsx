"use client";
import { X } from "lucide-react";
import Image from "next/image";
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

/** Wajah robot Lensa; pose berpikir saat menunggu jawaban. */
function Gambar({ pikir }: { pikir: boolean }) {
  return (
    <Image src={pikir ? "/gambar/robot/robot-pikir.png" : "/gambar/robot/robot-diam.png"} alt="" width={1024} height={1024} sizes="56px" className={pikir ? "rb-g rb-pikir" : "rb-g"} priority />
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
            <h3><Image src="/gambar/robot/robot-diam.png" alt="" width={1024} height={1024} sizes="28px" className="rb-av" />Tanya data</h3>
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
