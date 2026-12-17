import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../lib/db/ambil";
import * as skema from "../lib/db/skema";
import { analisisCsv, KOLOM, terapkanRencana } from "../lib/impor/akun-csv";

let db: Db;
beforeAll(async () => {
  const d = drizzle(new PGlite(), { schema: skema });
  await migrate(d, { migrationsFolder: "./drizzle" });
  db = d as unknown as Db;
});

const kepala = KOLOM.join(",");
const csv = (...baris: string[]) => Buffer.from([kepala, ...baris].join("\n"));

describe("impor akun CSV", () => {
  it("menolak kolom yang kurang", async () => {
    const a = await analisisCsv(Buffer.from("Unit,Platform\nSETJEN,X"), db);
    expect(a).toMatchObject({ galat: expect.stringContaining("Kolom tidak ditemukan") });
  });

  it("memilah baru, ganda, dan ditolak, lalu menerapkan dan mengenali yang sama", async () => {
    const isi = csv(
      "persona,SETJEN,Biro A,Instagram,@uji_satu,https://instagram.com/uji_satu,,Budi,Tidak,Uji,",
      "persona,SETJEN,Biro A,Instagram,uji_satu,,,,Tidak,Uji,",
      "persona,UNIT_SALAH,,Instagram,uji_dua,,,,Tidak,Uji,",
      "persona,ITJEN,,TikTok,uji_tiga,https://instagram.com/x,,,Tidak,Uji,",
      "official,ITJEN,,X,uji_empat,,,,Ya,Uji,",
    );
    const a = await analisisCsv(isi, db);
    if ("galat" in a) throw new Error(a.galat);
    expect(a.baru.map((r) => r.nama)).toEqual(["uji_satu", "uji_empat"]);
    expect(a.ditolak.map((r) => r.baris)).toEqual([3, 4, 5]);
    expect(a.ditolak[0].alasan).toMatch(/baris 2/);
    await terapkanRencana(db, a.rencana);

    const lagi = await analisisCsv(isi, db);
    if ("galat" in lagi) throw new Error(lagi.galat);
    expect(lagi.baru).toHaveLength(0);
    expect(lagi.sama).toBe(2);
  });

  it("mendeteksi kolom yang berubah", async () => {
    const a = await analisisCsv(csv("persona,SETJEN,Biro B,Instagram,uji_satu,https://instagram.com/uji_satu,,Budi,Tidak,Uji,"), db);
    if ("galat" in a) throw new Error(a.galat);
    expect(a.berubah).toHaveLength(1);
    expect(a.berubah[0].kolomBerubah).toEqual(["bagian"]);
  });
});
