import { perkaya, STATUS, type Akun } from "../hitung/akun";
import { PLATFORM, UNIT } from "../hitung/konstanta";
import type { AkunPersona, DataDasbor } from "../hitung/tipe";

/**
 * Port dari fungsi hitung di alat/ai.py. Hasilnya dikirim ke DeepSeek, jadi tidak boleh memuat
 * email, nama PIC, atau nama akun Persona. Nama akun Official boleh (akun publik).
 */
export const TANDA: Record<string, string> = {
  jenis: "Perlu konfirmasi", dua: "Tercatat di dua unit", sama: "Email dipakai bersama",
  dom: "Email domain tidak umum", format: "Nama akun perlu dicek", kosong: "Tanpa nama akun", noemail: "Tanpa email",
};
type Arg = Record<string, unknown>;

const teks = (v: unknown) => (typeof v === "string" ? v : "");
const jumlah = <T,>(a: T[], f: (r: T) => number) => a.reduce((x, r) => x + f(r), 0);
const bagianDari = (r: { u: string; s: string }) => `${r.u} / ${r.s || "(tanpa bagian)"}`;
const tanpaEmail = (s: string) => s.replace(/[^\s@]+@[^\s@]+\.[A-Za-z]{2,}/g, "(email)");

function kelompokkan<T>(baris: T[], kunci: (r: T) => string, ringkas: (a: T[]) => object) {
  const g = new Map<string, T[]>();
  for (const r of baris) g.set(kunci(r), [...(g.get(kunci(r)) ?? []), r]);
  return Object.fromEntries([...g].sort((a, b) => b[1].length - a[1].length).map(([k, v]) => [k, ringkas(v)]));
}

function pengikut(a: Akun[]) {
  return jumlah([...new Map(a.map((r) => [`${r.p}|${r.h.toLowerCase()}`, r])).values()], (r) => r.fol || 0);
}

function median(a: number[]) {
  const s = [...a].sort((x, y) => x - y);
  const t = Math.floor(s.length / 2);
  return Number((s.length % 2 ? s[t] : (s[t - 1] + s[t]) / 2).toFixed(1));
}

const cocok = <T extends { u: string; p: string }>(b: T[], a: Arg) => b.filter((r) => (!teks(a.unit) || r.u === a.unit) && (!teks(a.platform) || r.p === a.platform));

