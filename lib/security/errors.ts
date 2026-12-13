import { NextResponse } from "next/server";

export function publicErrorMessage(error: unknown, fallback = "Request failed"): string {
  if (process.env.NODE_ENV !== "production" && error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export function jsonError(error: unknown, fallback = "Request failed", status = 500) {
  console.error(fallback, error);
  return NextResponse.json({ error: publicErrorMessage(error, fallback) }, { status });
}
