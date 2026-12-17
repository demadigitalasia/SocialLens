"use client";
import { useState, useTransition } from "react";
import type { HasilTerapkan, Pratinjau } from "./aksi";

const SAMPEL = 100;

function Tabel({ judul, baris, galat }: { judul: string; baris: { baris: number; unit: string; platform: string; nama: string; alasan?: string; kolomBerubah?: string[] }[]; galat?: boolean }) {
  if (!baris.length) return null;
  return (
    <>
      <h3>{judul} ({baris.length})</h3>
      <div className="sc">
        <table>
          <thead><tr><th>Baris</th><th>Akun</th><th>Unit</th><th>Platform</th>{galat || baris[0].kolomBerubah ? <th>{galat ? "Alasan" : "Kolom berubah"}</th> : null}</tr></thead>
          <tbody>
            {baris.slice(0, SAMPEL).map((r) => (
              <tr key={r.baris}>
                <td className="nu">{r.baris}</td><th>{r.nama}</th><td>{r.unit}</td><td>{r.platform}</td>
                {galat || r.kolomBerubah ? <td>{galat ? r.alasan : r.kolomBerubah?.join(", ")}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {baris.length > SAMPEL ? <p className="mk">Menampilkan {SAMPEL} baris pertama.</p> : null}
    </>
  );
}

type Aksi = {
  pratinjau: (data: FormData) => Promise<Pratinjau>;
  terapkan: (data: FormData) => Promise<HasilTerapkan>;
  label: string;
};

export function FormImpor({ pratinjau, terapkan, label }: Aksi) {
  const [berkas, setBerkas] = useState<File | null>(null);
  const [hasil, setHasil] = useState<Pratinjau | null>(null);
  const [akhir, setAkhir] = useState<HasilTerapkan | null>(null);
  const [sibuk, mulai] = useTransition();
  const kirim = () => {
    const fd = new FormData();
    if (berkas) fd.set("berkas", berkas);
    return fd;
  };
  const periksa = () =>
    mulai(async () => {
      setAkhir(null);
      setHasil(await pratinjau(kirim()));
    });
  const ya = () =>
    mulai(async () => {
      setAkhir(await terapkan(kirim()));
      setHasil(null);
      setBerkas(null);
    });
  const siap = hasil && !("galat" in hasil) && hasil.baru.length + hasil.berubah.length > 0;
  return (
    <div className="fa" style={{ display: "block" }}>
      <div className="f">
        <input
          type="file"
          accept=".csv,text/csv"
          aria-label={label}
          key={berkas ? "ada" : "kosong"}
          onChange={(e) => {
            setBerkas(e.target.files?.[0] ?? null);
            setHasil(null);
            setAkhir(null);
          }}
        />
        <button type="button" disabled={!berkas || sibuk} onClick={periksa}>{sibuk ? "Memeriksa…" : "Periksa (pratinjau)"}</button>
      </div>
      {akhir?.galat ? <p role="alert" className="mg">{akhir.galat}</p> : null}
      {akhir?.ok ? <p role="status">{akhir.ok}</p> : null}
      {hasil && "galat" in hasil ? <p role="alert" className="mg">{hasil.galat}</p> : null}
      {hasil && !("galat" in hasil) ? (
        <>
          <p role="status">
            <b>{hasil.berkas}</b>: {hasil.jumlah} baris. {hasil.baru.length} baru, {hasil.berubah.length} berubah, {hasil.sama} sama, {hasil.ditolak.length} ditolak.
          </p>
          <Tabel judul="Ditolak" baris={hasil.ditolak} galat />
          <Tabel judul="Berubah" baris={hasil.berubah} />
          <Tabel judul="Baru" baris={hasil.baru} />
          {siap ? (
            <p>
              <button type="button" disabled={sibuk} onClick={ya} style={{ background: "var(--cta)", borderColor: "var(--cta)", color: "#fff", fontWeight: 600 }}>
                {sibuk ? "Menerapkan…" : `Terapkan ${hasil.baru.length + hasil.berubah.length} baris`}
              </button>
              {hasil.ditolak.length ? <span className="mk"> Baris yang ditolak dilewati; sisanya masuk dalam satu transaksi.</span> : null}
            </p>
          ) : (
            <p className="mk">Tidak ada yang bisa diterapkan.</p>
          )}
        </>
      ) : null}
    </div>
  );
}
