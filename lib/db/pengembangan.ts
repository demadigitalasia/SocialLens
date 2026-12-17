import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { bacaDataAwal } from "../impor/baca";
import { tulisDataAwal } from "../impor/tulis";
import * as skema from "./skema";

/** Hanya untuk pengembangan lokal: database di memori yang diisi dari folder data (DATA_AWAL). */
const g = globalThis as unknown as { __dbPeng?: Promise<ReturnType<typeof drizzle<typeof skema>>> };

export function dbPengembangan(folder: string) {
  g.__dbPeng ??= (async () => {
    const db = drizzle(new PGlite(), { schema: skema });
    await migrate(db, { migrationsFolder: "./drizzle" });
    await tulisDataAwal(db as never, bacaDataAwal(folder));
    return db;
  })();
  return g.__dbPeng;
}
