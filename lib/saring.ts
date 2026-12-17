import { ada } from "./format";
import { STATUS, tautan, type Akun } from "./hitung/akun";
import type { AkunPersona } from "./hitung/tipe";

export const QL: Record<string, string> = {
  jenis: "Perlu konfirmasi", dua: "Tercatat di dua unit", sama: "Email dipakai bersama", dom: "Email domain tidak umum",
  format: "Nama akun perlu dicek", kosong: "Tanpa nama akun", noemail: "Tanpa email",
};

export type SaringOfficial = { q: string; u: string; p: string; t: string; s: string; d: number };

export function bacaSaringOfficial(sp: Record<string, string | string[] | undefined>): SaringOfficial {
  const g = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const s = g("s") || "fol";
  const d = g("d") === "1" ? 1 : g("d") === "-1" ? -1 : -1;
  return { q: g("q").slice(0, 100), u: g("u"), p: g("p"), t: g("t"), s, d };
}

export const KOLOM_OFFICIAL = [
  ["h", "Nama akun"], ["p", "Platform"], ["u", "Unit"], ["st", "Status"], ["last", "Posting terakhir"],
  ["n", "Jumlah posting", 1], ["fol", "Pengikut", 1], ["int", "Interaksi per posting", 1], ["c", "PIC"], ["e", "Email"], ["todo", "Tindak lanjut"],
] as const;

export function saringOfficial(A: Akun[], F: SaringOfficial): Akun[] {
  const kunci = F.s as keyof Akun;
  return A.filter(
    (r) =>
      (!F.u || r.u === F.u) && (!F.p || r.p === F.p) && (F.t === "" || r.st === +F.t) &&
      (!F.q || [r.h, r.s, r.u, r.c].join(" ").toLowerCase().includes(F.q.toLowerCase())),
  ).sort((x, y) => {
    const p = x[kunci] as unknown, q = y[kunci] as unknown;
    if (!ada(p) || !ada(q)) return Number(ada(q)) - Number(ada(p));
    return (typeof p === "number" ? p - (q as number) : String(p).localeCompare(String(q))) * F.d;
  });
}

export const CH = ["Platform", "Unit", "Bagian", "Nama akun", "Link", "Status", "Alasan", "Pengikut", "Jumlah posting", "Posting terakhir", "Posting 30 hari", "Interaksi per posting", "PIC", "Perlu konfirmasi", "Tindak lanjut", "Tanggal cek"];
export const barisOfficial = (r: Akun) => [r.p, r.u, r.s, r.h, tautan(r), STATUS[r.st], r.why, r.fol, r.n, r.last, r.p30, r.int, r.c, r.v ? "Ya" : "Tidak", r.todo, r.cek];

export type SaringPersona = { q: string; u: string; p: string; c: string; s: string; d: number; h: number };
export function bacaSaringPersona(sp: Record<string, string | string[] | undefined>, P: string[]): SaringPersona {
  const g = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  return {
    q: g("q").slice(0, 100), u: g("u"), p: P.includes(g("p")) ? g("p") : "", c: g("c"),
    s: g("s") || "u", d: g("d") === "-1" ? -1 : 1, h: Math.max(1, parseInt(g("h")) || 1),
  };
}

const catatan = (r: AkunPersona) => r.q.filter((k) => k !== "kosong" && k !== "noemail").map((k) => QL[k]).join(", ");
export const catatanLengkap = (r: AkunPersona) => [catatan(r), r.k].filter(Boolean).join(" ");
const nilaiUrut = (r: AkunPersona, k: string): string | number => {
  if (k === "q") return catatanLengkap(r);
  if (k === "z") return "";
  const v = (r as unknown as Record<string, string | number | null | undefined>)[k];
  return ada(v) ? (v as string | number) : ["f", "g", "n"].includes(k) ? "" : ((v as string) || "");
};

export function saringPersona(PS: AkunPersona[], F: SaringPersona): AkunPersona[] {
  const q = F.q.trim().toLowerCase().replace(/^@/, "");
  return PS.filter(
    (r) =>
      (!F.u || r.u === F.u) && (!F.p || r.p === F.p) && (!F.c || r.q.includes(F.c as never)) &&
      (!q || [r.h, r.e, r.c, r.s, r.u, r.w, r.k].join(" ").toLowerCase().includes(q)),
  ).sort((x, y) => {
    const p = nilaiUrut(x, F.s), t = nilaiUrut(y, F.s);
    return (Number(!p) - Number(!t)) || String(p).localeCompare(String(t), "id", { numeric: true }) * F.d;
  });
}

export const PCH = ["Nama akun", "Platform", "Unit", "Bagian", "Pengikut", "Mengikuti", "Posting", "Posting terakhir", "Email", "PIC", "Perlu konfirmasi", "Catatan", "Dasar klasifikasi", "Keterangan", "Link"];
export const barisPersona = (r: AkunPersona) => [r.h || "Tanpa nama akun", r.p, r.u, r.s, r.f ?? "", r.g ?? "", r.n ?? "", "", r.e, r.c, r.v ? "Ya" : "Tidak", r.q.map((k) => QL[k]).join("; "), r.w, r.k, tautan(r)];

/** Berkas CSV dengan BOM; sel yang diawali = + - @ diberi apostrof agar tidak dibaca sebagai rumus. */
export function buatCsv(kepala: string[], baris: unknown[][]): string {
  const q = (v: unknown) => {
    let s = String(v ?? "");
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  };
  return "﻿" + [kepala, ...baris].map((r) => r.map(q).join(",")).join("\r\n");
}
