import {
  BarChart3, BookOpen, Bot, Building2, CircleHelp, Contact, Gavel, Grid2x2, History, Landmark, LayoutDashboard,
  List, MessageSquareText, PlusCircle, RefreshCw, ShieldAlert, Upload, UserCog, UserRound,
} from "lucide-react";

/** Satu ikon untuk satu menu, supaya tidak ada dua menu yang tampak sama. */
export const IKON = {
  rumah: LayoutDashboard, daftar: List, orang: UserRound, grafik: BarChart3, tanya: CircleHelp, kisi: Grid2x2,
  kontak: Contact, gedung: Building2, awas: ShieldAlert, instansi: Landmark, tertib: Gavel, pesan: MessageSquareText,
  buku: BookOpen, tambah: PlusCircle, unggah: Upload, robot: Bot, pengguna: UserCog, riwayat: History, segar: RefreshCw,
};
export type IkonKunci = keyof typeof IKON;

export type Menu = {
  grup: string;
  href: string;
  judul: string;
  ikon: IkonKunci;
  /** Angka yang perlu ditindak; ditampilkan sebagai badge. */
  n?: number;
  awalan?: boolean;
  sub?: { p: string; n: number; i: number }[];
};

export const cocok = (m: Pick<Menu, "href" | "awalan">, path: string) =>
  m.awalan ? path === m.href || path.startsWith(m.href + "/") : path === m.href;
