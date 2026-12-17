import { cookies } from "next/headers";
import { Suspense } from "react";
import { Kerangka } from "@/components/kerangka/kerangka";
import type { Menu } from "@/components/kerangka/ikon";
import { COOKIE_NAV, bacaStatusNav } from "@/components/kerangka/status";
import { Tip } from "@/components/tip";
import { Robot } from "@/components/robot/robot";
import { aiAktif, bacaPengaturan } from "@/lib/ai/pengaturan";
import { penggunaSaatIni } from "@/lib/auth/sesi";
import { ambilData } from "@/lib/data";
import { ambilDb } from "@/lib/db/ambil";
import { jam } from "@/lib/format";
import { bacaCek, sumberAktif } from "@/lib/sinkron/jalankan";
import "./dasbor.css";
import "./kerangka.css";
import "./poles.css";

// Data berasal dari database dan berubah saat refresh, jadi halaman tidak dibuat saat build.
export const dynamic = "force-dynamic";

export default async function TataLetak({ children }: { children: React.ReactNode }) {
  const { A, PS, P, D, kf } = await ambilData();
  const u = (await penggunaSaatIni())!;
  const perPlatform = (rows: { p: string }[]) => {
    const n = Object.fromEntries(P.map((p) => [p, rows.filter((r) => r.p === p).length]));
    return [...P].filter((p) => n[p]).sort((a, b) => n[b] - n[a]).map((p) => ({ p, n: n[p], i: P.indexOf(p) }));
  };
  const cek = u.peran === "pembaca" ? null : bacaCek((await sumberAktif(await ambilDb()))?.hasilPemeriksaan);
  const menunggu = cek ? cek.baru + cek.berubah + cek.hilang : 0;
  const ai = aiAktif(await bacaPengaturan(await ambilDb()));
  // Badge hanya untuk angka yang perlu ditindak; jumlah lain sudah tampil di halamannya.
  const menu: Menu[] = [
    { grup: "", href: "/", judul: "Beranda", ikon: "rumah" },
    { grup: "Akun Official", href: "/official", judul: "List akun", ikon: "daftar" },
    { grup: "Akun Official", href: "/official/profil", judul: "Profil akun", ikon: "orang", awalan: true, sub: perPlatform(A) },
    { grup: "Akun Official", href: "/official/analisis", judul: "Analisis", ikon: "grafik" },
    { grup: "Akun Official", href: "/official/konfirmasi", judul: "Konfirmasi", ikon: "tanya", n: kf.length },
    { grup: "Akun Persona", href: "/persona", judul: "Ringkasan", ikon: "kisi" },
    {
      grup: "Akun Persona", href: "/persona/daftar", judul: "List akun", ikon: "kontak", awalan: true,
      sub: perPlatform(PS),
    },
    { grup: "Akun Persona", href: "/persona/unit", judul: "Rincian unit", ikon: "gedung", awalan: true },
    { grup: "Akun Persona", href: "/persona/risiko", judul: "Analisis risiko", ikon: "awas" },
    { grup: "Akun Persona", href: "/persona/instansi", judul: "Bernama instansi", ikon: "instansi" },
    { grup: "Akun Persona", href: "/persona/penertiban", judul: "Penertiban", ikon: "tertib" },
    { grup: "Alat", href: "/tanya", judul: "Tanya data", ikon: "pesan" },
    { grup: "Alat", href: "/metode", judul: "Data dan metode", ikon: "buku" },
    ...(u.peran === "pembaca"
      ? []
      : [
          { grup: "Admin", href: "/admin/input", judul: "Input data", ikon: "tambah" as const, awalan: true },
          { grup: "Admin", href: "/admin/impor", judul: "Impor CSV", ikon: "unggah" as const },
        ]),
    ...(u.peran === "admin"
      ? [
          { grup: "Admin", href: "/admin/ai", judul: "AI", ikon: "robot" as const },
          { grup: "Admin", href: "/admin/pengguna", judul: "Pengguna", ikon: "pengguna" as const },
          { grup: "Admin", href: "/admin/riwayat", judul: "Riwayat", ikon: "riwayat" as const },
        ]
      : []),
  ];
  return (
    <>
      <Suspense>
        <Kerangka
          menu={menu}
          awal={bacaStatusNav((await cookies()).get(COOKIE_NAV)?.value)}
          segar={u.peran === "pembaca" ? null : { menunggu, galat: cek?.galat || undefined }}
          pengguna={{ nama: u.nama, email: u.email, peran: u.peran }}
          dataPer={jam(D.sheets).replace(/ \d{4} pukul/, ",")}
        >
          {children}
        </Kerangka>
      </Suspense>
      <Tip />
      {ai || u.peran === "admin" ? <Robot siapa={u.email} aktif={ai} /> : null}
    </>
  );
}
