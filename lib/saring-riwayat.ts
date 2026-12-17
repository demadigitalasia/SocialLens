export type SaringRiwayat = { pengguna?: string; aksi?: string; q?: string; dari?: string; sampai?: string };

/** Tanggal dibaca sebagai hari di Jakarta; "sampai" mencakup seluruh hari itu. Tanggal rusak diabaikan. */
export function saringRiwayat(s: SaringRiwayat) {
  const hari = (t?: string) => {
    const d = /^\d{4}-\d{2}-\d{2}$/.test(t ?? "") ? new Date(`${t}T00:00:00+07:00`) : null;
    return d && !Number.isNaN(d.getTime()) ? d : null;
  };
  const sampai = hari(s.sampai);
  return {
    pengguna: s.pengguna ?? "",
    aksi: s.aksi ?? "",
    q: (s.q ?? "").trim(),
    dari: hari(s.dari),
    sebelum: sampai ? new Date(sampai.getTime() + 864e5) : null,
  };
}
