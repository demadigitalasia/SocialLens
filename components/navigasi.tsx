"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useRef } from "react";
import { Activity, AlertTriangle, BarChart3, Building2, CheckCircle2, Grid2x2, History, Home, Info, List, MessageSquare, PlusCircle, Search, Upload, UserRound, Users } from "lucide-react";

const IKON = { rumah: Home, daftar: List, orang: UserRound, grafik: BarChart3, cek: CheckCircle2, kisi: Grid2x2, awas: AlertTriangle, gedung: Building2, info: Info, pesan: MessageSquare, denyut: Activity, tambah: PlusCircle, pengguna: Users, riwayat: History, unggah: Upload };
export type IkonKunci = keyof typeof IKON;

export type Menu = { grup: string; href: string; judul: string; ikon: IkonKunci; n?: number; awalan?: boolean; sub?: { p: string; n: number; i: number }[] };

const nf = (n: number) => n.toLocaleString("id-ID");

export function Navigasi({ menu }: { menu: Menu[] }) {
  const path = usePathname();
  const qs = useSearchParams();
  const router = useRouter();
  const cari = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        cari.current?.focus();
      }
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);

  const aktif = (m: Menu) => (m.awalan ? path === m.href || path.startsWith(m.href + "/") : path === m.href);
  const sub = qs.get("p") ?? "";
  const nilai = menu.find(aktif);
  const pilih = nilai ? (nilai.sub && sub ? `${nilai.href}?p=${sub}` : nilai.href) : "/";

  return (
    <>
      <form className="cr" role="search" action="/official">
        <Search aria-hidden="true" />
        <input ref={cari} type="search" name="q" aria-label="Cari akun Official" placeholder="Cari akun Official" />
      </form>
      <select id="mn" aria-label="Pilih halaman" value={pilih} onChange={(e) => router.push(e.target.value)}>
        {menu.flatMap((m) => [
          <option key={m.href} value={m.href}>{m.grup && m.grup !== "Lainnya" ? m.grup + ": " : ""}{m.judul}</option>,
          ...(m.sub ?? []).map((s) => <option key={m.href + s.p} value={`${m.href}?p=${s.p}`}>↳ {s.p} ({nf(s.n)})</option>),
        ])}
      </select>
      <div id="nv">
        {menu.map((m, idx) => {
          const judulGrup = idx === 0 || menu[idx - 1].grup !== m.grup ? <span key={"g" + m.grup}>{m.grup}</span> : null;
          const Ikon = IKON[m.ikon];
          const on = aktif(m) && !(m.sub && sub);
          return (
            <Fragment key={m.href}>
              {judulGrup}
              <Link href={m.href} aria-current={on ? "page" : undefined}>
                <Ikon aria-hidden="true" />
                {m.judul}
                {m.n ? <em>{nf(m.n)}</em> : null}
              </Link>
              {m.sub ? (
                <div className="sub" role="group" aria-label={`${m.judul} per platform`}>
                  {m.sub.map((s) => (
                    <Link key={s.p} href={`${m.href}?p=${encodeURIComponent(s.p)}`} aria-current={aktif(m) && sub === s.p ? "page" : undefined}>
                      <i className="dot" style={{ ["--x" as string]: `var(--p${s.i})` }} aria-hidden="true" />
                      {s.p}
                      <em>{nf(s.n)}</em>
                    </Link>
                  ))}
                </div>
              ) : null}
            </Fragment>
          );
        })}
      </div>
    </>
  );
}
