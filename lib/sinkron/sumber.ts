import { createSign } from "node:crypto";
import { Gagal } from "./urai";
import { bacaXlsx, type Tab } from "./xlsx";

const MAKS_UNDUH = 20 * 1024 * 1024;
const TOKEN = "https://oauth2.googleapis.com/token";

/** ID spreadsheet dari tautan yang ditempel. Hanya tautan Google Sheets yang diterima. */
export function idSpreadsheet(tautan: string): string | null {
  return /^https:\/\/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{20,})(?:[/?#]|$)/.exec(tautan.trim())?.[1] ?? null;
}

function akunLayanan(): { client_email: string; private_key: string } | null {
  const t = process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
  if (!t) return null;
  try {
    const j = JSON.parse(t);
    if (j.client_email && j.private_key) return j;
  } catch {}
  throw new Gagal("GOOGLE_SERVICE_ACCOUNT_JSON tidak terbaca. Isi dengan JSON kunci akun layanan.");
}
export const emailAkunLayanan = () => {
  try {
    return akunLayanan()?.client_email ?? null;
  } catch {
    return null;
  }
};

async function minta(url: string, init?: RequestInit) {
  try {
    return await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(40_000) });
  } catch {
    throw new Gagal("Google Sheets tidak bisa dihubungi. Periksa koneksi internet, lalu coba lagi.");
  }
}

async function lewatApi(id: string, a: { client_email: string; private_key: string }): Promise<Tab[]> {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const kini = Math.floor(Date.now() / 1000);
  const isi = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ iss: a.client_email, scope: "https://www.googleapis.com/auth/spreadsheets.readonly", aud: TOKEN, iat: kini, exp: kini + 600 })}`;
  const ttd = createSign("RSA-SHA256").update(isi).sign(a.private_key, "base64url");
  const t = await minta(TOKEN, { method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${isi}.${ttd}` }) });
  if (!t.ok) throw new Gagal("Kunci akun layanan ditolak Google.");
  const { access_token } = await t.json();
  const ambil = async (jalur: string) => {
    const r = await minta(`https://sheets.googleapis.com/v4/spreadsheets/${id}${jalur}`, { headers: { Authorization: `Bearer ${access_token}` } });
    if (r.status === 403 || r.status === 404) throw new Gagal(`Spreadsheet tidak bisa dibuka. Bagikan ke ${a.client_email} sebagai Pembaca.`);
    if (!r.ok) throw new Gagal(`Google Sheets menjawab galat ${r.status}. Coba lagi.`);
    return r.json();
  };
  const nama: string[] = (await ambil("?fields=sheets.properties.title")).sheets.map((s: { properties: { title: string } }) => s.properties.title);
  const q = nama.map((n) => `ranges=${encodeURIComponent(`'${n.replace(/'/g, "''")}'`)}`).join("&");
  const { valueRanges } = await ambil(`/values:batchGet?${q}`);
  return nama.map((n, i) => ({ nama: n, baris: ((valueRanges[i].values ?? []) as unknown[][]).map((r) => r.map(String)) }));
}

/** Cadangan tanpa akun layanan: hanya jalan bila spreadsheet terbuka untuk siapa saja yang punya tautan. */
async function lewatTautan(id: string): Promise<Tab[]> {
  const r = await minta(`https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`);
  if ([401, 403, 404].includes(r.status)) throw new Gagal("Spreadsheet tidak bisa dibuka. Periksa izin aksesnya di Google Sheets.");
  if (!r.ok) throw new Gagal(`Google Sheets menjawab galat ${r.status}. Coba lagi.`);
  if (Number(r.headers.get("content-length") ?? 0) > MAKS_UNDUH) throw new Gagal("Spreadsheet terlalu besar.");
  const isi = Buffer.from(await r.arrayBuffer());
  if (isi.length > MAKS_UNDUH) throw new Gagal("Spreadsheet terlalu besar.");
  if (isi.subarray(0, 2).toString() !== "PK") throw new Gagal("Google tidak mengirim spreadsheet. Kemungkinan aksesnya sekarang butuh login.");
  try {
    return bacaXlsx(isi);
  } catch {
    throw new Gagal("Berkas dari Google Sheets tidak bisa dibaca.");
  }
}

export async function ambilTab(id: string): Promise<Tab[]> {
  const a = akunLayanan();
  return a ? lewatApi(id, a) : lewatTautan(id);
}
