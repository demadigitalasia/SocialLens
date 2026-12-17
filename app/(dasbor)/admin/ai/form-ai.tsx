"use client";
import { useActionState } from "react";
import { aturAi, type Hasil } from "./aksi";

type Props = { model: string; daftar: readonly string[]; batas: number; nyala: boolean; empatAkhir: string; kunciServer: boolean; bisaSimpan: boolean };

export function FormAi(p: Props) {
  const [h, aksi, sibuk] = useActionState<Hasil, FormData>(aturAi, {});
  return (
    <form action={aksi} className="fa" key={h.n ?? 0}>
      <label className="lb">Kunci API DeepSeek
        <input name="kunci" type="password" autoComplete="off" disabled={!p.bisaSimpan}
          placeholder={p.empatAkhir ? `Tersimpan ••••••••${p.empatAkhir}; kosongkan bila tidak diganti` : p.kunciServer ? "Memakai kunci dari server; isi untuk menggantinya" : "sk-…"} />
      </label>
      {p.bisaSimpan ? null : <p className="mg">ENCRYPTION_KEY belum diisi di server, jadi kunci tidak bisa disimpan lewat halaman ini.</p>}
      <label>Model<select name="model" defaultValue={p.model}>{p.daftar.map((m) => <option key={m}>{m}</option>)}</select></label>
      <label>Batas pertanyaan per pengguna per hari<input name="batas" type="number" min="1" max="1000" defaultValue={p.batas} required /></label>
      <label>Tanya data aktif<input name="aktif" type="checkbox" defaultChecked={p.nyala} /></label>
      <button type="submit" name="kerja" value="simpan" disabled={sibuk}>Simpan</button>
      <button type="submit" name="kerja" value="uji" disabled={sibuk}>Uji koneksi</button>
      {p.empatAkhir ? <button type="submit" name="kerja" value="hapus" disabled={sibuk}>Hapus kunci tersimpan</button> : null}
      {h.galat ? <p role="alert" className="mg">{h.galat}</p> : null}
      {h.ok ? <p role="status">{h.ok}</p> : null}
    </form>
  );
}
