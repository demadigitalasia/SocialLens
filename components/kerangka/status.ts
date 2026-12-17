/** Keadaan sidebar yang diingat lewat cookie, supaya server merender tampilan yang sama dan tidak berkedip. */
export type StatusNav = { ringkas: boolean; subBuka: boolean; tutup: string[] };

export const COOKIE_NAV = "sl_nav";
export const kunciGrup = (g: string) => g.toLowerCase().replace(/[^a-z]/g, "");

export function bacaStatusNav(v: string | undefined): StatusNav {
  const [r, s, t] = (v ?? "").split("|");
  return { ringkas: r === "1", subBuka: s === "1", tutup: (t ?? "").split(",").filter((x) => /^[a-z]{1,20}$/.test(x)).slice(0, 10) };
}

export const tulisStatusNav = (s: StatusNav) => `${s.ringkas ? 1 : 0}|${s.subBuka ? 1 : 0}|${s.tutup.join(",")}`;
