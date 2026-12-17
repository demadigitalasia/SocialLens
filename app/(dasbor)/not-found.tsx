import Link from "next/link";
import { Kosong } from "@/components/kosong";

export default function TidakAda() {
  return (
    <section className="c">
      <Kosong jenis="cari" judul="Halaman atau akun tidak ditemukan">
        Mungkin tautannya salah atau akunnya sudah dihapus.
        <Link className="ut" href="/">Kembali ke Beranda</Link>
      </Kosong>
    </section>
  );
}
