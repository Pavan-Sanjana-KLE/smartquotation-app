import { after } from "next/server";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/lib/audit";
import { verifyPassword } from "@/lib/security/password";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/request";
import { createUserSession } from "@/lib/security/session-user";
import {
  LOGIN_LOCK_MINUTES,
  LOGIN_MAX_FAILURES,
  LOGIN_RATE_LIMIT,
  LOGIN_RATE_WINDOW_MS,
} from "@/lib/security/config";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = consumeRateLimit(`login:${ip}`, LOGIN_RATE_LIMIT, LOGIN_RATE_WINDOW_MS);
    if (!rate.ok) {
      await writeAudit({ request, action: "auth.login_rate_limited", detail: ip });
      return NextResponse.json(
        { success: false, error: "Too many login attempts. Try again later." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
      );
    }

    const body = await request.json();
    const identifier = String(body.username ?? body.email ?? "").trim();
    const password = String(body.password ?? "");

    if (!identifier || !password) {
      return NextResponse.json(
        { success: false, error: "Username and password are required." },
        { status: 400 },
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: identifier, mode: "insensitive" } },
          { email: { equals: identifier, mode: "insensitive" } },
        ],
      },
    });

    const invalid = NextResponse.json(
      { success: false, error: "Invalid username or password" },
      { status: 401 },
    );

    if (!user || !user.isActive) {
      await writeAudit({ request, action: "auth.login_failed", detail: "unknown_or_inactive" });
      return invalid;
    }

    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      await writeAudit({
        request,
        userId: user.id,
        username: user.username,
        action: "auth.login_locked",
      });
      return NextResponse.json(
        { success: false, error: "Account is temporarily locked. Try again later." },
        { status: 423 },
      );
    }

    const passwordOk = await verifyPassword(password, user.passwordHash);
    if (!passwordOk) {
      const failedLoginCount = user.failedLoginCount + 1;
      const lockedUntil =
        failedLoginCount >= LOGIN_MAX_FAILURES
          ? new Date(Date.now() + LOGIN_LOCK_MINUTES * 60 * 1000)
          : null;

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginCount,
          lockedUntil,
        },
      });

      await writeAudit({
        request,
        userId: user.id,
        username: user.username,
        action: lockedUntil ? "auth.login_locked" : "auth.login_failed",
        detail: `failures:${failedLoginCount}`,
      });

      return invalid;
    }

    await createUserSession(user);
    after(async () => {
      try {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            failedLoginCount: 0,
            lockedUntil: null,
            lastLoginAt: new Date(),
          },
        });
      } catch {
        // Login already succeeded; last-login bookkeeping can retry later.
      }
    });
    await writeAudit({
      request,
      userId: user.id,
      username: user.username,
      action: "auth.login",
      entity: "user",
      entityId: user.id,
    });

    return NextResponse.json({
      success: true,
      mustChangePassword: user.mustChangePassword,
    });
  } catch (error) {
    console.error("Login failed:", error);
    return NextResponse.json(
      { success: false, error: "Authentication failed" },
      { status: 500 },
    );
  }
}
