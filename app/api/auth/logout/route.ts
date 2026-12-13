import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { writeAudit } from "@/lib/audit";

export async function POST(request: Request) {
  const session = await getSession();
  await writeAudit({
    request,
    userId: session.userId,
    username: session.username,
    action: "auth.logout",
  });
  session.destroy();
  return NextResponse.json({ success: true });
}
