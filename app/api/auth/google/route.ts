import { after, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { writeAudit } from "@/lib/audit";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/request";
import { LOGIN_RATE_LIMIT, LOGIN_RATE_WINDOW_MS } from "@/lib/security/config";
import {
  isGoogleEmailAllowed,
  isGoogleLoginConfigured,
  verifyGoogleIdToken,
} from "@/lib/security/google";
import { createUserSession } from "@/lib/security/session-user";

export async function POST(request: Request) {
  if (!isGoogleLoginConfigured()) {
    return NextResponse.json({ error: "Google login is not configured." }, { status: 503 });
  }

  const ip = getClientIp(request);
  const rate = consumeRateLimit(`google:${ip}`, LOGIN_RATE_LIMIT, LOGIN_RATE_WINDOW_MS);
  if (!rate.ok) {
    return NextResponse.json(
      { error: "Too many login attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  try {
    const body = await request.json();
    const credential = String(body.credential ?? "");
    if (!credential) {
      return NextResponse.json({ error: "Google credential is required." }, { status: 400 });
    }

    const googleUser = await verifyGoogleIdToken(credential);

    if (!isGoogleEmailAllowed(googleUser.email)) {
      await writeAudit({
        request,
        action: "auth.google_denied",
        detail: "email_not_allowed",
      });
      return NextResponse.json(
        { error: "This Google account is not allowed to use SmartQuotation." },
        { status: 403 },
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        isActive: true,
        OR: [{ googleId: googleUser.googleId }, { email: googleUser.email }],
      },
    });

    if (!user) {
      await writeAudit({
        request,
        action: "auth.google_denied",
        detail: "no_matching_user",
      });
      return NextResponse.json(
        { error: "No SmartQuotation account is linked to this Google email." },
        { status: 403 },
      );
    }

    await createUserSession({
      ...user,
      googleId: user.googleId || googleUser.googleId,
      mustChangePassword: false,
    });
    after(async () => {
      try {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            googleId: user.googleId || googleUser.googleId,
            name: user.name || googleUser.name,
            lastLoginAt: new Date(),
            failedLoginCount: 0,
            lockedUntil: null,
            mustChangePassword: false,
          },
        });
      } catch {
        // Session is already created; profile bookkeeping can retry later.
      }
    });
    await writeAudit({
      request,
      userId: user.id,
      username: user.username,
      action: "auth.google_login",
      entity: "user",
      entityId: user.id,
    });

    return NextResponse.json({ success: true, mustChangePassword: false });
  } catch (error) {
    await writeAudit({
      request,
      action: "auth.google_failed",
      detail: error instanceof Error ? error.message : "unknown",
    });
    return NextResponse.json({ error: "Google sign-in failed." }, { status: 401 });
  }
}
