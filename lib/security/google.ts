import { OAuth2Client } from "google-auth-library";
import { isProduction } from "@/lib/security/config";

let googleClient: OAuth2Client | null = null;
let googleClientId = "";

function getGoogleClient(): OAuth2Client {
  const clientId = getGoogleClientId();
  if (!googleClient || googleClientId !== clientId) {
    googleClient = new OAuth2Client(clientId);
    googleClientId = clientId;
  }
  return googleClient;
}

export function getGoogleClientId(): string {
  return (
    process.env.GOOGLE_CLIENT_ID?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ||
    ""
  );
}

export function getGoogleAllowedEmails(): string[] {
  return (process.env.GOOGLE_ALLOWED_EMAILS || "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

export function isGoogleLoginConfigured(): boolean {
  return Boolean(getGoogleClientId());
}

export function isGoogleEmailAllowed(email: string): boolean {
  const allowed = getGoogleAllowedEmails();
  const normalized = email.trim().toLowerCase();
  if (allowed.length === 0) {
    return !isProduction();
  }
  return allowed.includes(normalized);
}

export async function verifyGoogleIdToken(idToken: string) {
  const clientId = getGoogleClientId();
  if (!clientId) {
    throw new Error("Google login is not configured.");
  }

  const ticket = await getGoogleClient().verifyIdToken({
    idToken,
    audience: clientId,
  });
  const payload = ticket.getPayload();
  if (!payload?.email || !payload.sub) {
    throw new Error("Google account did not return an email.");
  }
  if (payload.email_verified === false) {
    throw new Error("Google email is not verified.");
  }

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name || payload.email,
  };
}
