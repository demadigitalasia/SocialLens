import { cache } from "react";
import { muatData } from "./hitung/muat";
import { perkaya } from "./hitung/akun";
import { sum } from "./format";

async function db() {
  if (process.env.DATABASE_URL) {
    const { bukaDb } = await import("./db/koneksi");
    return bukaDb().db;
  }
  if (process.env.NODE_ENV !== "production" && process.env.DATA_AWAL) {
    return (await import("./db/pengembangan")).dbPengembangan(process.env.DATA_AWAL);
  }
  throw new Error("DATABASE_URL belum diisi.");
}

/** Seluruh data dasbor, dimuat sekali per permintaan. */
export const ambilData = cache(async () => {
  const D = await muatData((await db()) as never);
  const A = perkaya(D.akun, D.idOfficial);
  const NT = (r: { p: number[] }) => sum(r.p, (x) => x);
  return {
    D,
    A,
    PS: D.persona,
    U: D.units,
    P: D.plat,
    NT,
    NN: sum(D.non, NT),
    tertib: Object.fromEntries(D.tertib.map((r) => [r.u, r])),
    tutup: sum(D.tertib, (r) => r.n),
    nb: A.filter((r) => !r.balai),
    kf: A.filter((r) => r.v),
  };
});
export type Dasbor = Awaited<ReturnType<typeof ambilData>>;
