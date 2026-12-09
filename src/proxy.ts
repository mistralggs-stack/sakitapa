import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, locales } from "@/i18n/config";
import { isAdminAuthorized } from "@/lib/auth";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Area admin: wajib HTTP Basic Auth, tidak diarahkan ke /id atau /en.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (isAdminAuthorized(request.headers.get("authorization"))) return;
    return new NextResponse("Butuh login admin.", {
      status: 401,
      headers: { "WWW-Authenticate": 'Basic realm="Sakitapa Admin", charset="UTF-8"' },
    });
  }

  // Arahkan URL tanpa awalan bahasa ke /id atau /en sesuai bahasa browser.
  const hasPrefix = locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (hasPrefix) return;

  const accept = request.headers.get("accept-language")?.toLowerCase() ?? "";
  const first = accept.split(",")[0]?.trim() ?? "";
  const locale = first.startsWith("en") ? "en" : defaultLocale;

  request.nextUrl.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  // Lewati API, aset Next.js, dan file statis.
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
