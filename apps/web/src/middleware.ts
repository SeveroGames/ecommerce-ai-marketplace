import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

  // Solo protegemos las rutas del dashboard
  if (!pathname.startsWith("/dashboard")) {
    return NextResponse.next();
  }

  // Token JWT guardado en cookie al iniciar sesión
  const idToken = request.cookies.get("id_token")?.value;
  if (!idToken) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    // Decodificar payload JWT para leer cognito:groups (la firma se valida también en el backend/API)
    const payloadBase64 = idToken.split(".")[1];
    const payload = JSON.parse(
      Buffer.from(payloadBase64, "base64").toString("utf-8")
    );
    const groups: string[] = payload["cognito:groups"] ?? [];

    if (pathname.startsWith("/dashboard/admin") && !groups.includes("ADMIN")) {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }

    if (
      pathname.startsWith("/dashboard/vendor") &&
      !groups.includes("VENDOR") &&
      !groups.includes("ADMIN")
    ) {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }

    if (
      pathname.startsWith("/dashboard/support") &&
      !groups.includes("SUPPORT") &&
      !groups.includes("ADMIN")
    ) {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }

    return NextResponse.next();
  } catch {
    return NextResponse.redirect(new URL("/login", request.url));
  }
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
