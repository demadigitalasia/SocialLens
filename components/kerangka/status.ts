/** Keadaan sidebar yang diingat lewat cookie, supaya server merender tampilan yang sama dan tidak berkedip. */
/** subBuka: kunci menu (lihat kunciGrup) yang daftar platformnya sedang terbuka. */
export type StatusNav = { ringkas: boolean; subBuka: string[]; tutup: string[] };

export const COOKIE_NAV = "sl_nav";
export const kunciGrup = (g: string) => g.toLowerCase().replace(/[^a-z]/g, "");

export function bacaStatusNav(v: string | undefined): StatusNav {
  const [r, s, t] = (v ?? "").split("|");
  const daftar = (x?: string) => (x ?? "").split(",").filter((y) => /^[a-z]{1,20}$/.test(y)).slice(0, 10);
  // Nilai lama "1" berarti daftar platform Persona terbuka.
  return { ringkas: r === "1", subBuka: s === "1" ? ["personadaftar"] : daftar(s), tutup: (t ?? "").split(",").filter((x) => /^[a-z]{1,20}$/.test(x)).slice(0, 10) };
}

export const tulisStatusNav = (s: StatusNav) => `${s.ringkas ? 1 : 0}|${s.subBuka.join(",")}|${s.tutup.join(",")}`;
