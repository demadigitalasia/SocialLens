"use client";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { tanyaData } from "@/app/(dasbor)/tanya/aksi";
import type { Jejak } from "@/lib/ai/deepseek";

type Gelembung = { role: "user" | "assistant" | "galat"; content: string; jejak?: Jejak[] };
type Keadaan = { pesan: Gelembung[]; sibuk: boolean };

// Satu percakapan untuk halaman Tanya data dan panel robot; disimpan selama sesi browser, per pengguna.
const KOSONG: Keadaan = { pesan: [], sibuk: false };
let keadaan = KOSONG;
let pemilik = "";
const pendengar = new Set<() => void>();
function ubah(k: Keadaan) {
  keadaan = k;
  try {
    sessionStorage.setItem(`sl_tanya:${pemilik}`, JSON.stringify(k.pesan));
  } catch {}
  pendengar.forEach((f) => f());
}
const langgan = (f: () => void) => (pendengar.add(f), () => void pendengar.delete(f));

function muat(siapa: string) {
  if (pemilik === siapa) return;
  pemilik = siapa;
  let pesan: Gelembung[] = [];
  try {
    pesan = JSON.parse(sessionStorage.getItem(`sl_tanya:${siapa}`) ?? "[]");
  } catch {}
  ubah({ pesan, sibuk: false });
}

async function kirim(teks: string) {
  const t = teks.trim();
  if (!t || keadaan.sibuk) return;
  const siapa = pemilik;
  const pesan: Gelembung[] = [...keadaan.pesan, { role: "user", content: t }];
  ubah({ pesan, sibuk: true });
  let balasan: Gelembung;
  try {
    const r = await tanyaData(pesan.flatMap((m) => (m.role === "galat" ? [] : [{ role: m.role, content: m.content }])));
    balasan = "galat" in r ? { role: "galat", content: r.galat } : { role: "assistant", content: r.jawaban, jejak: r.jejak };
  } catch {
    balasan = { role: "galat", content: "Pertanyaan gagal dikirim. Coba lagi." };
  }
  if (pemilik === siapa) ubah({ pesan: [...pesan, balasan], sibuk: false });
}

const namaHitung: Record<string, string> = { hitung_official: "akun Official", daftar_official: "daftar akun Official", hitung_persona: "akun Persona", penertiban: "penertiban", info_data: "info data" };

const AVATAR = { assistant: "/gambar/robot/robot-berhasil.png", galat: "/gambar/robot/robot-bingung.png" };

export function useSibuk() {
  return useSyncExternalStore(langgan, () => keadaan.sibuk, () => false);
}

export function Percakapan({ siapa, contoh, aktif }: { siapa: string; contoh: string[]; aktif: boolean }) {
  const { pesan, sibuk } = useSyncExternalStore(langgan, () => keadaan, () => KOSONG);
  const [isi, setIsi] = useState("");
  const ujung = useRef<HTMLDivElement>(null);
  // Badan effect memakai kurung: scrollIntoView bisa mengembalikan Promise, yang akan dianggap fungsi pembersih.
  useEffect(() => {
    muat(siapa);
  }, [siapa]);
  useEffect(() => {
    if (pesan.length) ujung.current?.scrollIntoView({ block: "nearest" });
  }, [pesan.length, sibuk]);
  const lepas = () => { void kirim(isi); setIsi(""); };

  return (
    <div className="tn">
      {aktif ? null : <p className="mg">Fitur AI belum aktif. Admin bisa mengisinya di Admin › AI.</p>}
      <div className="tn-isi" aria-live="polite">
        {pesan.length === 0 ? (
          <>
            <div className="tn-sapa">
              <Image src="/gambar/robot/robot-diam.png" alt="" width={1024} height={1024} sizes="96px" />
              <p><b>Halo, saya Lensa.</b>Tanyakan angka di dasbor ini. Coba salah satu contoh di bawah.</p>
            </div>
            <div className="qk">{contoh.map((q) => <button key={q} type="button" disabled={!aktif} onClick={() => kirim(q)}>{q}</button>)}</div>
          </>
        ) : (
          pesan.map((m, i) => (
            <div key={i} className={m.role === "user" ? "tn-b tn-b-user" : "tn-b"}>
              {m.role === "user" ? null : <Image src={AVATAR[m.role]} alt="" width={1024} height={1024} sizes="32px" className="tn-av" />}
              <div className={`tn-g tn-${m.role}`}>
                {m.content.replace(/\*\*/g, "")}
                {m.jejak?.length ? <small>Dihitung dari: {[...new Set(m.jejak.map((j) => namaHitung[j.fungsi] ?? j.fungsi))].join(", ")}</small> : null}
              </div>
            </div>
          ))
        )}
        {sibuk ? (
          <div className="tn-b tn-tunggu">
            <Image src="/gambar/robot/robot-pikir.png" alt="" width={1024} height={1024} sizes="32px" className="tn-av" />
            <p className="mk">Menghitung dan menyusun jawaban…</p>
          </div>
        ) : null}
        <div ref={ujung} />
      </div>
      <form className="qf" onSubmit={(e) => { e.preventDefault(); lepas(); }}>
        <textarea
          rows={2} maxLength={1500} value={isi} onChange={(e) => setIsi(e.target.value)} aria-label="Pertanyaan" placeholder="Tulis pertanyaan tentang data"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); lepas(); } }}
        />
        <button type="submit" disabled={!aktif || sibuk}>Kirim</button>
      </form>
      <p className="mk">
        Pertanyaan diproses DeepSeek di Tiongkok; jangan menulis data pribadi.
        {pesan.length ? <> <button type="button" className="tn-baru" disabled={sibuk} onClick={() => ubah(KOSONG)}>Mulai baru</button></> : null}
      </p>
    </div>
  );
}
