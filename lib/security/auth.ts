import { NextResponse } from "next/server";
import { getSession, type SessionData } from "@/lib/session";

export type AuthenticatedSession = SessionData & {
  isLoggedIn: true;
  userId: string;
  username: string;
};

export async function getAuthenticatedSession(): Promise<AuthenticatedSession | null> {
  const session = await getSession();
  if (!session.isLoggedIn || !session.userId || !session.username) {
    return null;
  }
  return session as AuthenticatedSession;
}

export async function requireApiUser(): Promise<AuthenticatedSession | NextResponse> {
  const session = await getAuthenticatedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return session;
}

export function isAuthError(value: AuthenticatedSession | NextResponse): value is NextResponse {
  return value instanceof NextResponse;
}
