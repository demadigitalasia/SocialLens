import { inflateRawSync } from "node:zlib";

/** Pembaca .xlsx seperlunya: nama tab dan nilai sel sebagai teks (rumus = hasil terakhirnya). */
export type Tab = { nama: string; baris: string[][] };

const MAKS_URAI = 50 * 1024 * 1024;

function bukaZip(b: Buffer) {
  let e = b.length - 22;
  while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error("Bukan berkas xlsx.");
  const isi = new Map<string, () => string>();
  let p = b.readUInt32LE(e + 16);
  for (let i = 0, n = b.readUInt16LE(e + 10); i < n; i++) {
    const cara = b.readUInt16LE(p + 10);
    const ukuran = b.readUInt32LE(p + 20);
    const [pn, px, pk] = [b.readUInt16LE(p + 28), b.readUInt16LE(p + 30), b.readUInt16LE(p + 32)];
    const lokal = b.readUInt32LE(p + 42);
    const nama = b.toString("utf8", p + 46, p + 46 + pn);
    isi.set(nama, () => {
      const mulai = lokal + 30 + b.readUInt16LE(lokal + 26) + b.readUInt16LE(lokal + 28);
      const data = b.subarray(mulai, mulai + ukuran);
      return (cara === 0 ? data : inflateRawSync(data, { maxOutputLength: MAKS_URAI })).toString("utf8");
    });
    p += 46 + pn + px + pk;
  }
  return (nama: string) => isi.get(nama)?.() ?? "";
}

const ENTITAS: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const teks = (s: string) =>
  s.replace(/&(#x?[0-9a-fA-F]+|[a-z]+);/g, (m, e: string) =>
    e[0] !== "#" ? (ENTITAS[e] ?? m) : String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1))),
  );
const atribut = (s: string, a: string) => teks(new RegExp(`(?:^|\\s)${a}="([^"]*)"`).exec(s)?.[1] ?? "");
/** Gabungan semua <t> (teks kaya terpecah jadi beberapa potong); ejaan fonetik dibuang. */
const gabungT = (s: string) => [...s.replace(/<rPh[\s\S]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => teks(m[1])).join("");

const kolom = (ref: string) => [...ref.replace(/\d+$/, "")].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

export function bacaXlsx(berkas: Buffer): Tab[] {
  const baca = bukaZip(berkas);
  const bersama = [...baca("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)].map((m) => gabungT(m[1] ?? ""));
  const sasaran = new Map(
    [...baca("xl/_rels/workbook.xml.rels").matchAll(/<Relationship\s([^>]*?)\/?>/g)].map((m) => [atribut(m[1], "Id"), atribut(m[1], "Target")]),
  );
  return [...baca("xl/workbook.xml").matchAll(/<sheet\s([^>]*?)\/?>/g)].map((s) => {
    const t = sasaran.get(atribut(s[1], "r:id")) ?? "";
    const xml = baca(t.startsWith("/") ? t.slice(1) : `xl/${t}`);
    const baris: string[][] = [];
    for (const r of xml.matchAll(/<row\s([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const no = Number(atribut(r[1], "r")) - 1;
      if (!(no >= 0 && no < 100_000)) continue;
      const sel: string[] = [];
      for (const c of (r[2] ?? "").matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const k = kolom(atribut(c[1], "r"));
        if (!(k >= 0 && k < 200) || c[2] === undefined) continue;
        const jenis = atribut(c[1], "t");
        const v = /<v>([\s\S]*?)<\/v>/.exec(c[2])?.[1];
        sel[k] =
          jenis === "inlineStr" ? gabungT(c[2])
          : v === undefined ? ""
          : jenis === "s" ? (bersama[Number(v)] ?? "")
          : jenis === "b" ? (v === "1" ? "True" : "False")
          : teks(v);
      }
      baris[no] = Array.from(sel, (x) => x ?? "");
    }
    return { nama: atribut(s[1], "name"), baris: Array.from(baris, (x) => x ?? []) };
  });
}
