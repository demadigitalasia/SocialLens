import { RefreshCw } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Navigasi, type Menu } from "@/components/navigasi";
import { Tip } from "@/components/tip";
import { Robot } from "@/components/robot/robot";
import { aiAktif, bacaPengaturan } from "@/lib/ai/pengaturan";
import { keluar } from "@/app/masuk/aksi";
import { penggunaSaatIni } from "@/lib/auth/sesi";
import { ambilData } from "@/lib/data";
import { ambilDb } from "@/lib/db/ambil";
import { jam, sum } from "@/lib/format";
import { bacaCek, sumberAktif } from "@/lib/sinkron/jalankan";
import "./dasbor.css";

// Data berasal dari database dan berubah saat refresh, jadi halaman tidak dibuat saat build.
export const dynamic = "force-dynamic";

export default async function TataLetak({ children }: { children: React.ReactNode }) {
  const { A, PS, P, D, NN, kf } = await ambilData();
  const u = (await penggunaSaatIni())!;
  const nplat = Object.fromEntries(P.map((p) => [p, PS.filter((r) => r.p === p).length]));
  const cek = u.peran === "pembaca" ? null : bacaCek((await sumberAktif(await ambilDb()))?.hasilPemeriksaan);
  const menunggu = cek ? cek.baru + cek.berubah + cek.hilang : 0;
  const ai = aiAktif(await bacaPengaturan(await ambilDb()));
  const menu: Menu[] = [
    { grup: "", href: "/", judul: "Beranda", ikon: "rumah" },
    { grup: "Akun Official", href: "/official", judul: "List akun", ikon: "daftar", n: A.length },
    { grup: "Akun Official", href: "/official/profil", judul: "Profil akun", ikon: "orang", awalan: true },
    { grup: "Akun Official", href: "/official/analisis", judul: "Analisis", ikon: "grafik" },
    { grup: "Akun Official", href: "/official/konfirmasi", judul: "Konfirmasi", ikon: "cek", n: kf.length },
    { grup: "Akun Persona", href: "/persona", judul: "Ringkasan", ikon: "kisi", n: NN },
    {
      grup: "Akun Persona", href: "/persona/daftar", judul: "List akun", ikon: "daftar", n: PS.length, awalan: true,
      sub: [...P].sort((a, b) => nplat[b] - nplat[a]).map((p) => ({ p, n: nplat[p], i: P.indexOf(p) })),
    },
    { grup: "Akun Persona", href: "/persona/unit", judul: "Rincian unit", ikon: "gedung", awalan: true },
    { grup: "Akun Persona", href: "/persona/risiko", judul: "Analisis risiko", ikon: "awas" },
    { grup: "Akun Persona", href: "/persona/instansi", judul: "Bernama instansi", ikon: "gedung", n: sum(D.nama, (r) => r.n) },
    { grup: "Akun Persona", href: "/persona/penertiban", judul: "Penertiban", ikon: "cek" },
    { grup: "Lainnya", href: "/tanya", judul: "Tanya data", ikon: "pesan" },
    { grup: "Lainnya", href: "/metode", judul: "Data dan metode", ikon: "info" },
    ...(u.peran === "pembaca" ? [] : [{ grup: "Admin", href: "/admin/input", judul: "Input data", ikon: "tambah" as const, awalan: true }, { grup: "Admin", href: "/admin/impor", judul: "Impor CSV", ikon: "unggah" as const }]),
    ...(u.peran === "admin"
      ? [
          { grup: "Admin", href: "/admin/ai", judul: "AI", ikon: "pesan" as const },
          { grup: "Admin", href: "/admin/pengguna", judul: "Pengguna", ikon: "pengguna" as const },
          { grup: "Admin", href: "/admin/riwayat", judul: "Riwayat", ikon: "riwayat" as const },
        ]
      : []),
  ];
  return (
    <>
      <nav aria-label="Menu utama">
        <b className="br">
          <Image src="/logo-sociallens.png" alt="SocialLens" width={114} height={38} priority />
        </b>
        {u.peran === "pembaca" ? null : (
          <div className="rf">
            <Link href="/admin/sinkron">
              <RefreshCw aria-hidden="true" />
              Refresh data
              {menunggu ? <em>{menunggu}</em> : null}
            </Link>
            {cek?.galat ? <small className="mg">{cek.galat}</small> : null}
          </div>
        )}
        <Suspense>
          <Navigasi menu={menu} />
        </Suspense>
        <div className="rf">
          <div className="us">
            <b>{u.nama}</b>
            <small>{u.email} · {u.peran === "admin" ? "Admin" : u.peran === "editor" ? "Editor" : "Pembaca"}</small>
            <span>
              <a href="/profil">Ganti kata sandi</a>
              <form action={keluar}>
                <button type="submit">Keluar</button>
              </form>
            </span>
          </div>
          <small id="rw">Google Sheets: {jam(D.sheets).replace(/ \d{4} pukul/, ",")}</small>
        </div>
      </nav>
      <main id="m">{children}</main>
      <Tip />
      {ai || u.peran === "admin" ? <Robot siapa={u.email} aktif={ai} /> : null}
    </>
  );
}
