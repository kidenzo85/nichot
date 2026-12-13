import { NextResponse, type NextRequest } from "next/server";
import {
  getLocaleFromPathname,
  LOCALE_HEADER,
  PATHNAME_HEADER,
} from "@/lib/i18n/config";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/fr" || pathname.startsWith("/fr/")) {
    const stripped = pathname === "/fr" ? "/" : pathname.slice(3) || "/";
    const redirectUrl = new URL(`${stripped}${search}`, request.url);
    return NextResponse.redirect(redirectUrl, 301);
  }

  const locale = getLocaleFromPathname(pathname);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(LOCALE_HEADER, locale);
  requestHeaders.set(PATHNAME_HEADER, pathname);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    "/((?!api/|_next/|robots\\.txt$|sitemap\\.xml$|llms\\.txt$|llms-full\\.txt$|pricing\\.md$|favicon\\.ico$|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js|map|txt|xml)$).*)",
  ],
};
