import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { writeAudit } from "@/lib/audit";
import { invalidateActivityCache } from "@/lib/data/activity";
import { assignHsnCode } from "@/lib/hsn-codes";

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: params.id },
    });

    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const items = Array.isArray(invoice.items)
      ? (invoice.items as Array<Record<string, unknown>>).map((item) => ({
          ...item,
          hsn: assignHsnCode({
            hsnCode: String(item.hsn ?? item.hsnCode ?? ""),
            name: String(item.description ?? ""),
            description: String(item.description ?? ""),
            productId: typeof item.productId === "string" ? item.productId : null,
          }),
        }))
      : invoice.items;

    return NextResponse.json({ ...invoice, items });
  } catch (error) {
    console.error("Error fetching invoice:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await prisma.invoice.delete({
      where: { id: params.id },
    });

    invalidateActivityCache();
    await writeAudit({
      request: req,
      userId: session.userId,
      username: session.username,
      action: "invoice.deleted",
      entity: "invoice",
      entityId: params.id,
    });

    return NextResponse.json({ message: "Invoice deleted successfully" });
  } catch (error) {
    console.error("Error deleting invoice:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
