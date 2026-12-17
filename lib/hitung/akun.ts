import { nf, tgl } from "../format";
import type { AkunOfficial } from "./tipe";

export const STATUS = ["Aktif", "Jarang", "Berhenti", "Kosong", "Tidak terbaca"] as const;
export const IKON_STATUS = ["✓", "!", "✕", "○", "?"] as const;

export type Akun = AkunOfficial & { i: number; id: number; d: number | null; st: 0 | 1 | 2 | 3 | 4; why: string; todo: string };

/** Menurunkan status, alasan, dan tindak lanjut tiap akun Official (sama dengan templat lokal). */
export function perkaya(a: AkunOfficial[], ids: number[]): Akun[] {
  return a.map((r, i) => {
    const d = r.last && r.cek ? Math.max(0, Math.round((Date.parse(r.cek) - Date.parse(r.last)) / 864e5)) : null;
    const st = (d !== null ? (d <= 30 ? 0 : d <= 90 ? 1 : 2) : r.k ? 4 : r.n === 0 ? 3 : 4) as Akun["st"];
    const why =
      d !== null
        ? d
          ? `Posting terakhir ${nf(d)} hari sebelum diperiksa`
          : "Posting pada hari pemeriksaan"
        : r.k === "Dikunci"
          ? "Akun dikunci, posting tidak terlihat"
          : r.k
            ? "Akun tidak ditemukan"
            : r.n === 0
              ? "Belum pernah posting"
              : r.cek
                ? "Posting tidak terbaca saat diperiksa"
                : "Belum diperiksa";
    const todo =
      r.k === "Dikunci" ? "Ubah akun menjadi publik"
      : r.p === "X" && r.h === "Kemendagri_RI" ? "Arahkan pengikut ke akun kemendagri"
      : st === 4 ? "Periksa nama akun atau tautan"
      : r.balai ? "Gabungkan ke satu akun balai"
      : st === 3 ? "Mulai isi atau tutup"
      : st === 2 ? "Aktifkan lagi atau tutup"
      : st === 1 ? "Tambah frekuensi posting"
      : r.v ? "Konfirmasi ke unit"
      : !r.c ? "Tetapkan PIC"
      : "Pertahankan";
    return { ...r, i, id: ids[i], d, st, why, todo };
  });
}

const LK: Record<string, string> = {
  Instagram: "https://www.instagram.com/",
  TikTok: "https://www.tiktok.com/@",
  X: "https://x.com/",
  YouTube: "https://www.youtube.com/@",
  Facebook: "https://www.facebook.com/",
};

/** Tautan ke akun: dari kolom tautan bila https, atau dari nama akun bila bentuknya aman. */
export function tautan(r: { l: string; p: string; h: string }): string {
  if (/^https:\/\//.test(r.l)) return r.l;
  const ok = (r.p === "Facebook" ? /^[a-z0-9.]{5,}$/ : /^[A-Za-z0-9_.\-]{2,}$/).test(r.h);
  return ok && LK[r.p] ? LK[r.p] + encodeURIComponent(r.h) : "";
}

export const pengikut = (a: Akun[]) =>
  [...new Map(a.map((r) => [r.p + r.h.toLowerCase(), r])).values()].reduce((x, r) => x + (r.fol || 0), 0);
export const aktif = (a: Akun[]) => a.filter((r) => r.st === 0).length;

export { tgl };
