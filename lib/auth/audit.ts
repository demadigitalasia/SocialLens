import { ambilDb } from "../db/ambil";
import { audit } from "../db/skema";

export async function catat(pengguna: string | null, aksi: string, sasaran: string, rincian?: Record<string, unknown>) {
  await (await ambilDb()).insert(audit).values({ pengguna, aksi, sasaran, rincian: rincian ?? null });
}
