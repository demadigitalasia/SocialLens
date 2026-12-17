import { PGlite } from "@electric-sql/pglite";
import { and, count, eq, isNull, sum } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { describe, expect, it } from "vitest";
import * as skema from "../lib/db/skema";
import { bacaDataAwal, kunciAkun } from "../lib/impor/baca";
import { tulisDataAwal } from "../lib/impor/tulis";

describe("kunciAkun", () => {
  it("membuang @, apostrof depan, dan huruf besar", () => {
    expect(kunciAkun("@Nama.Akun", "")).toBe("nama.akun");
    expect(kunciAkun("'=SUM(A1)", "")).toBe("=sum(a1)");
  });
  it("memakai email bila nama akun kosong", () => {
    expect(kunciAkun("  ", "A@B.go.id")).toBe("email:a@b.go.id");
  });
});

// Uji penuh memakai data asli, hanya jalan bila DATA_AWAL diisi (folder data/ lokal).
const folder = process.env.DATA_AWAL;
describe.skipIf(!folder)("impor awal dari CSV asli", () => {
  it("jumlah dan angka kunci sama dengan dashboard lokal", async () => {
    const klien = new PGlite();
    const db = drizzle(klien, { schema: skema });
    await migrate(db, { migrationsFolder: "./drizzle" });

    const data = bacaDataAwal(folder!);
    const hasil = await tulisDataAwal(db as never, data);

    expect(hasil.official).toBe(146);
    expect(hasil.persona).toBe(1736);
    expect(hasil.akun).toBe(1882);
    expect(hasil.penertiban).toBe(12);
    expect(hasil.namaInstansi).toBe(13);
    expect(hasil.waktuUnggah).toBe(3);

    const [{ n: perlu }] = await db
      .select({ n: count() })
      .from(skema.akun)
      .where(and(eq(skema.akun.klaster, "official"), eq(skema.akun.perluKonfirmasi, true), isNull(skema.akun.dihapusPada)));
    expect(perlu).toBe(66);

    const [{ total }] = await db
      .select({ total: sum(skema.metrik.pengikut) })
      .from(skema.metrik)
      .innerJoin(skema.akun, eq(skema.akun.id, skema.metrik.akunId))
      .where(eq(skema.akun.klaster, "official"));
    expect(Number(total)).toBe(1137340);

    // database harus menolak impor kedua
    await expect(tulisDataAwal(db as never, data)).rejects.toThrow(/sudah berisi/);
    console.log(hasil, data.peringatan);
  });
});
