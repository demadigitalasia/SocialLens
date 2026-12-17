export const UNIT = ["SETJEN", "ITJEN", "POLPUM", "ADWIL", "OTDA", "BANGDA", "PEMDES", "KEUDA", "DUKCAPIL", "BSKDN", "BPSDM", "IPDN"] as const;
export const PLATFORM = ["Instagram", "Facebook", "TikTok", "X", "YouTube"] as const;
export const DOMAIN_TIDAK_UMUM = new Set(["akunlama.com", "scribd.asia", "leejeno.net", "gmailku.id", "akses.email", "capcuts.id", "atomicmail.io"]);
export const URUTAN_CATATAN = ["jenis", "dua", "sama", "dom", "format", "kosong", "noemail"] as const;
export type Catatan = (typeof URUTAN_CATATAN)[number];
