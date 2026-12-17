"use client";
import { useActionState } from "react";
import { simpanAkun, type Hasil } from "./aksi";

export type NilaiAkun = {
  id?: number; klaster: string; unit: string; bagian: string; platform: string; nama: string; tautan: string;
  email: string; pic: string; perluKonfirmasi: boolean; dasarKlasifikasi: string; keterangan: string;
};

const KOSONG: NilaiAkun = { klaster: "persona", unit: "SETJEN", bagian: "", platform: "Instagram", nama: "", tautan: "", email: "", pic: "", perluKonfirmasi: false, dasarKlasifikasi: "", keterangan: "" };

export function FormAkun({ nilai, unit, platform, dasar }: { nilai?: NilaiAkun; unit: readonly string[]; platform: readonly string[]; dasar: string[] }) {
  const [h, aksi, sibuk] = useActionState<Hasil, FormData>(simpanAkun, {});
  const b = h.isi;
  const asal = nilai ?? KOSONG;
  const v: NilaiAkun = b ? { ...asal, ...b, perluKonfirmasi: b.perluKonfirmasi === "Ya" } as NilaiAkun : asal;
  return (
    <form action={aksi} className="fa" key={`${v.id ?? "baru"}-${h.n ?? 0}`}>
      {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
      <label>Klaster
        <select name="klaster" defaultValue={v.klaster}><option value="official">Official</option><option value="persona">Persona</option></select>
      </label>
      <label>Unit
        <select name="unit" defaultValue={v.unit}>{unit.map((x) => <option key={x}>{x}</option>)}</select>
      </label>
      <label>Bagian<input name="bagian" defaultValue={v.bagian} /></label>
      <label>Platform
        <select name="platform" defaultValue={v.platform}>{platform.map((x) => <option key={x}>{x}</option>)}</select>
      </label>
      <label>Nama akun<input name="nama" defaultValue={v.nama} placeholder="tanpa @, atau tempel tautan profil" /></label>
      <label>Tautan<input name="tautan" type="url" defaultValue={v.tautan} placeholder="https://" /></label>
      <label>Email<input name="email" type="email" defaultValue={v.email} /></label>
      <label>PIC<input name="pic" defaultValue={v.pic} /></label>
      <label>Perlu konfirmasi
        <select name="perluKonfirmasi" defaultValue={v.perluKonfirmasi ? "Ya" : "Tidak"}><option>Tidak</option><option>Ya</option></select>
      </label>
      <label>Dasar klasifikasi
        <input name="dasarKlasifikasi" list="dasar" defaultValue={v.dasarKlasifikasi} required />
        <datalist id="dasar">{dasar.map((x) => <option key={x} value={x} />)}</datalist>
      </label>
      <label className="lb">Keterangan<input name="keterangan" defaultValue={v.keterangan} /></label>
      <button type="submit" disabled={sibuk}>{sibuk ? "Menyimpan…" : v.id ? "Simpan perubahan" : "Tambah akun"}</button>
      {h.galat ? <p role="alert" className="mg">{h.galat}</p> : null}
      {h.ok ? <p role="status">{h.ok}</p> : null}
    </form>
  );
}
