import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const { pathname } = req.nextUrl;

  // Public routes — lessons stay open; sign-in is only needed to save progress.
  if (pathname === "/landing.html") {
    return NextResponse.redirect(new URL("/", req.url), 308);
  }

  if (
    pathname === "/" ||
    pathname === "/faq" ||
    pathname === "/how-it-works" ||
    pathname === "/tracks" ||
    pathname.startsWith("/tracks/") ||
    pathname === "/login" ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    /\.(svg|png|jpg|ico|css|js|woff2?)$/.test(pathname)
  ) {
    return NextResponse.next();
  }

  // Everything else requires login
  if (!req.auth) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Admin routes require isAdmin
  if (pathname.startsWith("/admin")) {
    // isAdmin check happens in the page itself (can't query DB in middleware edge runtime)
    return NextResponse.next();
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
