"use client";
import { ChevronDown, ChevronsUpDown, KeyRound, LogOut, PanelLeftClose, PanelLeftOpen, Search, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { keluar } from "@/app/masuk/aksi";
import { IKON, cocok, type Menu } from "./ikon";
import { kunciGrup } from "./status";

const nf = (n: number) => n.toLocaleString("id-ID");

export type Pengguna = { nama: string; email: string; peran: string };
export type Segar = { menunggu: number; galat?: string } | null;

type Props = {
  menu: Menu[];
  ringkas: boolean;
  tutup: string[];
  subBuka: string[];
  segar: Segar;
  pengguna: Pengguna;
  onRingkas: () => void;
  onGrup: (k: string) => void;
  onSub: (k: string) => void;
  onTutupLaci: () => void;
};

const inisial = (n: string) =>
  n.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]!.toUpperCase()).join("") || "?";

export function Sidebar({ menu, ringkas, tutup, subBuka, segar, pengguna, onRingkas, onGrup, onSub, onTutupLaci }: Props) {
  const path = usePathname();
  const sub = useSearchParams().get("p") ?? "";
  const grup = [...new Set(menu.map((m) => m.grup))];
  const tip = (t: string) => (ringkas ? t : undefined);

  return (
    <nav className="sb" id="sb" aria-label="Menu utama">
      <div className="sb-atas">
        <Link href="/" className="sb-logo" aria-label="SocialLens, ke Beranda">
          <Image src="/logo-sociallens.png" alt="" width={114} height={38} priority />
        </Link>
        <button type="button" className="sb-ikon sb-lipat" onClick={onRingkas} aria-label={ringkas ? "Lebarkan sidebar" : "Ringkas sidebar"} data-tip={ringkas ? "Lebarkan sidebar" : undefined}>
          {ringkas ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
        </button>
        <button type="button" className="sb-ikon sb-x" onClick={onTutupLaci} aria-label="Tutup menu">
          <X aria-hidden="true" />
        </button>
      </div>

      <form className="sb-cari" role="search" action="/official">
        <Search aria-hidden="true" />
        <input type="search" name="q" aria-label="Cari akun Official" placeholder="Cari akun Official" />
      </form>

      {segar ? (
        <Link href="/admin/sinkron" className="sb-segar" aria-current={path === "/admin/sinkron" ? "page" : undefined} data-tip={tip(segar.menunggu ? `Refresh data, ${segar.menunggu} perubahan menunggu` : "Refresh data")}>
          <IKON.segar aria-hidden="true" />
          <span>Refresh data</span>
          {segar.menunggu ? <em aria-label={`${segar.menunggu} perubahan menunggu`}>{nf(segar.menunggu)}</em> : null}
        </Link>
      ) : null}
      {segar?.galat && !ringkas ? <small className="sb-galat">{segar.galat}</small> : null}

      <div className="sb-menu">
        {grup.map((g) => {
          const isi = menu.filter((m) => m.grup === g);
          const k = kunciGrup(g);
          const buka = !g || ringkas || !tutup.includes(k);
          return (
            <div className="sb-grup" key={g || "utama"}>
              {g ? (
                <button type="button" className="sb-judul" aria-expanded={buka} aria-controls={"g-" + k} onClick={() => onGrup(k)}>
                  <span>{g}</span>
                  <ChevronDown aria-hidden="true" />
                </button>
              ) : null}
              <div id={"g-" + k} className="sb-isi" hidden={!buka}>
                {isi.map((m) => {
                  const Ikon = IKON[m.ikon];
                  const on = cocok(m, path) && !(m.sub && sub && !ringkas);
                  const ks = kunciGrup(m.href);
                  const subTerbuka = !!m.sub && !ringkas && subBuka.includes(ks);
                  return (
                    <div key={m.href} className="sb-item">
                      <Link href={m.href} aria-current={on ? "page" : undefined} data-tip={tip(m.n ? `${m.judul} (${nf(m.n)})` : m.judul)}>
                        <Ikon aria-hidden="true" />
                        <span>{m.judul}</span>
                        {m.n ? <em>{nf(m.n)}</em> : null}
                      </Link>
                      {m.sub && !ringkas ? (
                        <button type="button" className="sb-ikon sb-buka" aria-expanded={subTerbuka} aria-controls={"sb-" + ks} aria-label={`${subTerbuka ? "Sembunyikan" : "Tampilkan"} ${m.judul} per platform`} onClick={() => onSub(ks)}>
                          <ChevronDown aria-hidden="true" />
                        </button>
                      ) : null}
                      {m.sub && subTerbuka ? (
                        <div className="sb-sub" id={"sb-" + ks} role="group" aria-label={`${m.judul} per platform`}>
                          {m.sub.map((s) => (
                            <Link key={s.p} href={`${m.href}?p=${encodeURIComponent(s.p)}`} aria-current={cocok(m, path) && sub === s.p ? "page" : undefined}>
                              <i style={{ ["--x" as string]: `var(--p${s.i})` }} aria-hidden="true" />
                              <span>{s.p}</span>
                              <small>{nf(s.n)}</small>
                            </Link>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <Akun pengguna={pengguna} ringkas={ringkas} />
    </nav>
  );
}

function Akun({ pengguna, ringkas }: { pengguna: Pengguna; ringkas: boolean }) {
  const [buka, setBuka] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const peran = pengguna.peran === "admin" ? "Admin" : pengguna.peran === "editor" ? "Editor" : "Pembaca";

  useEffect(() => {
    if (!buka) return;
    const luar = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setBuka(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBuka(false);
    };
    document.addEventListener("pointerdown", luar);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", luar);
      document.removeEventListener("keydown", esc);
    };
  }, [buka]);
  const [pathLalu, setPathLalu] = useState(path);
  if (pathLalu !== path) {
    setPathLalu(path);
    setBuka(false);
  }

  return (
    <div className="sb-akun" ref={ref}>
      {buka ? (
        <div className="sb-pop" id="sb-pop">
          <p>
            <b>{pengguna.nama}</b>
            <small>{pengguna.email}</small>
          </p>
          <a href="/profil">
            <KeyRound aria-hidden="true" />
            Ganti kata sandi
          </a>
          <form action={keluar}>
            <button type="submit">
              <LogOut aria-hidden="true" />
              Keluar
            </button>
          </form>
        </div>
      ) : null}
      <button type="button" className="sb-saya" aria-expanded={buka} aria-controls="sb-pop" onClick={() => setBuka((b) => !b)} data-tip={ringkas && !buka ? `${pengguna.nama} · ${peran}` : undefined}>
        <i aria-hidden="true">{inisial(pengguna.nama)}</i>
        <span>
          <b>{pengguna.nama}</b>
          <small>{peran}</small>
        </span>
        <ChevronsUpDown aria-hidden="true" />
      </button>
    </div>
  );
}
