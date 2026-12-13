import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/security/auth";

export async function GET() {
  const session = await getAuthenticatedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    id: session.userId,
    username: session.username,
    email: session.email,
    name: session.username,
    role: session.role,
    mustChangePassword: Boolean(session.mustChangePassword),
    hasPassword: session.hasPassword !== false,
    googleLinked: Boolean(session.googleLinked),
  });
}
