import { count } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as skema from "../db/skema";
import type { DataAwal } from "./baca";

type Db = PgDatabase<PgQueryResultHKT, typeof skema>;

export type Hasil = {
  akun: number;
  official: number;
  persona: number;
  metrik: number;
  metrikTanpaAkun: number;
  penertiban: number;
  namaInstansi: number;
  waktuUnggah: number;
};

const potong = <T,>(a: T[], n = 500): T[][] =>
  Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, (i + 1) * n));

/** Memasukkan data awal dalam satu transaksi; database harus kosong. */
export async function tulisDataAwal(db: Db, d: DataAwal): Promise<Hasil> {
  return db.transaction(async (tx) => {
    const [{ n }] = await tx.select({ n: count() }).from(skema.akun);
    if (n > 0) throw new Error(`Tabel akun sudah berisi ${n} baris; impor awal hanya untuk database kosong.`);

    const masuk: { id: number; unit: string; platform: string; kunci: string }[] = [];
    for (const b of potong(d.akun)) {
      masuk.push(
        ...(await tx.insert(skema.akun).values(b).returning({
          id: skema.akun.id,
          unit: skema.akun.unit,
          platform: skema.akun.platform,
          kunci: skema.akun.kunci,
        })),
      );
    }

    const peta = new Map<string, number[]>();
    for (const a of masuk) {
      for (const k of [`${a.unit}|${a.platform}|${a.kunci}`, `*|${a.platform}|${a.kunci}`]) {
        peta.set(k, [...(peta.get(k) ?? []), a.id]);
      }
    }

    const baris: (typeof skema.metrik.$inferInsert)[] = [];
    const lihat = new Set<string>();
    let tanpaAkun = 0;
    for (const m of d.metrik) {
      const ids = peta.get(`${m.unit ?? "*"}|${m.platform}|${m.kunci}`);
      if (!ids) {
        tanpaAkun++;
        continue;
      }
      for (const akunId of ids) {
        if (lihat.has(`${akunId}|${m.tanggal}`)) continue;
        lihat.add(`${akunId}|${m.tanggal}`);
        baris.push({
          akunId,
          tanggal: m.tanggal,
          pengikut: m.pengikut,
          mengikuti: m.mengikuti,
          posting: m.posting,
          postingTerakhir: m.postingTerakhir,
          posting30Hari: m.posting30Hari,
          interaksiPerPosting: m.interaksiPerPosting,
          kondisi: m.kondisi,
          sumber: "impor",
        });
      }
    }
    for (const b of potong(baris)) await tx.insert(skema.metrik).values(b);

    if (d.penertiban.length) await tx.insert(skema.penertiban).values(d.penertiban.map((p) => ({ ...p })));
    if (d.namaInstansi.length) await tx.insert(skema.namaInstansi).values(d.namaInstansi);
    const waktu = Object.entries(d.waktuUnggah).map(([platform, matriks]) => ({ platform, matriks }));
    if (waktu.length) await tx.insert(skema.waktuUnggah).values(waktu);

    await tx.insert(skema.sinkron).values({
      waktu: d.diambil ? new Date(d.diambil) : new Date(),
      status: "impor-awal",
      baru: d.akun.length,
      salinan: d.salinan,
    });

    return {
      akun: d.akun.length,
      official: d.akun.filter((a) => a.klaster === "official").length,
      persona: d.akun.filter((a) => a.klaster === "persona").length,
      metrik: baris.length,
      metrikTanpaAkun: tanpaAkun,
      penertiban: d.penertiban.length,
      namaInstansi: d.namaInstansi.length,
      waktuUnggah: waktu.length,
    };
  });
}
