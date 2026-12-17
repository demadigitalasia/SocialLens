"use client";
import { useActionState, useState } from "react";
import { simpanPenertiban, type Hasil } from "./aksi";

type Baris = { u: string; st: string; n: number; c: string };

export function FormPenertiban({ baris }: { baris: Baris[] }) {
  const [h, aksi, sibuk] = useActionState<Hasil, FormData>(simpanPenertiban, {});
  const [unit, setUnit] = useState(baris[0]?.u ?? "");
  const t = baris.find((r) => r.u === unit);
  return (
    <form action={aksi} className="fa">
      <label>Unit
        <select name="unit" value={unit} onChange={(e) => setUnit(e.target.value)}>{baris.map((r) => <option key={r.u}>{r.u}</option>)}</select>
      </label>
      {/* key membuat isian mengikuti unit yang dipilih dan data yang baru disimpan */}
      <label>Status<input key={`s${unit}${t?.st}`} name="status" list="status-tertib" defaultValue={t?.st} required /></label>
      <label>Akun ditutup<input key={`n${unit}${t?.n}`} name="akunDitutup" type="number" min="0" defaultValue={t?.n ?? 0} required /></label>
      <label className="lb">Catatan<input key={`c${unit}${t?.c}`} name="catatan" defaultValue={t?.c} /></label>
      <datalist id="status-tertib">{["Belum ditinjau", "Sedang ditinjau", "Selesai", "Tidak ada akun"].map((s) => <option key={s} value={s} />)}</datalist>
      <button type="submit" disabled={sibuk}>{sibuk ? "Menyimpan…" : "Simpan keputusan"}</button>
      {h.galat ? <p role="alert" className="mg">{h.galat}</p> : null}
      {h.ok ? <p role="status">{h.ok}</p> : null}
    </form>
  );
}
