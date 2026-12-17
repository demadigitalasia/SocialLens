import Image from "next/image";
import type { ReactNode } from "react";

const GAMBAR = {
  data: "/gambar/kosong/belum-ada-data.png",
  cari: "/gambar/kosong/tidak-ditemukan.png",
  galat: "/gambar/kosong/galat-koneksi.png",
  berhasil: "/gambar/kosong/refresh-berhasil.png",
} as const;

/** Keadaan kosong bergambar: belum ada data, hasil saringan kosong, galat, atau berhasil. */
export function Kosong({ jenis = "data", judul, children, kecil }: { jenis?: keyof typeof GAMBAR; judul: string; children?: ReactNode; kecil?: boolean }) {
  return (
    <div className="kos" data-kecil={kecil || undefined} role="status">
      <Image src={GAMBAR[jenis]} alt="" width={800} height={600} sizes="240px" />
      <b>{judul}</b>
      {children ? <span>{children}</span> : null}
    </div>
  );
}
