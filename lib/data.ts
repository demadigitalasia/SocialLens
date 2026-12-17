import { cache } from "react";
import { muatData } from "./hitung/muat";
import { perkaya } from "./hitung/akun";
import { sum } from "./format";
import { ambilDb } from "./db/ambil";
import { wajibMasuk } from "./auth/sesi";

/** Seluruh data dasbor, dimuat sekali per permintaan. */
export const ambilData = cache(async () => {
  // Setiap halaman data lewat sini, jadi data tidak pernah dimuat tanpa sesi yang sah.
  await wajibMasuk();
  const D = await muatData((await ambilDb()) as never);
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
