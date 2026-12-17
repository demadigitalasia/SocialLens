/**
 * Memasukkan CSV dashboard lokal ke database kosong.
 *   DATABASE_URL=postgres://... pnpm impor-awal "/jalur/ke/folder/data"
 */
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { bukaDb } from "../lib/db/koneksi";
import { bacaDataAwal } from "../lib/impor/baca";
import { tulisDataAwal } from "../lib/impor/tulis";

const folder = process.argv[2];
if (!folder) {
  console.error("Pemakaian: pnpm impor-awal <folder data>");
  process.exit(1);
}

const { db, tutup } = bukaDb();
try {
  await migrate(db, { migrationsFolder: "./drizzle" });
  const data = bacaDataAwal(folder);
  for (const p of data.peringatan) console.warn("Peringatan:", p);
  console.log(await tulisDataAwal(db, data));
} finally {
  await tutup();
}
