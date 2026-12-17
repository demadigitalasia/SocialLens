import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { pastikanAdminAwal } from "../auth/awal";
import type * as skema from "./skema";

export type Db = NodePgDatabase<typeof skema>;
const g = globalThis as unknown as { __db?: Promise<Db> };

async function buka(): Promise<Db> {
  if (process.env.DATABASE_URL) {
    const { bukaDb } = await import("./koneksi");
    return bukaDb().db;
  }
  if (process.env.NODE_ENV !== "production" && process.env.DATA_AWAL) {
    // PGlite punya API kueri yang sama dengan node-postgres; tipenya disamakan di sini.
    return (await import("./pengembangan")).dbPengembangan(process.env.DATA_AWAL) as unknown as Db;
  }
  throw new Error("DATABASE_URL belum diisi.");
}

/** Satu koneksi per proses. Akun Admin awal dibuat sekali saat koneksi pertama. */
export function ambilDb(): Promise<Db> {
  g.__db ??= buka().then(async (db) => {
    await pastikanAdminAwal(db);
    return db;
  });
  return g.__db;
}
