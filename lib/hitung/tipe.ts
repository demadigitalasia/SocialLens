import type { Catatan } from "./konstanta";

/** Bentuk data yang sama dengan objek D di dashboard lokal. */
export type AkunOfficial = {
  p: string; u: string; s: string; h: string; c: string; e: 0 | 1; v: 0 | 1; w: string; l: string;
  luar: 0 | 1; balai: 0 | 1; cek: string; fol: number | null; n: number | null; last: string;
  p30: number | null; int: number | null; k: string;
};
export type AkunPersona = {
  u: string; s: string; p: string; h: string; e: string; c: string; v: 0 | 1; w: string; k: string; l: string;
  q: Catatan[]; f?: number | null; g?: number | null; n?: number | null; t?: string;
};
export type RekapUnit = { u: string; p: number[]; dom: number; sama: number; dua: number; kosong: number };
export type RekapBagian = RekapUnit & { s: string };
export type DataDasbor = {
  sheets: string;
  units: string[];
  plat: string[];
  akun: AkunOfficial[];
  persona: AkunPersona[];
  non: RekapUnit[];
  bagian: RekapBagian[];
  tertib: { u: string; st: string; n: number; c: string }[];
  nama: { u: string; s: string; p: string; h: string; n: number; w: string }[];
  waktu: Record<string, number[][]>;
};
