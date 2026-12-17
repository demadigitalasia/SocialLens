import { PLATFORM, UNIT } from "../hitung/konstanta";
import { kunciAkun } from "../impor/baca";
import type { Tab } from "./xlsx";

/** Port dari urai(), bersih(), dan golongkan() di alat/sinkron.py. Aturannya ada di kamus data. */
export type BarisSheet = {
  unit: string;
  platform: string;
  nama: string;
  bagian: string;
  email: string;
  pic: string;
  keterangan: string;
  tautan: string;
};
export const ISI = ["bagian", "email", "pic", "keterangan", "tautan"] as const;

/** Kesalahan yang pesannya boleh ditampilkan ke pengguna. */
export class Gagal extends Error {}

const ALIAS: Record<string, string> = { INSTAGRAM: "Instagram", IG: "Instagram", FACEBOOK: "Facebook", FB: "Facebook", TIKTOK: "TikTok", X: "X", TWITTER: "X", YOUTUBE: "YouTube", YT: "YouTube" };
const RESMI = /kemendagri|kemdagri|kemdg|ditjen|setjen|puspen|dukcapil|polpum|adwil|otda|bangda|pemdes|keuda|bskdn|bpsdm|ipdn|itjen/i;

export const kunciBaris = (r: { unit: string; platform: string; nama: string; email: string }) => `${r.unit}|${r.platform}|${kunciAkun(r.nama, r.email)}`;

export function bersih(v: string | undefined): string {
  const t = (v ?? "").replace(/\p{Cf}/gu, "").replace(/\s+/g, " ").trim();
  return ["-", "tidak ada"].includes(t.toLowerCase()) ? "" : t;
}

const judulKata = (s: string) => s.toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());

export function urai(tab: Tab[]): { baris: Map<string, BarisSheet>; ingat: string[] } {
  const hilang = UNIT.filter((u) => !tab.some((t) => t.nama === u));
  if (hilang.length) throw new Gagal(`Tab tidak ditemukan di Sheets: ${hilang.join(", ")}. Kembalikan nama tabnya, lalu coba lagi.`);
  const hasil = new Map<string, BarisSheet>();
  const ingat: string[] = [];

  for (const { nama: unit, baris } of tab) {
    if (!(UNIT as readonly string[]).includes(unit)) {
      if (baris.some((r) => r.some(bersih))) ingat.push(`Tab "${unit}" berisi data tetapi bukan nama unit, jadi dilewati.`);
      continue;
    }
    const judul = (baris[0] ?? []).map((c) => bersih(c).toUpperCase()).slice(1, 5);
    if (judul.join("|") !== "PLATFORM|EMAIL|NAMA AKUN|KETERANGAN")
      throw new Gagal(`Susunan kolom di tab ${unit} berubah. Kolom B sampai E harus PLATFORM, EMAIL, NAMA AKUN, KETERANGAN.`);

    let bagianJudul = "";
    for (let i = 1; i < baris.length; i++) {
      const v = Array.from({ length: Math.max(6, baris[i].length) }, (_, k) => bersih(baris[i][k]));
      const [no, plat] = v;
      let [, , email, nama, ket] = v;
      if (!email && !nama) {
        if (unit === "SETJEN" && no && !/^\d+(\.0)?$/.test(no)) bagianJudul = no;
        continue;
      }
      if ([plat, email, nama].join("|").toUpperCase() === "PLATFORM|EMAIL|NAMA AKUN") continue;

      nama = nama.replace(/^@+/, "").trim();
      let tautan = "";
      if (nama.toLowerCase().startsWith("http")) {
        const m = /(?:instagram|tiktok|facebook|youtube|twitter|x)\.com\/@?([^/?\s]+)/i.exec(nama);
        tautan = nama;
        nama = m && !["profile.php", "share", "channel"].includes(m[1]) ? m[1] : "";
      }
      if (/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(nama)) [email, nama] = [email || nama, ""];
      let catatanNama = "";
      if (email && !/^[^@]+@[^@]+\.[A-Za-z]{2,}$/.test(email.replace(/ /g, ""))) {
        const akunEmail = email.replace(/^@+/, "").trim();
        if (nama && nama !== akunEmail) catatanNama = `Nama di Sheets: ${nama}`;
        [nama, email] = [akunEmail, ""];
      }
      if (!plat && /^\d+ ?(akun|fb|ig)$/i.test(nama)) continue;
      email = email.replace(/\s/g, "").replaceAll("@gmai.com", "@gmail.com");

      let bagian = bagianJudul;
      let pic = "";
      if (unit === "PEMDES" && ket) {
        const i2 = ket.indexOf("/");
        [bagian, pic] = i2 < 0 ? [ket.trim(), ""] : [ket.slice(0, i2).trim(), ket.slice(i2 + 1).trim()];
        ket = "";
      } else if (["BPSDM", "DUKCAPIL", "KEUDA", "OTDA"].includes(unit)) {
        [bagian, ket] = [ket, ""];
      }
      if (unit === "BPSDM") {
        const m = /https?:\/\/\S+/.exec(bagian);
        if (m) [tautan, bagian] = [tautan || m[0], bagian.slice(0, m.index)];
        bagian = bagian.replace(/[\s-]*BPSDM KEMENDAGRI\s*$/i, "").replace(/^[ -]+|[ -]+$/g, "").replaceAll("BBPKA-PDN", "BBPKA PDN");
      }
      if (unit === "DUKCAPIL") pic = v[5].toUpperCase() !== "PIC" ? judulKata(v[5]) : "";
      ket = [ket, catatanNama].filter(Boolean).join("; ");

      for (const x of plat.split(",")) {
        const p = ALIAS[x.trim().toUpperCase()];
        if (!p || !(PLATFORM as readonly string[]).includes(p)) {
          ingat.push(`${unit} baris ${i + 1}: platform ${!x.trim() ? "kosong" : `"${x.trim()}" tidak dikenal`}, jadi dilewati.`);
          continue;
        }
        const b: BarisSheet = { unit, platform: p, nama, bagian, email, pic, keterangan: ket, tautan };
        // cegah isian sheet dibaca sebagai rumus saat CSV dibuka di Excel
        for (const k of Object.keys(b) as (keyof BarisSheet)[]) if (/^[=+-]/.test(b[k])) b[k] = "'" + b[k];
        const kunci = kunciBaris(b);
        const lama = hasil.get(kunci);
        if (!lama) hasil.set(kunci, b);
        else for (const k of ISI) lama[k] = lama[k] || b[k];
      }
    }
  }
  return { baris: hasil, ingat };
}

export function golongkan(nama: string) {
  const g = (klaster: "official" | "persona", perluKonfirmasi: boolean, dasarKlasifikasi: string) => ({ klaster, perluKonfirmasi, dasarKlasifikasi });
  if (!nama) return g("persona", true, "Hanya ada email, tanpa nama akun");
  if (RESMI.test(nama)) return g("official", true, "Nama akun memuat nama unit kerja");
  if (nama.toLowerCase().includes("dagri")) return g("persona", true, "Nama akun menyinggung instansi, tetapi bukan nama unit kerja");
  return g("persona", false, "Tidak ada ciri unit kerja");
}
