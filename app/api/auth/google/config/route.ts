import { NextResponse } from "next/server";
import { getGoogleClientId, isGoogleLoginConfigured } from "@/lib/security/google";

export async function GET() {
  return NextResponse.json({
    enabled: isGoogleLoginConfigured(),
    clientId: isGoogleLoginConfigured() ? getGoogleClientId() : null,
  });
}
