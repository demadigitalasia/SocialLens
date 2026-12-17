import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as skema from "./skema";

const url = process.env.DATABASE_URL;

export function bukaDb(alamat = url) {
  if (!alamat) throw new Error("DATABASE_URL belum diisi.");
  const pool = new Pool({ connectionString: alamat });
  return { db: drizzle(pool, { schema: skema }), tutup: () => pool.end() };
}
