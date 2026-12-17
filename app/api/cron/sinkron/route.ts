import { createHash, timingSafeEqual } from "node:crypto";
import { ambilDb } from "@/lib/db/ambil";
import { catatCek, periksaSumber, sudahWaktunya, sumberAktif } from "@/lib/sinkron/jalankan";
import { Gagal } from "@/lib/sinkron/urai";

export const dynamic = "force-dynamic";

const hash = (s: string) => createHash("sha256").update(s).digest();

/** Dipanggil tugas terjadwal tiap jam. Hanya mencatat ada tidaknya perubahan; tidak menerapkan apa pun. */
export async function POST(req: Request) {
  const rahasia = process.env.CRON_SECRET;
  if (!rahasia) return new Response("CRON_SECRET belum diisi.", { status: 503 });
  if (!timingSafeEqual(hash(req.headers.get("authorization") ?? ""), hash(`Bearer ${rahasia}`))) return new Response("Ditolak.", { status: 401 });

  const db = await ambilDb();
  const s = await sumberAktif(db);
  if (!s || !sudahWaktunya(s.jadwal, s.pemeriksaanTerakhir)) return Response.json({ dijalankan: false });
  try {
    const { rencana: r } = await periksaSumber(db);
    const hasil = { baru: r.tambah.length, berubah: r.ubah.length, hilang: r.hapus.length };
    await catatCek(db, s.id, hasil);
    return Response.json({ dijalankan: true, ...hasil });
  } catch (e) {
    const galat = e instanceof Gagal ? e.message : "Pemeriksaan gagal.";
    if (!(e instanceof Gagal)) console.error(e);
    await catatCek(db, s.id, { baru: 0, berubah: 0, hilang: 0, galat });
    return Response.json({ dijalankan: true, galat }, { status: 502 });
  }
}
