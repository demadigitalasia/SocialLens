import { NextResponse, type NextRequest } from "next/server";

/**
 * Pemeriksaan awal saja: tanpa cookie sesi, arahkan ke /masuk.
 * Keabsahan sesi dan peran diperiksa lagi di tiap halaman dan aksi (lib/auth/sesi.ts).
 */
export function proxy(req: NextRequest) {
  if (req.cookies.has("sl_sesi")) return NextResponse.next();
  const { pathname, search } = req.nextUrl;
  if (pathname.startsWith("/api/")) return new NextResponse("Perlu masuk.", { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/masuk";
  url.search = pathname === "/" ? "" : `?ke=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!masuk|healthz|api/cron/|_next/static|_next/image|favicon.ico|logo-sociallens.png|gambar/).*)"],
};
