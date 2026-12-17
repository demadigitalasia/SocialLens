import { asc } from "drizzle-orm";
import Link from "next/link";
import { Kartu, Tabel } from "@/components/grafik/dasar";
import { Kepala } from "@/components/kepala";
import { TombolYakin } from "@/components/tombol-yakin";
import { penggunaSaatIni } from "@/lib/auth/sesi";
import { ambilData } from "@/lib/data";
import { ambilDb } from "@/lib/db/ambil";
import { namaInstansi } from "@/lib/db/skema";
import { sum } from "@/lib/format";
import { PLATFORM, UNIT } from "@/lib/hitung/konstanta";
import { hapusInstansi } from "./aksi";
import { FormInstansi } from "./form-instansi";

export const metadata = { title: "Akun bernama instansi | SocialLens" };

export default async function Instansi({ searchParams }: { searchParams: Promise<{ ubah?: string }> }) {
  const { D } = await ambilData();
  const bolehUbah = (await penggunaSaatIni())?.peran !== "pembaca";
  // Urutan sama dengan D.nama, ditambah id untuk ubah dan hapus.
  const baris = await (await ambilDb()).select().from(namaInstansi).orderBy(asc(namaInstansi.id));
  const id = Number((await searchParams).ubah) || 0;
  const sunting = bolehUbah ? baris.find((r) => r.id === id) : undefined;
  const n = sum(D.nama, (r) => r.n);
  return (
    <>
      <Kepala judul="Akun bernama instansi" sub="Akun di klaster Persona yang terbuka memakai nama instansi. Unit perlu memilih: mengakuinya sebagai akun resmi atau menutupnya." />
      <div className="g">
        <Kartu judul={`${n} akun perlu keputusan`} catatan="Nama yang memuat nama orang ditulis sebagai pola, karena bisa jadi milik pegawai.">
          <Tabel kepala={["Akun", "Unit", "Platform", { nu: "Jumlah" }, "Alasan masuk daftar", ...(bolehUbah ? ["Aksi"] : [])]}>
            {baris.map((r) => (
              <tr key={r.id}>
                <th>{r.akun}</th>
                <td>{r.unit}{r.bagian ? <><br /><small className="mu">{r.bagian}</small></> : null}</td>
                <td>{r.platform}</td><td className="nu">{r.jumlah}</td><td>{r.alasan}</td>
                {bolehUbah ? (
                  <td className="ak">
                    <Link href={`/persona/instansi?ubah=${r.id}`}>Ubah</Link>
                    <TombolYakin aksi={hapusInstansi} id={r.id} label="Hapus" tanya={`Hapus ${r.akun} (${r.unit}) dari daftar?`} />
                  </td>
                ) : null}
              </tr>
            ))}
          </Tabel>
        </Kartu>
        {bolehUbah ? (
          <Kartu judul={sunting ? `Ubah ${sunting.akun}` : "Tambah ke daftar"} catatan={sunting ? <Link href="/persona/instansi">Batal</Link> : undefined}>
            <FormInstansi key={sunting?.id ?? "baru"} nilai={sunting} unit={UNIT} platform={PLATFORM} />
          </Kartu>
        ) : null}
        <Kartu judul="Syarat menjadi akun Official">
          <ol>
            <li><b>Identitas terbuka</b>Nama unit dan tautan situs resmi tercantum di profil.</li>
            <li><b>Ada penanggung jawab</b>PIC dan email dinas tercatat.</li>
            <li><b>Dikonfirmasi unit</b>Pimpinan unit menyatakan akun itu miliknya.</li>
          </ol>
        </Kartu>
      </div>
    </>
  );
}
