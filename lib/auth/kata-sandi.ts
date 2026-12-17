import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const PARAM = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const turunkan = (sandi: string, garam: Buffer) =>
  new Promise<Buffer>((ok, gagal) => scrypt(sandi, garam, 64, PARAM, (e, k) => (e ? gagal(e) : ok(k))));

export const MIN_SANDI = 12;

/** Mengembalikan alasan penolakan, atau null bila kata sandi cukup kuat. */
export function periksaSandi(sandi: string): string | null {
  if (sandi.length < MIN_SANDI) return `Kata sandi minimal ${MIN_SANDI} karakter.`;
  if (sandi.length > 200) return "Kata sandi terlalu panjang.";
  return null;
}

export async function hashSandi(sandi: string) {
  const garam = randomBytes(16);
  const k = await turunkan(sandi, garam);
  return `scrypt$${garam.toString("base64")}$${k.toString("base64")}`;
}

export async function cocokSandi(sandi: string, hash: string) {
  const [jenis, g, k] = hash.split("$");
  if (jenis !== "scrypt" || !g || !k) return false;
  const a = await turunkan(sandi, Buffer.from(g, "base64"));
  const b = Buffer.from(k, "base64");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Hash tiruan agar waktu respons sama saat email tidak dikenal. */
export const HASH_TIRUAN = "scrypt$AAAAAAAAAAAAAAAAAAAAAA==$" + Buffer.alloc(64).toString("base64");
