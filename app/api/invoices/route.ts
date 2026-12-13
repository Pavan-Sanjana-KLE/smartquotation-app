import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { recalculateInvoiceTotals } from "@/lib/security/totals";
import { jsonError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/audit";
import { invalidateActivityCache } from "@/lib/data/activity";
import { assignHsnCode } from "@/lib/hsn-codes";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await req.json();
    const {
      invoiceNumber,
      invoiceDate,
      customerName,
      customerAddress1,
      customerAddress2,
      customerAddress3,
      customerCityPin,
      customerGST,
      customerMobile,
      items,
      cgstRate,
      sgstRate,
      roundOff,
      bankDetails,
      sectionHeadings,
      customSections,
      pdfMode,
      isDraft,
    } = data;

    const fullAddress = [customerAddress1, customerAddress2, customerAddress3, customerCityPin]
      .filter(Boolean)
      .join("\n");

    const itemsWithHsn = (Array.isArray(items) ? items : []).map((item: Record<string, unknown>) => ({
      ...item,
      hsn: assignHsnCode({
        hsnCode: String(item.hsn ?? item.hsnCode ?? ""),
        name: String(item.description ?? ""),
        description: String(item.description ?? ""),
        productId: typeof item.productId === "string" ? item.productId : null,
      }),
    }));

    const totals = recalculateInvoiceTotals({
      items: itemsWithHsn,
      cgstRate,
      sgstRate,
      roundOff,
    });

    const invoice = await prisma.invoice.upsert({
      where: { invoiceNumber: invoiceNumber.toString() },
      update: {
        invoiceDate: new Date(invoiceDate),
        customerName: customerName || "",
        customerAddress: fullAddress || "",
        customerGST: customerGST || "",
        customerMobile: customerMobile || "",
        items: totals.items,
        subTotal: totals.subTotal,
        cgstPercent: totals.cgstPercent,
        sgstPercent: totals.sgstPercent,
        cgstAmount: totals.cgstAmount,
        sgstAmount: totals.sgstAmount,
        roundOff: totals.roundOff,
        grandTotal: totals.grandTotal,
        amountInWords: totals.amountInWords,
        bankDetails: bankDetails || {},
        sectionHeadings: sectionHeadings || {},
        customSections: customSections || [],
        pdfMode: pdfMode || "STANDARD",
        isDraft: !!isDraft,
      },
      create: {
        invoiceNumber: invoiceNumber.toString(),
        invoiceDate: new Date(invoiceDate),
        customerName: customerName || "",
        customerAddress: fullAddress || "",
        customerGST: customerGST || "",
        customerMobile: customerMobile || "",
        items: totals.items,
        subTotal: totals.subTotal,
        cgstPercent: totals.cgstPercent,
        sgstPercent: totals.sgstPercent,
        cgstAmount: totals.cgstAmount,
        sgstAmount: totals.sgstAmount,
        roundOff: totals.roundOff,
        grandTotal: totals.grandTotal,
        amountInWords: totals.amountInWords,
        bankDetails: bankDetails || {},
        sectionHeadings: sectionHeadings || {},
        customSections: customSections || [],
        pdfMode: pdfMode || "STANDARD",
        isDraft: !!isDraft,
      },
    });

    invalidateActivityCache();
    await writeAudit({
      request: req,
      userId: session.userId,
      username: session.username,
      action: "invoice.saved",
      entity: "invoice",
      entityId: invoice.id,
      detail: invoice.invoiceNumber,
    });

    return NextResponse.json(invoice);
  } catch (error: unknown) {
    return jsonError(error, "Could not save invoice");
  }
}

export async function GET(req: Request) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search");

  try {
    const invoices = await prisma.invoice.findMany({
      where: search ? {
        OR: [
          { invoiceNumber: { contains: search, mode: "insensitive" } },
          { customerName: { contains: search, mode: "insensitive" } },
        ]
      } : {},
      select: {
        id: true,
        invoiceNumber: true,
        invoiceDate: true,
        customerName: true,
        grandTotal: true,
        roundOff: true,
        isDraft: true,
      },
      orderBy: { invoiceDate: "desc" },
    });

    return NextResponse.json(invoices);
  } catch (error) {
    console.error("Error fetching invoices:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
