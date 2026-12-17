import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as skema from "../lib/db/skema";
import { muatData } from "../lib/hitung/muat";
import { bacaDataAwal } from "../lib/impor/baca";
import { tulisDataAwal } from "../lib/impor/tulis";

/** Membandingkan data dari database dengan objek D di dashboard-akun.html (versi lokal). */
const folder = process.env.DATA_AWAL;
describe.skipIf(!folder)("paritas data dengan dashboard lokal", () => {
  it("setiap bagian objek D sama persis", async () => {
    const html = readFileSync(join(folder!, "..", "dashboard-akun.html"), "utf8");
    const i = html.indexOf("const D=") + 8;
    const D = JSON.parse(html.slice(i, html.indexOf("\n", i)).replace(/;$/, ""));

    const db = drizzle(new PGlite(), { schema: skema });
    await migrate(db, { migrationsFolder: "./drizzle" });
    await tulisDataAwal(db as never, bacaDataAwal(folder!));
    const B = await muatData(db as never);

    for (const k of ["units", "plat", "non", "bagian", "tertib", "nama", "waktu"] as const) {
      expect(B[k], k).toEqual(D[k]);
    }
    expect(B.akun.length).toBe(D.akun.length);
    B.akun.forEach((a, n) => expect(a, `akun ${n} ${D.akun[n].h}`).toEqual(D.akun[n]));
    expect(B.persona.length).toBe(D.persona.length);
    B.persona.forEach((a, n) => expect(a, `persona ${n} ${D.persona[n].h}`).toEqual(D.persona[n]));
    expect(new Date(B.sheets).getTime()).toBe(new Date(D.sheets).getTime());
    expect(B.akun.length).toBe(146);
    expect(B.persona.length).toBe(1736);
  });
});
