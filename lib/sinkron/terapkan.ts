import { createHash } from "node:crypto";
import { desc, eq, isNotNull } from "drizzle-orm";
import type { Db } from "../db/ambil";
import { akun, namaInstansi, penertiban, sinkron } from "../db/skema";
import { golongkan, ISI, kunciBaris, type BarisSheet } from "./urai";
import { kunciAkun } from "../impor/baca";

type Akun = typeof akun.$inferSelect;
type Kolom = (typeof ISI)[number];
type Beda = Partial<Record<Kolom, [string, string]>>;

export type Rencana = {
  tambah: { baris: BarisSheet; aksi: "baru" | "gabung" | "hidupkan"; id?: number; klaster: "official" | "persona"; perluKonfirmasi: boolean; dasarKlasifikasi: string }[];
  /** beda = diterapkan; bentrok = [nilai manual, nilai Sheets], Admin yang memilih */
  ubah: { id: number; baris: BarisSheet; beda: Beda; bentrok: Beda }[];
  hapus: { id: number; baris: BarisSheet }[];
  /** belum pernah ada salinan Sheets, jadi akun yang sudah ada tidak disentuh */
  tanpaPembanding: boolean;
};

const sama = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * Membandingkan Sheets sekarang dengan salinan terakhir; hanya selisih itu yang menyentuh database.
 * Akun buatan form tidak pernah diubah atau dihapus.
 */
export function rencanakan(baru: Map<string, BarisSheet>, salinan: BarisSheet[] | null, semua: Akun[]): Rencana {
  const lama = new Map((salinan ?? []).map((r) => [kunciBaris(r), r]));
  const ada = new Map(semua.map((a) => [`${a.unit}|${a.platform}|${a.kunci}`, a]));
  const r: Rencana = { tambah: [], ubah: [], hapus: [], tanpaPembanding: !salinan };

  for (const [k, b] of baru) {
    const dulu = lama.get(k);
    const a = ada.get(k);
    if (!dulu) {
      if (!a) r.tambah.push({ baris: b, aksi: "baru", ...golongkan(b.nama) });
      else if (salinan && a.sumber !== "manual")
        r.tambah.push({ baris: b, aksi: a.dihapusPada ? "hidupkan" : "gabung", id: a.id, klaster: a.klaster, perluKonfirmasi: a.perluKonfirmasi, dasarKlasifikasi: a.dasarKlasifikasi });
      continue;
    }
    if (!a || a.sumber === "manual" || a.dihapusPada) continue;
    const beda: Beda = {};
    const bentrok: Beda = {};
    for (const f of ISI) {
      if (sama(dulu[f], b[f]) || sama(a[f], b[f])) continue;
      if (a.diubahManualPada && !sama(a[f], dulu[f])) bentrok[f] = [a[f], b[f]];
      else beda[f] = [a[f], b[f]];
    }
    if (Object.keys(beda).length || Object.keys(bentrok).length) r.ubah.push({ id: a.id, baris: b, beda, bentrok });
  }
  for (const [k, d] of lama) {
    const a = ada.get(k);
    if (!baru.has(k) && a && a.sumber === "google_sheets" && !a.dihapusPada) r.hapus.push({ id: a.id, baris: d });
  }
  return r;
}

export const jumlahPerubahan = (r: Rencana) => r.tambah.length + r.ubah.length + r.hapus.length;
/** Sidik rencana: Terapkan ditolak bila Sheets atau database sudah berubah sejak diperiksa. */
export const sidik = (r: Rencana) => createHash("sha256").update(JSON.stringify(r)).digest("hex");

export async function salinanTerakhir(db: Db): Promise<BarisSheet[] | null> {
  const [s] = await db.select({ s: sinkron.salinan }).from(sinkron).where(isNotNull(sinkron.salinan)).orderBy(desc(sinkron.id)).limit(1);
  return (s?.s as BarisSheet[] | undefined) ?? null;
}

export async function hitungRencana(db: Db, baru: Map<string, BarisSheet>) {
  return rencanakan(baru, await salinanTerakhir(db), await db.select().from(akun).orderBy(akun.id));
}

/** Akun yang cocok dengan satu baris daftar bernama instansi. */
function cocokInstansi(n: typeof namaInstansi.$inferSelect, persona: Akun[]) {
  const nama = persona.filter((a) => a.unit === n.unit && a.bagian === n.bagian && a.platform === n.platform).map((a) => a.nama.toLowerCase());
  const pola = /^Pola nama\.?(.+)$/.exec(n.akun);
  return pola ? nama.filter((h) => h.endsWith(pola[1].toLowerCase())).length : nama.includes(n.akun.toLowerCase()) ? 1 : 0;
}

/** Semua perubahan dan salinan Sheets masuk dalam satu transaksi. */
export async function terapkanSinkron(db: Db, r: Rencana, baru: Map<string, BarisSheet>, oleh: string, pakaiSheets: Set<string>) {
  await db.transaction(async (tx) => {
    const persona = async () => (await tx.select().from(akun)).filter((a) => a.klaster === "persona" && !a.dihapusPada);
    const sebelum = await persona();

    for (const u of r.ubah) {
      const isi: Partial<Record<Kolom, string>> = {};
      for (const [f, [, ke]] of Object.entries(u.beda) as [Kolom, [string, string]][]) isi[f] = ke;
      for (const [f, [, ke]] of Object.entries(u.bentrok) as [Kolom, [string, string]][]) if (pakaiSheets.has(`${u.id}:${f}`)) isi[f] = ke;
      if (Object.keys(isi).length) await tx.update(akun).set(isi).where(eq(akun.id, u.id));
    }
    for (const t of r.tambah) {
      const b = t.baris;
      if (t.aksi === "baru") {
        await tx.insert(akun).values({
          ...b, kunci: kunciAkun(b.nama, b.email), klaster: t.klaster, perluKonfirmasi: t.perluKonfirmasi,
          dasarKlasifikasi: t.dasarKlasifikasi, sumber: "google_sheets",
        });
      } else {
        const terisi = Object.fromEntries(ISI.filter((f) => b[f]).map((f) => [f, b[f]]));
        await tx.update(akun).set({ ...terisi, sumber: "google_sheets", diLuarSheets: false, dihapusPada: null }).where(eq(akun.id, t.id!));
      }
    }
    for (const h of r.hapus) await tx.update(akun).set({ dihapusPada: new Date() }).where(eq(akun.id, h.id));

    // Hanya baris instansi yang jumlahnya terpengaruh sinkron ini yang disesuaikan.
    const sesudah = await persona();
    for (const n of await tx.select().from(namaInstansi)) {
      const [a, b] = [cocokInstansi(n, sebelum), cocokInstansi(n, sesudah)];
      if (a === b) continue;
      if (b) await tx.update(namaInstansi).set({ jumlah: b }).where(eq(namaInstansi.id, n.id));
      else if (a) await tx.delete(namaInstansi).where(eq(namaInstansi.id, n.id));
    }
    for (const p of await tx.select().from(penertiban)) {
      if (p.status === "Tidak ada akun" && sesudah.some((a) => a.unit === p.unit))
        await tx.update(penertiban).set({ status: "Belum ditinjau" }).where(eq(penertiban.unit, p.unit));
    }

    await tx.insert(sinkron).values({
      pengguna: oleh, status: "diterapkan", baru: r.tambah.length, berubah: r.ubah.length, hilang: r.hapus.length, salinan: [...baru.values()],
    });
  });
}
