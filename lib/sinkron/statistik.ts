import type { Rencana } from "./terapkan";

/** Angka ringkas untuk AI. Tidak memuat nama akun, email, atau PIC. */
export function statistikSinkron(r: Rencana, dilewati: number) {
  const perUnit: Record<string, { baru: number; berubah: number; hilang: number }> = {};
  const hitung = (unit: string, k: "baru" | "berubah" | "hilang") => (perUnit[unit] ??= { baru: 0, berubah: 0, hilang: 0 })[k]++;
  const kolom: Record<string, number> = {};
  r.tambah.forEach((t) => hitung(t.baris.unit, "baru"));
  r.hapus.forEach((h) => hitung(h.baris.unit, "hilang"));
  for (const u of r.ubah) {
    hitung(u.baris.unit, "berubah");
    for (const f of Object.keys({ ...u.beda, ...u.bentrok })) kolom[f] = (kolom[f] ?? 0) + 1;
  }
  return {
    akun_baru: r.tambah.length, akun_berubah: r.ubah.length, akun_hilang: r.hapus.length,
    baru_masuk_official: r.tambah.filter((t) => t.klaster === "official").length,
    baru_perlu_konfirmasi: r.tambah.filter((t) => t.perluKonfirmasi).length,
    bentrok_dengan_isian_manual: r.ubah.filter((u) => Object.keys(u.bentrok).length).length,
    kolom_yang_berubah: kolom, per_unit: perUnit, baris_dilewati: dilewati,
  };
}
