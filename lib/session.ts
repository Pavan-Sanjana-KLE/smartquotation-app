import { getIronSession, type IronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { getSessionSecret, SESSION_MAX_AGE_SECONDS } from "@/lib/security/config";

export type SessionData = {
  userId?: string;
  username?: string;
  email?: string;
  role?: string;
  mustChangePassword?: boolean;
  hasPassword?: boolean;
  googleLinked?: boolean;
  isLoggedIn: boolean;
};

export const sessionOptions: SessionOptions = {
  password: getSessionSecret(),
  cookieName: "smartquotation_session",
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: "/",
  },
};

export async function getSession(): Promise<IronSession<SessionData>> {
  return getIronSession<SessionData>(await cookies(), sessionOptions);
}

export async function requireUser(): Promise<{ userId: string; username: string }> {
  const session = await getSession();
  if (!session.isLoggedIn || !session.username || !session.userId) {
    throw new Error("Unauthorized");
  }
  return { userId: session.userId, username: session.username };
}
