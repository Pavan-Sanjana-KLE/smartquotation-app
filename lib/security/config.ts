const DEV_FALLBACK_SECRET = "dev-only-unsafe-change-me-in-production-use-32-chars";

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim() ?? "";

  if (secret.length >= 32 && secret !== DEV_FALLBACK_SECRET) {
    return secret;
  }

  if (isProduction()) {
    throw new Error(
      "SESSION_SECRET must be a unique value of at least 32 characters in production.",
    );
  }

  return secret.length >= 32 ? secret : DEV_FALLBACK_SECRET;
}

export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8;
export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_LOCK_MINUTES = 15;
export const LOGIN_RATE_LIMIT = 10;
export const LOGIN_RATE_WINDOW_MS = 15 * 60 * 1000;
