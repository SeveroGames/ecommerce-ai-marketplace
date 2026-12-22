import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

function getRoleFromPath(pathname: string) {
  if (pathname.startsWith("/dashboard/vendor")) return "VENDOR";
  if (pathname.startsWith("/dashboard/support")) return "SUPPORT";
  if (pathname.startsWith("/dashboard/admin")) return "ADMIN";
  return "CUSTOMER";
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/dashboard")) {
    return NextResponse.next();
  }

  const requiredRole = getRoleFromPath(pathname);
  const idToken = request.cookies.get("id_token")?.value;

  if (!idToken) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("role", requiredRole);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    const payloadBase64 = idToken.split(".")[1];
    const payload = JSON.parse(
      Buffer.from(payloadBase64, "base64").toString("utf-8")
    );
    const groups: string[] = payload["cognito:groups"] ?? [];

    if (requiredRole === "ADMIN" && !groups.includes("ADMIN")) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("role", "ADMIN");
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (
      requiredRole === "VENDOR" &&
      !groups.includes("VENDOR") &&
      !groups.includes("ADMIN")
    ) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("role", "VENDOR");
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (
      requiredRole === "SUPPORT" &&
      !groups.includes("SUPPORT") &&
      !groups.includes("ADMIN")
    ) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("role", "SUPPORT");
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  } catch {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("role", requiredRole);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
