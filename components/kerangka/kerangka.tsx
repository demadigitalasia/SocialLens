"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { BilahAtas } from "./bilah-atas";
import { cocok, type Menu } from "./ikon";
import { Sidebar, type Pengguna, type Segar } from "./sidebar";
import { COOKIE_NAV, kunciGrup, tulisStatusNav, type StatusNav } from "./status";

type Props = { menu: Menu[]; awal: StatusNav; segar: Segar; pengguna: Pengguna; dataPer: string; children: ReactNode };

/** Sidebar, bilah atas, dan isi halaman. Menyimpan keadaan sidebar di cookie selama setahun. */
export function Kerangka({ menu, awal, segar, pengguna, dataPer, children }: Props) {
  const path = usePathname();
  const p = useSearchParams().get("p");
  // Buka grup atau daftar platform yang memuat halaman ini, supaya posisi pengguna tetap terlihat.
  const sesuaikan = (s: StatusNav): StatusNav => {
    const m = menu.find((x) => cocok(x, path));
    const k = m?.grup ? kunciGrup(m.grup) : "";
    const ks = m?.sub && p ? kunciGrup(m.href) : "";
    if (!(k && s.tutup.includes(k)) && !(ks && !s.subBuka.includes(ks))) return s;
    return { ...s, tutup: s.tutup.filter((x) => x !== k), subBuka: ks && !s.subBuka.includes(ks) ? [...s.subBuka, ks] : s.subBuka };
  };
  const [st, setSt] = useState(() => sesuaikan(awal));
  const [laci, setLaci] = useState(false);

  // Saat alamat berubah: tutup laci dan sesuaikan sidebar. Dihitung saat render, bukan di effect.
  const alamat = path + "?" + (p ?? "");
  const [alamatLalu, setAlamatLalu] = useState(alamat);
  if (alamatLalu !== alamat) {
    setAlamatLalu(alamat);
    setLaci(false);
    const baru = sesuaikan(st);
    if (baru !== st) setSt(baru);
  }

  useEffect(() => {
    document.cookie = `${COOKIE_NAV}=${tulisStatusNav(st)}; path=/; max-age=31536000; samesite=lax`;
  }, [st]);

  useEffect(() => {
    if (!laci) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLaci(false);
    };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [laci]);

  const bukaLaci = useCallback(() => setLaci(true), []);

  return (
    <div className="kr" data-ringkas={st.ringkas || undefined} data-laci={laci || undefined}>
      <Sidebar
        menu={menu}
        ringkas={st.ringkas}
        tutup={st.tutup}
        subBuka={st.subBuka}
        segar={segar}
        pengguna={pengguna}
        onRingkas={() => setSt((s) => ({ ...s, ringkas: !s.ringkas }))}
        onGrup={(k) => setSt((s) => ({ ...s, tutup: s.tutup.includes(k) ? s.tutup.filter((x) => x !== k) : [...s.tutup, k] }))}
        onSub={(k) => setSt((s) => ({ ...s, subBuka: s.subBuka.includes(k) ? s.subBuka.filter((x) => x !== k) : [...s.subBuka, k] }))}
        onTutupLaci={() => setLaci(false)}
      />
      {laci ? <button type="button" className="kr-tirai" aria-label="Tutup menu" tabIndex={-1} onClick={() => setLaci(false)} /> : null}
      <div className="kr-isi">
        <BilahAtas menu={menu} dataPer={dataPer} laci={laci} onLaci={bukaLaci} />
        <main id="m">{children}</main>
      </div>
    </div>
  );
}
