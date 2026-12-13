import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { getQuotationById } from "@/lib/data/quotations";
import { convertToWordsINR } from "@/lib/utils";
import { recalculateQuotationTotals } from "@/lib/security/totals";
import { jsonError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/audit";
import { invalidateActivityCache } from "@/lib/data/activity";
import { withQuotationItemHsn } from "@/lib/hsn-codes";
import { isKleanTechQuotation, withQuotationItemKleanTechImage } from "@/lib/klean-tech-images";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const quote = await getQuotationById(id);

  if (!quote) {
    return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
  }

  return NextResponse.json(quote);
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const data = await req.json();

  // 0. Verify all productIds exist
  const productIds = data.items.map((i: any) => i.productId).filter(Boolean) as string[];
  const validProducts = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true }
  });
  const validProductIds = new Set(validProducts.map(p => p.id));

  const totals = recalculateQuotationTotals(data.items as Array<Record<string, unknown>>, data.gstPercent);
  const kleanTech = isKleanTechQuotation({
    ...data,
    quoteNumber: data.quoteNumber,
  });
  const sanitizedItems = totals.items.map((item) => {
    const productId = typeof (item as { productId?: unknown }).productId === "string"
      ? String((item as { productId?: unknown }).productId)
      : null;
    const withHsn = withQuotationItemHsn({
      ...item,
      productId: productId && validProductIds.has(productId) ? productId : null,
    });
    return kleanTech ? withQuotationItemKleanTechImage(withHsn) : withHsn;
  });

  try {
    // 1. Update the quotation and customer in a transaction
    const updatedQuote = await prisma.$transaction(async (tx) => {
      // Find current quote to get customerId
      const current = await tx.quotation.findUnique({
        where: { id },
        select: { customerId: true },
      });

      if (!current) throw new Error("Quotation not found");

      const { subtotal, gstPercent, gstAmount, grandTotal } = totals;

      // Update Customer
      await tx.customer.update({
        where: { id: current.customerId },
        data: {
          name: data.customerName,
          address: data.customerAddress,
          phone: data.customerPhone,
          email: data.customerEmail,
        },
      });

      // Update Quotation
      const quote = await tx.quotation.update({
        where: { id },
        data: {
          quoteNumber: data.quoteNumber,
          title: data.title || "",
          date: new Date(data.date),
          gstPercent,
          grandTotal,
          subtotal,
          gstAmount,
          projectSpecifications: {
            ...(data.projectSpecifications as object),
            quotationType:
              (data.projectSpecifications as { quotationType?: string })?.quotationType
              ?? (data as { quotationType?: string }).quotationType
              ?? "MR_SWIMMING_POOLS",
          },
          amountInWords: convertToWordsINR(grandTotal),
          notes: data.notes,
          terms: data.terms,
          paymentTerms: data.paymentTerms,
          sections: (data.sections as any) || [],
          isDraft: data.isDraft ?? false,
          updatedAt: new Date(),
        },
      });

      // Delete existing items and recreate them
      // (This is simpler than trying to diff and update)
      await tx.quotationItem.deleteMany({ where: { quotationId: id } });

      await tx.quotationItem.createMany({
        data: sanitizedItems.map((item: any) => ({
          quotationId: id,
          section: item.section,
          serialNo: item.serialNo,
          category: item.category || "General",
          description: item.description,
          warranty: item.warranty || "",
          qty: Number(item.qty),
          unit: item.unit,
          rate: Number(item.rate),
          amount: Number(item.amount),
          imageUrl: item.imageUrl || null,
          imageText: item.imageText || null,
          productId: item.productId || null,
          variableValues: item.variableValues || {},
          isCustom: item.isCustom || false,
        })),
      });

      return quote;
    });

    invalidateActivityCache();
    await writeAudit({
      request: req,
      userId: session.userId,
      username: session.username,
      action: "quotation.updated",
      entity: "quotation",
      entityId: updatedQuote.id,
    });

    return NextResponse.json({ success: true, id: updatedQuote.id });
  } catch (error: unknown) {
    return jsonError(error, "Could not update quotation");
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    // Soft delete
    await prisma.quotation.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    invalidateActivityCache();
    await writeAudit({
      request: _req,
      userId: session.userId,
      username: session.username,
      action: "quotation.deleted",
      entity: "quotation",
      entityId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
