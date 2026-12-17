import { penggunaSaatIni } from "@/lib/auth/sesi";
import { TEMPLAT } from "@/lib/impor/akun-csv";

export const dynamic = "force-dynamic";

export async function GET() {
  const u = await penggunaSaatIni();
  if (!u || u.wajibGanti || u.peran === "pembaca") return new Response("Tidak diizinkan.", { status: 403 });
  return new Response("﻿" + TEMPLAT, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="templat-impor-akun.csv"',
      "Cache-Control": "no-store",
    },
  });
}
