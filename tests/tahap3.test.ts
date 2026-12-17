import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { hapusAkunLunak, pulihkanAkun } from "../lib/akun-hapus";
import type { Db } from "../lib/db/ambil";
import * as skema from "../lib/db/skema";
import { analisisCsv, KOLOM } from "../lib/impor/akun-csv";
import { analisisMetrikCsv, KOLOM_METRIK, terapkanMetrik } from "../lib/impor/metrik-csv";
import { validasiMetrik } from "../lib/metrik";
import { saringRiwayat } from "../lib/saring-riwayat";

let db: Db;
let id: number;
beforeAll(async () => {
  const d = drizzle(new PGlite(), { schema: skema });
  await migrate(d, { migrationsFolder: "./drizzle" });
  db = d as unknown as Db;
  [{ id }] = await db.insert(skema.akun).values({ klaster: "official", unit: "ITJEN", platform: "X", nama: "uji", kunci: "uji", sumber: "manual" }).returning();
});

const isian = { tanggal: "2026-03-10", pengikut: "100", mengikuti: "", posting: "5", postingTerakhir: "2026-03-01", posting30Hari: "2", interaksiPerPosting: "1.5", kondisi: "" };
const csv = (...baris: string[]) => Buffer.from([KOLOM_METRIK.join(","), ...baris].join("\n"));

describe("validasi metrik", () => {
  it("menerima isian lengkap dan mengosongkan yang tidak diisi", () => {
    expect(validasiMetrik(isian, "2026-03-10")).toMatchObject({ nilai: { pengikut: 100, mengikuti: null, interaksiPerPosting: 1.5 } });
  });
  it.each([
    [{ tanggal: "2026-03-11" }, /masa depan/],
    [{ tanggal: "2026-02-30" }, /tahun-bulan-hari/],
    [{ postingTerakhir: "2026-03-11" }, /setelah tanggal cek/],
    [{ pengikut: "-1" }, /Pengikut/],
    [{ posting: "2.5" }, /bulat/],
    [{ kondisi: "Hilang" }, /Kondisi/],
  ])("menolak %o", (ubah, pesan) => {
    const r = validasiMetrik({ ...isian, ...ubah }, "2026-03-10");
    expect("galat" in r && r.galat).toMatch(pesan);
  });
});

describe("impor metrik CSV", () => {
  it("menambah, memperbarui tanggal yang sama, dan tidak menimpa tanggal lain", async () => {
    const impor = async (isi: Buffer) => {
      const a = await analisisMetrikCsv(isi, db);
      if ("galat" in a) throw new Error(a.galat);
      await terapkanMetrik(db, a.rencana, "uji@contoh.test");
      return a;
    };
    const a = await impor(csv("ITJEN,X,@uji,2026-01-01,10,,1,,,,", "ITJEN,X,uji,2026-02-01,20,,2,,,,", "ITJEN,X,tidak_ada,2026-02-01,1,,1,,,,"));
    expect([a.baru.length, a.ditolak.length]).toEqual([2, 1]);
    const b = await impor(csv("ITJEN,X,uji,2026-01-01,11,,1,,,,", "ITJEN,X,uji,2026-02-01,20,,2,,,,"));
    expect([b.baru.length, b.berubah.length, b.sama]).toEqual([0, 1, 1]);
    const m = await db.select().from(skema.metrik);
    expect(m.map((r) => r.pengikut).sort((x, y) => x! - y!)).toEqual([11, 20]);
  });
});

describe("hapus dan pulihkan akun", () => {
  it("menolak impor ke akun terhapus, lalu pulih beserta metriknya", async () => {
    expect(await hapusAkunLunak(db, id)).not.toBeNull();
    expect(await hapusAkunLunak(db, id)).toBeNull();
    const a = await analisisMetrikCsv(csv("ITJEN,X,uji,2026-03-01,1,,1,,,,"), db);
    expect(a).toMatchObject({ ditolak: [{ alasan: expect.stringContaining("terhapus") }] });
    const b = await analisisCsv(Buffer.from(`${KOLOM.join(",")}\nofficial,ITJEN,,X,uji,,,,Tidak,Uji,`), db);
    expect(b).toMatchObject({ ditolak: [{ alasan: expect.stringContaining("terhapus") }] });
    expect(await pulihkanAkun(db, id)).not.toBeNull();
    expect(await db.select().from(skema.metrik)).toHaveLength(2);
  });
});

describe("saringan riwayat", () => {
  it("mencakup seluruh hari 'sampai' menurut waktu Jakarta", () => {
    const f = saringRiwayat({ dari: "2026-03-01", sampai: "2026-03-01" });
    expect(f.dari?.toISOString()).toBe("2026-02-28T17:00:00.000Z");
    expect(f.sebelum?.toISOString()).toBe("2026-03-01T17:00:00.000Z");
  });
  it("mengabaikan tanggal rusak", () => {
    expect(saringRiwayat({ dari: "kemarin", sampai: "2026-13-01" })).toMatchObject({ dari: null, sebelum: null });
  });
});
