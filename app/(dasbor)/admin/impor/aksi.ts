"use server";
import { revalidatePath } from "next/cache";
import { catat } from "@/lib/auth/audit";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { impor } from "@/lib/db/skema";
import { analisisCsv, MAKS_BYTE, terapkanRencana, type Analisis, type Ringkas } from "@/lib/impor/akun-csv";
import { analisisMetrikCsv, terapkanMetrik } from "@/lib/impor/metrik-csv";

export type Pratinjau =
  | { galat: string }
  | { berkas: string; jumlah: number; baru: Ringkas[]; berubah: Ringkas[]; sama: number; ditolak: Ringkas[] };
export type HasilTerapkan = { galat?: string; ok?: string };

async function baca(data: FormData) {
  const f = data.get("berkas");
  if (!(f instanceof File) || f.size === 0) return { galat: "Pilih berkas CSV dulu." } as const;
  if (f.size > MAKS_BYTE) return { galat: "Berkas lebih dari 5 MB." } as const;
  return { nama: f.name.slice(0, 120), isi: Buffer.from(await f.arrayBuffer()) } as const;
}

export async function pratinjau(data: FormData): Promise<Pratinjau> {
  await wajibPeran("admin", "editor");
  const b = await baca(data);
  if (b.galat !== undefined) return { galat: b.galat };
  const a: Analisis = await analisisCsv(b.isi, await ambilDb());
  if ("galat" in a) return a;
  const { rencana: _r, ...ringkas } = a;
  void _r;
  return { berkas: b.nama, ...ringkas };
}

export async function terapkan(data: FormData): Promise<HasilTerapkan> {
  const u = await wajibPeran("admin", "editor");
  const b = await baca(data);
  if (b.galat !== undefined) return { galat: b.galat };
  const db = await ambilDb();
  // Analisis diulang di server; yang diterapkan selalu hasil pemeriksaan terbaru, bukan kiriman browser.
  const a = await analisisCsv(b.isi, db);
  if ("galat" in a) return a;
  const n = a.rencana.baru.length + a.rencana.berubah.length;
  if (!n) return { galat: "Tidak ada baris baru atau berubah untuk diterapkan." };
  try {
    await terapkanRencana(db, a.rencana);
  } catch (e) {
    return { galat: `Gagal, tidak ada yang berubah: ${(e as Error).message}` };
  }
  const hasil = `${a.baru.length} baru, ${a.berubah.length} berubah, ${a.sama} sama, ${a.ditolak.length} ditolak`;
  await db.insert(impor).values({ pengguna: u.email, berkas: b.nama, jumlahBaris: a.jumlah, hasil });
  await catat(u.email, "impor-akun", b.nama, { baru: a.baru.length, berubah: a.berubah.length, ditolak: a.ditolak.length });
  revalidatePath("/", "layout");
  return { ok: `Selesai: ${hasil}.` };
}

export async function pratinjauMetrik(data: FormData): Promise<Pratinjau> {
  await wajibPeran("admin", "editor");
  const b = await baca(data);
  if (b.galat !== undefined) return { galat: b.galat };
  const a = await analisisMetrikCsv(b.isi, await ambilDb());
  if ("galat" in a) return a;
  const { rencana: _r, ...ringkas } = a;
  void _r;
  return { berkas: b.nama, ...ringkas };
}

export async function terapkanImporMetrik(data: FormData): Promise<HasilTerapkan> {
  const u = await wajibPeran("admin", "editor");
  const b = await baca(data);
  if (b.galat !== undefined) return { galat: b.galat };
  const db = await ambilDb();
  const a = await analisisMetrikCsv(b.isi, db);
  if ("galat" in a) return a;
  if (!a.rencana.length) return { galat: "Tidak ada baris baru atau berubah untuk diterapkan." };
  try {
    await terapkanMetrik(db, a.rencana, u.email);
  } catch (e) {
    return { galat: `Gagal, tidak ada yang berubah: ${(e as Error).message}` };
  }
  const hasil = `metrik: ${a.baru.length} baru, ${a.berubah.length} berubah, ${a.sama} sama, ${a.ditolak.length} ditolak`;
  await db.insert(impor).values({ pengguna: u.email, berkas: b.nama, jumlahBaris: a.jumlah, hasil });
  await catat(u.email, "impor-metrik", b.nama, { baru: a.baru.length, berubah: a.berubah.length, ditolak: a.ditolak.length });
  revalidatePath("/", "layout");
  return { ok: `Selesai: ${hasil}.` };
}
