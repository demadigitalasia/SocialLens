"use server";
import { revalidatePath } from "next/cache";
import { GagalAI, ringkas } from "@/lib/ai/deepseek";
import { aiAktif, bacaPengaturan, konfigurasi, pakaiJatah } from "@/lib/ai/pengaturan";
import { statistikSinkron } from "@/lib/sinkron/statistik";
import { catat } from "@/lib/auth/audit";
import { wajibPeran } from "@/lib/auth/sesi";
import { ambilDb } from "@/lib/db/ambil";
import { sinkron, sumberData } from "@/lib/db/skema";
import { UNIT } from "@/lib/hitung/konstanta";
import { catatCek, periksaSumber } from "@/lib/sinkron/jalankan";
import { ambilTab, idSpreadsheet } from "@/lib/sinkron/sumber";
import { jumlahPerubahan, sidik, terapkanSinkron } from "@/lib/sinkron/terapkan";
import { Gagal, urai } from "@/lib/sinkron/urai";
import { ISI } from "@/lib/sinkron/urai";

export type BarisUbah = { kunci: string; akun: string; kolom: string; dari?: string; ke?: string };
export type Pratinjau =
  | { galat: string }
  | {
      sidik: string;
      ingat: string[];
      tanpaPembanding: boolean;
      tambah: { akun: string; ket: string }[];
      ubah: BarisUbah[];
      bentrok: BarisUbah[];
      hapus: string[];
      n: number;
    };
export type HasilSumber = { galat?: string; ok?: string; ingat?: string[]; tabs?: { unit: string; baris: number }[] };

const pesan = (e: unknown) => {
  if (e instanceof Gagal) return e.message;
  console.error(e);
  return "Refresh gagal. Data lama tetap dipakai. Rinciannya ada di log server.";
};
const nama = (b: { nama: string; email: string; unit: string; platform: string }, admin: boolean) =>
  `${b.nama || (admin ? b.email : "(tanpa nama)")} · ${b.unit} · ${b.platform}`;

export async function cek(): Promise<Pratinjau> {
  const u = await wajibPeran("admin", "editor");
  const admin = u.peran === "admin";
  try {
    const db = await ambilDb();
    const { sumber, baris, ingat, rencana: r } = await periksaSumber(db);
    await catatCek(db, sumber.id, { baru: r.tambah.length, berubah: r.ubah.length, hilang: r.hapus.length });
    if (!jumlahPerubahan(r)) await db.insert(sinkron).values({ pengguna: u.email, status: "sama", salinan: [...baris.values()] });
    revalidatePath("/", "layout");
    // Email dan PIC hanya dikirim ke Admin, yang juga satu-satunya yang bisa menerapkan.
    const ubah = (bagian: "beda" | "bentrok") =>
      r.ubah.flatMap((x) =>
        ISI.filter((f) => x[bagian][f]).map((f) => ({
          kunci: `${x.id}:${f}`, akun: nama(x.baris, admin), kolom: f, ...(admin ? { dari: x[bagian][f]![0], ke: x[bagian][f]![1] } : {}),
        })),
      );
    return {
      sidik: sidik(r),
      ingat,
      tanpaPembanding: r.tanpaPembanding,
      tambah: r.tambah.map((t) => ({
        akun: nama(t.baris, admin),
        ket: `${t.klaster === "official" ? "Official" : "Persona"}${t.perluKonfirmasi ? ", perlu konfirmasi" : ""}${t.aksi === "gabung" ? " (sudah ada, diperbarui)" : t.aksi === "hidupkan" ? " (dipulihkan)" : ""}`,
      })),
      ubah: ubah("beda"),
      bentrok: ubah("bentrok"),
      hapus: r.hapus.map((h) => nama(h.baris, admin)),
      n: jumlahPerubahan(r),
    };
  } catch (e) {
    return { galat: pesan(e) };
  }
}

export async function terapkan(tanda: string, pakaiSheets: string[]): Promise<{ galat?: string; ok?: string }> {
  const u = await wajibPeran("admin");
  try {
    const db = await ambilDb();
    // Dihitung ulang di server; browser hanya mengirim sidik hasil yang sudah ditinjau.
    const { sumber, baris, rencana } = await periksaSumber(db);
    if (sidik(rencana) !== tanda) return { galat: "Sheets atau data sudah berubah sejak diperiksa. Periksa lagi." };
    await terapkanSinkron(db, rencana, baris, u.email, new Set(pakaiSheets));
    const h = { baru: rencana.tambah.length, berubah: rencana.ubah.length, hilang: rencana.hapus.length };
    await catatCek(db, sumber.id, { baru: 0, berubah: 0, hilang: 0 });
    await catat(u.email, "sinkron-terapkan", "Google Sheets", { ...h, pakaiSheets: pakaiSheets.length });
    revalidatePath("/", "layout");
    return { ok: `Diterapkan: ${h.baru} baru, ${h.berubah} berubah, ${h.hilang} hilang.` };
  } catch (e) {
    return { galat: pesan(e) };
  }
}

/** Periksa tautan baru; bila tombolnya "simpan", jadikan sumber. */
export async function aturSumber(_: HasilSumber, data: FormData): Promise<HasilSumber> {
  const u = await wajibPeran("admin");
  const tautan = String(data.get("tautan") ?? "").trim();
  const jadwal = String(data.get("jadwal") ?? "mati");
  if (!["mati", "harian", "dua-kali"].includes(jadwal)) return { galat: "Jadwal tidak dikenal." };
  const id = idSpreadsheet(tautan);
  if (!id) return { galat: "Tautan harus berbentuk https://docs.google.com/spreadsheets/d/… (berkas Google Sheets)." };
  try {
    const { baris, ingat } = urai(await ambilTab(id));
    const tabs = UNIT.map((unit) => ({ unit, baris: [...baris.values()].filter((b) => b.unit === unit).length }));
    if (data.get("kerja") !== "simpan") return { ok: "Tautan bisa dibaca dan susunannya cocok.", tabs, ingat };
    const db = await ambilDb();
    await db.transaction(async (tx) => {
      await tx.update(sumberData).set({ aktif: false });
      await tx.insert(sumberData).values({ tautan, idSpreadsheet: id, jadwal, aktif: true });
    });
    await catat(u.email, "sumber-simpan", "Google Sheets", { jadwal });
    revalidatePath("/", "layout");
    return { ok: "Disimpan sebagai sumber.", tabs, ingat };
  } catch (e) {
    return { galat: pesan(e) };
  }
}

/** Hanya angka yang dikirim ke DeepSeek; dihitung ulang di server, bukan dari kiriman browser. */
export async function ringkasPerubahan(): Promise<{ galat?: string; ringkasan?: string }> {
  const u = await wajibPeran("admin", "editor");
  try {
    const db = await ambilDb();
    const s = await bacaPengaturan(db);
    if (!aiAktif(s)) return { galat: "Fitur AI belum aktif." };
    const k = await konfigurasi(db, u.email, s);
    const { rencana, ingat } = await periksaSumber(db);
    await pakaiJatah(db, u.email, s.batas);
    return { ringkasan: await ringkas(k, statistikSinkron(rencana, ingat.length)) };
  } catch (e) {
    return { galat: e instanceof GagalAI ? e.message : pesan(e) };
  }
}
