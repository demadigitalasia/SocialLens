import { ambilData } from "@/lib/data";
import { barisOfficial, barisPersona, bacaSaringOfficial, bacaSaringPersona, buatCsv, CH, PCH, saringOfficial, saringPersona } from "@/lib/saring";

export const dynamic = "force-dynamic";

// TODO tahap 3: wajib login; ekspor Persona (email dan PIC) hanya untuk Admin dan Editor.
export async function GET(req: Request, { params }: { params: Promise<{ jenis: string }> }) {
  const { jenis } = await params;
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const { A, PS, P, kf } = await ambilData();
  let nama: string, csv: string;
  if (jenis === "official") {
    nama = "akun-official";
    csv = buatCsv(CH, saringOfficial(A, bacaSaringOfficial(sp)).map(barisOfficial));
  } else if (jenis === "konfirmasi") {
    nama = "konfirmasi-official";
    csv = buatCsv(CH, [...kf].sort((x, y) => (y.fol || 0) - (x.fol || 0)).map(barisOfficial));
  } else if (jenis === "persona") {
    nama = "akun-persona";
    csv = buatCsv(PCH, saringPersona(PS, bacaSaringPersona(sp, P)).map(barisPersona));
  } else {
    return new Response("Tidak ditemukan", { status: 404 });
  }
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nama}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
