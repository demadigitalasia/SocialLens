"use client";
import { useActionState } from "react";
import { simpanInstansi, type Hasil } from "./aksi";

export type NilaiInstansi = { id?: number; unit: string; bagian: string; platform: string; akun: string; jumlah: number; alasan: string };

export function FormInstansi({ nilai, unit, platform }: { nilai?: NilaiInstansi; unit: readonly string[]; platform: readonly string[] }) {
  const [h, aksi, sibuk] = useActionState<Hasil, FormData>(simpanInstansi, {});
  const v = { unit: unit[0], bagian: "", platform: platform[0], akun: "", jumlah: 1, alasan: "", ...nilai, ...h.isi };
  return (
    <form action={aksi} className="fa" key={`${nilai?.id ?? "baru"}-${h.n ?? 0}`}>
      {nilai?.id ? <input type="hidden" name="id" value={nilai.id} /> : null}
      <label>Unit<select name="unit" defaultValue={v.unit}>{unit.map((x) => <option key={x}>{x}</option>)}</select></label>
      <label>Bagian<input name="bagian" defaultValue={v.bagian} /></label>
      <label>Platform<select name="platform" defaultValue={v.platform}>{platform.map((x) => <option key={x}>{x}</option>)}</select></label>
      <label>Akun atau pola<input name="akun" defaultValue={v.akun} required /></label>
      <label>Jumlah<input name="jumlah" type="number" min="1" defaultValue={v.jumlah} required /></label>
      <label className="lb">Alasan<input name="alasan" defaultValue={v.alasan} /></label>
      <button type="submit" disabled={sibuk}>{sibuk ? "Menyimpan…" : nilai?.id ? "Simpan perubahan" : "Tambah ke daftar"}</button>
      {h.galat ? <p role="alert" className="mg">{h.galat}</p> : null}
      {h.ok ? <p role="status">{h.ok}</p> : null}
    </form>
  );
}