export function alatHitung(D: DataDasbor & { idOfficial: number[] }) {
  const A = perkaya(D.akun, D.idOfficial);

  const hitung_official = (a: Arg = {}) => {
    let b = cocok(A, a);
    if (teks(a.status)) b = b.filter((r) => STATUS[r.st] === a.status);
    if (typeof a.perlu_konfirmasi === "boolean") b = b.filter((r) => !!r.v === a.perlu_konfirmasi);
    if (a.tanpa_balai === true) b = b.filter((r) => !r.balai);
    const ringkas = (x: Akun[]) => {
      const inter = x.flatMap((r) => (r.int === null ? [] : [r.int]));
      return {
        akun: x.length, pengikut: pengikut(x), perlu_konfirmasi: jumlah(x, (r) => r.v), posting_30_hari: jumlah(x, (r) => r.p30 || 0),
        ...Object.fromEntries(STATUS.map((s, i) => [s.toLowerCase().replace(/ /g, "_"), x.filter((r) => r.st === i).length])),
        ...(inter.length ? { median_interaksi_per_posting: median(inter) } : {}),
      };
    };
    const k = teks(a.kelompok);
    const kunci: ((r: Akun) => string) | undefined = { unit: (r: Akun) => r.u, platform: (r: Akun) => r.p, status: (r: Akun) => STATUS[r.st], bagian: bagianDari }[k];
    return { total: ringkas(b), ...(kunci ? { [`per_${k}`]: kelompokkan(b, kunci, ringkas) } : {}) };
  };

  const daftar_official = (a: Arg = {}) => {
    let b = cocok(A, a);
    if (teks(a.status)) b = b.filter((r) => STATUS[r.st] === a.status);
    const medan = ({ pengikut: "fol", posting_30_hari: "p30", interaksi: "int", hari_sejak_posting: "d" } as const)[teks(a.urut) as "pengikut"] ?? "fol";
    const arah = a.arah === "naik" ? 1 : -1;
    b = b.filter((r) => r[medan] !== null).sort((x, y) => arah * (x[medan]! - y[medan]!));
    const batas = Math.max(1, Math.min(Math.trunc(Number(a.batas)) || 10, 25));
    return {
      jumlah_cocok: b.length,
      akun: b.slice(0, batas).map((r) => ({
        akun: r.h, platform: r.p, unit: r.u, bagian: r.s, status: STATUS[r.st], pengikut: r.fol, posting_30_hari: r.p30,
        interaksi_per_posting: r.int, posting_terakhir: r.last || null, hari_sejak_posting: r.d, perlu_konfirmasi: !!r.v,
      })),
    };
  };

  const hitung_persona = (a: Arg = {}) => {
    let b = cocok(D.persona, a);
    if (teks(a.bagian)) b = b.filter((r) => r.s.toLowerCase() === teks(a.bagian).toLowerCase());
    if (teks(a.tanda)) {
      const kode = Object.keys(TANDA).find((k) => TANDA[k] === a.tanda);
      b = b.filter((r) => (r.q as string[]).includes(kode ?? ""));
    }
    const ringkas = (x: AkunPersona[]) => {
      const t = new Map<string, number>();
      for (const r of x) for (const k of r.q) t.set(k, (t.get(k) ?? 0) + 1);
      return { akun: x.length, tanda: Object.fromEntries([...t].sort((p, q) => q[1] - p[1]).map(([k, n]) => [TANDA[k], n])) };
    };
    const k = teks(a.kelompok);
    const total = ringkas(b);
    if (k === "tanda") return { total: { akun: total.akun }, per_tanda: total.tanda };
    const kunci: ((r: AkunPersona) => string) | undefined = { unit: (r: AkunPersona) => r.u, platform: (r: AkunPersona) => r.p, bagian: bagianDari }[k];
    return { total, ...(kunci ? { [`per_${k}`]: kelompokkan(b, kunci, ringkas) } : {}) };
  };

  const penertiban = () => ({
    per_unit: Object.fromEntries(D.tertib.map((r) => [r.u, {
      status: r.st, akun_ditutup: r.n, akun_persona: D.persona.filter((x) => x.u === r.u).length,
      akun_bernama_instansi: jumlah(D.nama.filter((x) => x.u === r.u), (x) => x.n), catatan: tanpaEmail(r.c),
    }])),
    total_ditutup: jumlah(D.tertib, (r) => r.n),
  });

  const info_data = () => ({
    daftar_akun_diambil_dari_google_sheets: D.sheets,
    metrik_official_diperiksa: D.akun.map((r) => r.cek).filter(Boolean).sort().at(-1) ?? null,
    unit: D.units, platform: D.plat,
    definisi_status_official: {
      Aktif: "posting terakhir 30 hari atau kurang", Jarang: "31 sampai 90 hari", Berhenti: "lebih dari 90 hari",
      Kosong: "belum pernah posting", "Tidak terbaca": "dikunci, tidak ditemukan, atau belum diperiksa",
    },
    catatan: [
      "Akun Persona hanya dihitung jumlah dan tandanya; pengikut dan aktivitasnya belum diperiksa.",
      "Interaksi dihitung berbeda tiap platform, jadi bandingkan hanya di platform yang sama.",
      "Klaster Persona berisi semua akun di luar Official, belum tentu semuanya persona.",
    ],
  });

  return { hitung_official, daftar_official, hitung_persona, penertiban, info_data } as Record<string, (a?: Arg) => unknown>;
}

const unit = { type: "string", enum: UNIT, description: "Kosongkan untuk semua unit" };
const platform = { type: "string", enum: PLATFORM, description: "Kosongkan untuk semua platform" };
const status = { type: "string", enum: STATUS };
const fn = (name: string, description: string, properties: object) => ({ type: "function", function: { name, description, parameters: { type: "object", properties } } });
export const SKEMA = [
  fn("hitung_official", "Hitung akun Official: jumlah, pengikut, status keaktifan, perlu konfirmasi, posting 30 hari. Bisa dikelompokkan.", {
    unit, platform, status, perlu_konfirmasi: { type: "boolean" },
    tanpa_balai: { type: "boolean", description: "Keluarkan akun kecil Instagram balai BPSDM" },
    kelompok: { type: "string", enum: ["unit", "platform", "status", "bagian"] },
  }),
  fn("daftar_official", "Daftar akun Official teratas atau terbawah menurut satu ukuran.", {
    unit, platform, status, urut: { type: "string", enum: ["pengikut", "posting_30_hari", "interaksi", "hari_sejak_posting"] },
    arah: { type: "string", enum: ["turun", "naik"] }, batas: { type: "integer", minimum: 1, maximum: 25 },
  }),
  fn("hitung_persona", "Hitung akun Persona dan tanda risikonya. Tidak memberi nama akun.", {
    unit, platform, bagian: { type: "string" }, tanda: { type: "string", enum: Object.values(TANDA) },
    kelompok: { type: "string", enum: ["unit", "platform", "bagian", "tanda"] },
  }),
  fn("penertiban", "Status peninjauan, akun ditutup, dan akun bernama instansi per unit.", {}),
  fn("info_data", "Tanggal data, daftar unit dan platform, definisi status, dan batasan data.", {}),
];
