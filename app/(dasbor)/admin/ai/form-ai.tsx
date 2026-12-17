"use client";
import { useActionState } from "react";
import { CheckCircle2, KeyRound, PlugZap, Save, Trash2, TriangleAlert } from "lucide-react";
import { aturAi, type Hasil } from "./aksi";

type Props = { model: string; daftar: readonly string[]; batas: number; nyala: boolean; empatAkhir: string; kunciServer: boolean; bisaSimpan: boolean };

export function FormAi(p: Props) {
  const [h, aksi, sibuk] = useActionState<Hasil, FormData>(aturAi, {});
  return (
    <form action={aksi} className="fai" key={h.n ?? 0}>
      <fieldset>
        <legend>Kunci API</legend>
        <label className="fai-kunci">
          <span>Kunci API DeepSeek</span>
          <span className="fai-in">
            <KeyRound aria-hidden="true" />
            <input name="kunci" type="password" autoComplete="off" spellCheck={false} disabled={!p.bisaSimpan}
              placeholder={p.empatAkhir ? `Tersimpan ••••${p.empatAkhir}; kosongkan bila tidak diganti` : p.kunciServer ? "Memakai kunci dari server; isi untuk menggantinya" : "sk-…"} />
          </span>
          <small>Disimpan terenkripsi. Setelah disimpan, hanya empat karakter terakhir yang ditampilkan.</small>
        </label>
        {p.bisaSimpan ? null : (
          <p className="fai-war"><TriangleAlert aria-hidden="true" />ENCRYPTION_KEY belum diisi di server, jadi kunci tidak bisa disimpan lewat halaman ini.</p>
        )}
      </fieldset>

      <fieldset>
        <legend>Pemakaian</legend>
        <div className="fai-2">
          <label>
            <span>Model</span>
            <select name="model" defaultValue={p.model}>{p.daftar.map((m) => <option key={m}>{m}</option>)}</select>
          </label>
          <label>
            <span>Batas pertanyaan</span>
            <span className="fai-in fai-sat">
              <input name="batas" type="number" min="1" max="1000" defaultValue={p.batas} required />
              <em>per pengguna per hari</em>
            </span>
          </label>
        </div>
        <label className="fai-sw">
          <input name="aktif" type="checkbox" role="switch" defaultChecked={p.nyala} />
          <i aria-hidden="true" />
          <span><b>Tanya data aktif</b><small>Bila dimatikan, Tanya data dan ringkasan refresh tidak memanggil DeepSeek.</small></span>
        </label>
      </fieldset>

      <div className="fai-ak">
        <button type="submit" name="kerja" value="simpan" disabled={sibuk} className="ut"><Save aria-hidden="true" />Simpan</button>
        <button type="submit" name="kerja" value="uji" disabled={sibuk}><PlugZap aria-hidden="true" />Uji koneksi</button>
        {p.empatAkhir ? (
          <button type="submit" name="kerja" value="hapus" disabled={sibuk} className="fai-hps"><Trash2 aria-hidden="true" />Hapus kunci tersimpan</button>
        ) : null}
      </div>
      {h.galat ? <p role="alert" className="fai-msg" data-galat=""><TriangleAlert aria-hidden="true" />{h.galat}</p> : null}
      {h.ok ? <p role="status" className="fai-msg"><CheckCircle2 aria-hidden="true" />{h.ok}</p> : null}
    </form>
  );
}
