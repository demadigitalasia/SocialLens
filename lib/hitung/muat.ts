import { and, asc, desc, isNull } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as s from "../db/skema";
import { PLATFORM, UNIT } from "./konstanta";
import { rekap, tandai } from "./persona";
import type { AkunOfficial, AkunPersona, DataDasbor } from "./tipe";

type Db = PgDatabase<PgQueryResultHKT, typeof s>;

/** Memuat seluruh data dasbor dari database, dengan bentuk yang sama seperti objek D di versi lokal. */
export async function muatData(db: Db): Promise<DataDasbor & { idOfficial: number[] }> {
  const akun = await db.select().from(s.akun).where(isNull(s.akun.dihapusPada)).orderBy(asc(s.akun.id));
  // metrik terbaru per akun
  const metrik = await db.select().from(s.metrik).orderBy(desc(s.metrik.tanggal), desc(s.metrik.id));
  const terbaru = new Map<number, (typeof metrik)[number]>();
  for (const m of metrik) if (!terbaru.has(m.akunId)) terbaru.set(m.akunId, m);

  const barisOfficial = akun.filter((a) => a.klaster === "official");
  const official: AkunOfficial[] = barisOfficial.map((a) => {
      const m = terbaru.get(a.id);
      return {
        p: a.platform, u: a.unit, s: a.bagian, h: a.nama, c: a.pic, e: a.email ? 1 : 0,
        v: a.perluKonfirmasi ? 1 : 0, w: a.dasarKlasifikasi, l: a.tautan,
        luar: a.diLuarSheets ? 1 : 0,
        // akun kecil balai BPSDM dipisah karena mengangkat angka keaktifan
        balai: a.unit === "BPSDM" && a.platform === "Instagram" && a.bagian.startsWith("BBPKA") ? 1 : 0,
        cek: m?.tanggal ?? "", fol: m?.pengikut ?? null, n: m?.posting ?? null, last: m?.postingTerakhir ?? "",
        p30: m?.posting30Hari ?? null, int: m?.interaksiPerPosting ?? null, k: m?.kondisi ?? "",
      };
    });

  const barisPersona = akun.filter((a) => a.klaster === "persona");
  const tanda = tandai(
    barisPersona.map((a) => ({ unit: a.unit, platform: a.platform, nama: a.nama, email: a.email, perluKonfirmasi: a.perluKonfirmasi })),
  );
  const persona: AkunPersona[] = barisPersona.map((a, i) => {
    const r: AkunPersona = {
      u: a.unit, s: a.bagian, p: a.platform, h: a.nama.trim(), e: a.email.trim().toLowerCase(), c: a.pic,
      v: a.perluKonfirmasi ? 1 : 0, w: a.dasarKlasifikasi, k: a.keterangan, l: a.tautan, q: tanda[i],
    };
    const m = terbaru.get(a.id);
    if (m && a.platform === "Instagram" && a.nama.trim() && m.kondisi === "") {
      r.f = m.pengikut; r.g = m.mengikuti; r.n = m.posting; r.t = m.tanggal;
    }
    return r;
  });

  const { non, bagian } = rekap(persona);
  const pen = await db.select().from(s.penertiban);
  const tertib = [...pen]
    .sort((a, b) => UNIT.indexOf(a.unit as (typeof UNIT)[number]) - UNIT.indexOf(b.unit as (typeof UNIT)[number]))
    .map((t) => ({ u: t.unit, st: t.status, n: t.akunDitutup, c: t.catatan }));
  const nama = (await db.select().from(s.namaInstansi).orderBy(asc(s.namaInstansi.id))).map((r) => ({
    u: r.unit, s: r.bagian, p: r.platform, h: r.akun, n: r.jumlah, w: r.alasan,
  }));
  const waktu = Object.fromEntries((await db.select().from(s.waktuUnggah)).map((r) => [r.platform, r.matriks]));
  const [sk] = await db.select().from(s.sinkron).where(and()).orderBy(desc(s.sinkron.waktu)).limit(1);

  return {
    idOfficial: barisOfficial.map((a) => a.id),
    sheets: sk ? sk.waktu.toISOString() : "",
    units: [...UNIT], plat: [...PLATFORM], akun: official, persona, non, bagian, tertib, nama, waktu,
  };
}
