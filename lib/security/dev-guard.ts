import { NextResponse } from "next/server";
import { notFound } from "next/navigation";
import { isProduction } from "@/lib/security/config";

export function assertDevRouteEnabled(): NextResponse | null {
  if (isProduction()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return null;
}

export function assertDevPageEnabled(): void {
  if (isProduction()) {
    notFound();
  }
}
