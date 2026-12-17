"use client";
import { useActionState } from "react";
import { isiMetrik, type Hasil } from "../../aksi";

export function FormMetrik({ id, hari, kondisi }: { id: number; hari: string; kondisi: readonly string[] }) {
  const [h, aksi, sibuk] = useActionState<Hasil, FormData>(isiMetrik, {});
  // Setelah gagal, isian dipertahankan; setelah berhasil, form dikosongkan.
  const v = h.isi ?? {};
  const angka = (nama: string, label: string, langkah = "1") => (
    <label>{label}<input name={nama} type="number" min="0" step={langkah} defaultValue={v[nama] ?? ""} /></label>
  );
  return (
    <form action={aksi} className="fa" key={h.n ?? 0}>
      <input type="hidden" name="id" value={id} />
      <label>Tanggal cek<input name="tanggal" type="date" max={hari} defaultValue={v.tanggal ?? hari} required /></label>
      {angka("pengikut", "Pengikut")}
      {angka("mengikuti", "Mengikuti")}
      {angka("posting", "Jumlah posting")}
      <label>Posting terakhir<input name="postingTerakhir" type="date" max={hari} defaultValue={v.postingTerakhir ?? ""} /></label>
      {angka("posting30Hari", "Posting 30 hari")}
      {angka("interaksiPerPosting", "Interaksi per posting", "any")}
      <label>Kondisi
        <select name="kondisi" defaultValue={v.kondisi ?? ""}>{kondisi.map((k) => <option key={k} value={k}>{k || "Normal"}</option>)}</select>
      </label>
      <button type="submit" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan metrik"}</button>
      {h.galat ? <p role="alert" className="mg">{h.galat}</p> : null}
      {h.ok ? <p role="status">{h.ok}</p> : null}
    </form>
  );
}
