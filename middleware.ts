import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getIronSession } from "iron-session";
import { sessionOptions, type SessionData } from "./lib/session";
import { cookies } from "next/headers";
import { isProduction } from "./lib/security/config";
import { isMutatingMethod, isSameOriginRequest } from "./lib/security/request";

const PUBLIC_PATHS = new Set([
  "/login",
  "/api/auth/login",
  "/api/auth/logout",
  "/api/auth/google",
  "/api/auth/google/config",
]);

function withSecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  response.headers.set("X-DNS-Prefetch-Control", "off");
  if (isProduction()) {
    response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  }
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon.ico") ||
    pathname.startsWith("/uploads") ||
    pathname.startsWith("/templates") ||
    pathname.includes(".")
  ) {
    return withSecurityHeaders(NextResponse.next());
  }

  if (pathname.startsWith("/dev") && isProduction()) {
    return withSecurityHeaders(NextResponse.json({ error: "Not found" }, { status: 404 }));
  }

  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
  const isApi = pathname.startsWith("/api");
  const isPublic = PUBLIC_PATHS.has(pathname);

  if (isApi && isMutatingMethod(request.method) && !isSameOriginRequest(request)) {
    return withSecurityHeaders(
      NextResponse.json({ error: "Invalid request origin." }, { status: 403 }),
    );
  }

  if (!session.isLoggedIn && !isPublic) {
    if (isApi) {
      return withSecurityHeaders(NextResponse.json({ error: "Unauthorized" }, { status: 401 }));
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return withSecurityHeaders(NextResponse.redirect(loginUrl));
  }

  if (session.isLoggedIn && pathname === "/login") {
    return withSecurityHeaders(NextResponse.redirect(new URL("/quotation-types", request.url)));
  }

  return withSecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
