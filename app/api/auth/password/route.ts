import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { getAuthenticatedSession } from "@/lib/security/auth";
import { hashPassword, validatePasswordStrength, verifyPassword } from "@/lib/security/password";
import { writeAudit } from "@/lib/audit";

export async function POST(request: Request) {
  const sessionUser = await getAuthenticatedSession();
  if (!sessionUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const currentPassword = String(body.currentPassword ?? "");
    const newPassword = String(body.newPassword ?? "");

    const strengthError = validatePasswordStrength(newPassword);
    if (strengthError) {
      return NextResponse.json({ error: strengthError }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: sessionUser.userId } });
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!user.passwordHash) {
      return NextResponse.json(
        { error: "This account uses Google sign-in and has no local password yet." },
        { status: 400 },
      );
    }

    const currentOk = await verifyPassword(currentPassword, user.passwordHash);
    if (!currentOk) {
      await writeAudit({
        request,
        userId: user.id,
        username: user.username,
        action: "auth.password_change_failed",
      });
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: "Choose a new password that is different from the current one." },
        { status: 400 },
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashPassword(newPassword),
        mustChangePassword: false,
        failedLoginCount: 0,
        lockedUntil: null,
      },
    });

    const session = await getSession();
    session.mustChangePassword = false;
    session.hasPassword = true;
    await session.save();

    await writeAudit({
      request,
      userId: user.id,
      username: user.username,
      action: "auth.password_changed",
      entity: "user",
      entityId: user.id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Password change failed:", error);
    return NextResponse.json({ error: "Could not update password." }, { status: 500 });
  }
}
