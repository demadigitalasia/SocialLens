export const nf = (n: number) => n.toLocaleString("id-ID");
export const ada = (v: unknown): boolean => v !== null && v !== undefined && v !== "";
export const pc = (a: number, b: number) => (b ? Math.round((a / b) * 100) + "%" : "-");
export const sum = <T,>(a: readonly T[], f: (r: T) => number | null | undefined) => a.reduce((x, r) => x + (f(r) || 0), 0);
export const v0 = (v: number | null | undefined) => (ada(v) ? nf(v as number) : "");

export const tgl = (s: string) =>
  new Date(s + "T00:00:00Z").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const jam = (iso: string) => {
  const d = new Date(iso);
  const o = { timeZone: "Asia/Jakarta" } as const;
  return (
    d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", ...o }) +
    " pukul " +
    d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", ...o })
  );
};
