"use client";
import { useActionState, useState, useTransition } from "react";
import { aturSumber, cek, ringkasPerubahan, terapkan, type BarisUbah, type HasilSumber, type Pratinjau } from "./aksi";
import { Kosong } from "@/components/kosong";

const SAMPEL = 200;
const KOLOM: Record<string, string> = { bagian: "Bagian", email: "Email", pic: "PIC", keterangan: "Keterangan", tautan: "Tautan" };

function TabelUbah({ baris, pilih, ganti }: { baris: BarisUbah[]; pilih?: Set<string>; ganti?: (k: string) => void }) {
  const nilai = baris[0]?.ke !== undefined;
  return (
    <div className="sc">
      <table>
        <thead><tr>{ganti ? <th>Pakai Sheets</th> : null}<th>Akun</th><th>Kolom</th>{nilai ? <><th>{ganti ? "Isian manual" : "Sebelum"}</th><th>{ganti ? "Di Sheets" : "Sesudah"}</th></> : null}</tr></thead>
        <tbody>
          {baris.slice(0, SAMPEL).map((r) => (
            <tr key={r.kunci}>
              {ganti ? <td><input type="checkbox" aria-label={`Pakai nilai Sheets untuk ${r.akun}, ${r.kolom}`} checked={pilih!.has(r.kunci)} onChange={() => ganti(r.kunci)} /></td> : null}
              <th>{r.akun}</th><td>{KOLOM[r.kolom]}</td>
              {nilai ? <><td>{r.dari || "-"}</td><td>{r.ke || "-"}</td></> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Daftar({ judul, isi }: { judul: string; isi: string[] }) {
  if (!isi.length) return null;
  return (
    <>
      <h3>{judul} ({isi.length})</h3>
      <ul>{isi.slice(0, SAMPEL).map((x, i) => <li key={i}>{x}</li>)}</ul>
      {isi.length > SAMPEL ? <p className="mk">Menampilkan {SAMPEL} pertama.</p> : null}
    </>
  );
}

function Ringkas() {
  const [h, setH] = useState<{ galat?: string; ringkasan?: string } | null>(null);
  const [sibuk, mulai] = useTransition();
  if (h?.ringkasan) return <><p>{h.ringkasan}</p><p className="mk">Ringkasan AI dari angka di bawah. Periksa rinciannya sebelum menerapkan.</p></>;
  return (
    <p>
      <button type="button" disabled={sibuk} onClick={() => mulai(async () => setH(await ringkasPerubahan()))}>{sibuk ? "Meringkas…" : "Ringkas dengan AI"}</button>
      {h?.galat ? <span role="alert" className="mg"> {h.galat}</span> : null}
    </p>
  );
}

export function PanelRefresh({ admin, ai }: { admin: boolean; ai: boolean }) {
  const [h, setH] = useState<Pratinjau | null>(null);
  const [akhir, setAkhir] = useState<{ galat?: string; ok?: string } | null>(null);
  const [pilih, setPilih] = useState<Set<string>>(new Set());
  const [sibuk, mulai] = useTransition();
  const ganti = (k: string) => setPilih((s) => { const b = new Set(s); if (!b.delete(k)) b.add(k); return b; });
  const periksa = () => mulai(async () => { setAkhir(null); setPilih(new Set()); setH(await cek()); });
  const ya = (tanda: string) => mulai(async () => { setAkhir(await terapkan(tanda, [...pilih])); setH(null); });

  return (
    <div className="fa" style={{ display: "block" }}>
      <p><button type="button" disabled={sibuk} onClick={periksa}>{sibuk ? "Memproses…" : "Periksa perubahan"}</button></p>
      {akhir?.galat ? <p role="alert" className="mg">{akhir.galat}</p> : null}
      {akhir?.ok ? <Kosong jenis="berhasil" judul="Perubahan diterapkan" kecil>{akhir.ok}</Kosong> : null}
      {h && "galat" in h ? <p role="alert" className="mg">{h.galat}</p> : null}
      {h && !("galat" in h) ? (
        <>
          <p role="status">{h.n ? `${h.tambah.length} baru, ${h.ubah.length + h.bentrok.length} kolom berubah, ${h.hapus.length} hilang.` : "Tidak ada perubahan."}</p>
          {h.n && ai ? <Ringkas key={h.sidik} /> : null}
          {h.tanpaPembanding ? <p className="mk">Belum ada salinan Sheets sebelumnya. Hanya akun yang belum terdaftar yang ditambahkan; akun yang ada tidak disentuh.</p> : null}
          <Daftar judul="Dilewati atau perlu dicek" isi={h.ingat} />
          {h.bentrok.length ? (
            <>
              <h3>Diubah manual dan juga berubah di Sheets ({h.bentrok.length})</h3>
              <p className="mk">Isian manual dipertahankan, kecuali yang Anda centang.</p>
              <TabelUbah baris={h.bentrok} pilih={pilih} ganti={admin ? ganti : undefined} />
            </>
          ) : null}
          {h.ubah.length ? <><h3>Berubah ({h.ubah.length})</h3><TabelUbah baris={h.ubah} /></> : null}
          <Daftar judul="Baru" isi={h.tambah.map((t) => `${t.akun}: ${t.ket}`)} />
          <Daftar judul="Hilang dari Sheets (disembunyikan, bisa dipulihkan)" isi={h.hapus} />
          {h.n && admin ? <p><button type="button" disabled={sibuk} onClick={() => ya(h.sidik)}>{sibuk ? "Menerapkan…" : "Terapkan"}</button></p> : null}
          {h.n && !admin ? <p className="mk">Hanya Admin yang bisa menerapkan perubahan.</p> : null}
        </>
      ) : null}
    </div>
  );
}

export function FormSumber({ tautan, jadwal }: { tautan: string; jadwal: string }) {
  const [h, aksi, sibuk] = useActionState<HasilSumber, FormData>(aturSumber, {});
  const [isi, setIsi] = useState({ tautan, jadwal });
  return (
    <form action={aksi} className="fa">
      <label className="lb">Tautan Google Sheets<input name="tautan" type="url" required value={isi.tautan} onChange={(e) => setIsi({ ...isi, tautan: e.target.value })} /></label>
      <label>Pemeriksaan otomatis
        <select name="jadwal" value={isi.jadwal} onChange={(e) => setIsi({ ...isi, jadwal: e.target.value })}>
          <option value="mati">Mati</option><option value="harian">Harian</option><option value="dua-kali">Dua kali sehari</option>
        </select>
      </label>
      <button type="submit" name="kerja" value="periksa" disabled={sibuk}>{sibuk ? "Memeriksa…" : "Periksa tautan"}</button>
      <button type="submit" name="kerja" value="simpan" disabled={sibuk}>Simpan sebagai sumber</button>
      {h.galat ? <p role="alert" className="mg">{h.galat}</p> : null}
      {h.ok ? <p role="status">{h.ok}</p> : null}
      {h.tabs ? <p className="mk">Baris per unit: {h.tabs.map((t) => `${t.unit} ${t.baris}`).join(", ")}.</p> : null}
      {h.ingat?.length ? <p className="mk">{h.ingat.join(" ")}</p> : null}
    </form>
  );
}
