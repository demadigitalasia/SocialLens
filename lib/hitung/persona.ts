import { DOMAIN_TIDAK_UMUM, PLATFORM, UNIT, URUTAN_CATATAN, type Catatan } from "./konstanta";
import type { AkunPersona, RekapBagian, RekapUnit } from "./tipe";

type Masuk = { unit: string; platform: string; nama: string; email: string; perluKonfirmasi: boolean };

/** Port dari tandai() di alat/sinkron.py: tanda yang perlu ditinjau per akun Persona. */
export function tandai(baris: Masuk[]): Catatan[][] {
  const email = new Map<string, number>();
  const unit = new Map<string, Set<string>>();
  for (const r of baris) {
    const e = r.email.trim().toLowerCase();
    if (e) email.set(`${r.platform}|${e}`, (email.get(`${r.platform}|${e}`) ?? 0) + 1);
    const h = r.nama.trim();
    if (h) {
      const k = `${r.platform}|${h.toLowerCase()}`;
      unit.set(k, (unit.get(k) ?? new Set()).add(r.unit));
    }
  }
  return baris.map((r) => {
    const h = r.nama.trim();
    const e = r.email.trim().toLowerCase();
    const p = r.platform;
    const ya: Record<Catatan, boolean> = {
      jenis: r.perluKonfirmasi,
      kosong: !h,
      noemail: !e,
      dom: !!e && DOMAIN_TIDAK_UMUM.has(e.split("@").pop()!),
      format: !!h && p !== "Facebook" && !/^[A-Za-z0-9_.\-]{2,}$/.test(h),
      sama: !!e && (email.get(`${p}|${e}`) ?? 0) > 1,
      dua: !!h && (unit.get(`${p}|${h.toLowerCase()}`)?.size ?? 0) > 1,
    };
    return URUTAN_CATATAN.filter((k) => ya[k]);
  });
}

const nol = () => ({ p: PLATFORM.map(() => 0), dom: 0, sama: 0, dua: 0, kosong: 0 });

/** Port dari rekap(): jumlah per unit dan per bagian. */
export function rekap(persona: Pick<AkunPersona, "u" | "s" | "p" | "q">[]) {
  const unit = new Map<string, ReturnType<typeof nol>>(UNIT.map((u) => [u, nol()]));
  const bagian = new Map<string, ReturnType<typeof nol> & { u: string; s: string }>();
  for (const r of persona) {
    const kb = `${r.u}\u0000${r.s}`;
    if (!bagian.has(kb)) bagian.set(kb, { ...nol(), u: r.u, s: r.s });
    for (const t of [unit.get(r.u)!, bagian.get(kb)!]) {
      t.p[PLATFORM.indexOf(r.p as (typeof PLATFORM)[number])]++;
      for (const k of r.q) if (k === "dom" || k === "sama" || k === "dua" || k === "kosong") t[k]++;
    }
  }
  const non: RekapUnit[] = [...unit].map(([u, t]) => ({ u, ...t }));
  const jumlah = (b: { p: number[] }) => b.p.reduce((a, c) => a + c, 0);
  const urut = [...bagian.values()].sort(
    (a, b) =>
      UNIT.indexOf(a.u as (typeof UNIT)[number]) - UNIT.indexOf(b.u as (typeof UNIT)[number]) ||
      jumlah(b) - jumlah(a) ||
      (a.s < b.s ? -1 : a.s > b.s ? 1 : 0),
  );
  const bag: RekapBagian[] = urut.map((b) => ({ u: b.u, s: b.s, p: b.p, dom: b.dom, sama: b.sama, dua: b.dua, kosong: b.kosong }));
  return { non, bagian: bag };
}
