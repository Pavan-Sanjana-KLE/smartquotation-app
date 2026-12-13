import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { QuotationFormValues } from "@/types";
import { listQuotations, quotationNumberExists } from "@/lib/data/quotations";
import { recalculateQuotationTotals } from "@/lib/security/totals";
import { jsonError } from "@/lib/security/errors";
import { writeAudit } from "@/lib/audit";
import { invalidateActivityCache } from "@/lib/data/activity";
import { withQuotationItemHsn } from "@/lib/hsn-codes";
import { isKleanTechQuotation, withQuotationItemKleanTechImage } from "@/lib/klean-tech-images";

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || undefined;

    if (searchParams.get("exists") === "1") {
      const quoteNumber = (search || "").trim();
      if (!quoteNumber) {
        return NextResponse.json({ exists: false });
      }
      const exists = await quotationNumberExists(quoteNumber, searchParams.get("excludeId") || undefined);
      return NextResponse.json({ exists });
    }

    const quotations = await listQuotations({ search });
    
    return NextResponse.json(quotations || []);
  } catch (error: unknown) {
    return jsonError(error, "Could not load quotations");
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session.isLoggedIn) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const data: QuotationFormValues = await req.json();
    const productIds = (data.items || []).map((i) => i.productId).filter(Boolean) as string[];

    const [existing, validProducts] = await Promise.all([
      prisma.quotation.findUnique({
        where: { quoteNumber: data.quoteNumber },
        select: { id: true, customerId: true },
      }),
      productIds.length
        ? prisma.product.findMany({
            where: { id: { in: productIds } },
            select: { id: true },
          })
        : Promise.resolve([]),
    ]);

    let customerId: string;
    if (existing) {
      await prisma.customer.update({
        where: { id: existing.customerId },
        data: {
          name: data.customerName,
          address: data.customerAddress,
          phone: data.customerPhone || null,
          email: data.customerEmail || null,
        },
      });
      customerId = existing.customerId;
    } else {
      const customer = await prisma.customer.create({
        data: {
          name: data.customerName,
          address: data.customerAddress,
          phone: data.customerPhone || null,
          email: data.customerEmail || null,
        },
      });
      customerId = customer.id;
    }

    const totals = recalculateQuotationTotals(data.items as Array<Record<string, unknown>>, data.gstPercent);
    const { subtotal, gstPercent, gstAmount, grandTotal, amountInWords } = totals;
    data.items = totals.items as typeof data.items;

    const validProductIds = new Set(validProducts.map((p) => p.id));

    const kleanTech = isKleanTechQuotation(data as unknown as Record<string, unknown>);
    const sanitizedItems = data.items.map(item => {
      const withHsn = withQuotationItemHsn({
        ...item,
        productId: item.productId && validProductIds.has(item.productId) ? item.productId : null
      });
      return kleanTech ? withQuotationItemKleanTechImage(withHsn) : withHsn;
    });

    // Upsert quotation based on quoteNumber
    const quotation = await prisma.quotation.upsert({
      where: { quoteNumber: data.quoteNumber },
      create: {
        quoteNumber: data.quoteNumber,
        title: data.title || "",
        customerId: customerId,
        date: new Date(data.date),
        gstPercent: gstPercent,
        subtotal: subtotal,
        gstAmount: gstAmount,
        grandTotal: grandTotal,
        amountInWords: amountInWords,
        notes: data.notes || "",
        terms: data.terms || "",
        paymentTerms: data.paymentTerms || "",
        isDraft: data.isDraft ?? false,
        projectSpecifications: {
          ...(data.projectSpecifications as any),
          quotationType: (data as any).quotationType || "MR_SWIMMING_POOLS",
        },
        sections: (data.sections as any) || [],
        items: {
          create: sanitizedItems.map((item) => ({
            section: item.section,
            serialNo: item.serialNo,
            category: item.category || "General",
            description: item.description,
            warranty: item.warranty || "",
            qty: item.qty,
            unit: item.unit,
            rate: item.rate,
            amount: item.amount,
            imageUrl: item.imageUrl || null,
            productId: item.productId || null,
            variableValues: item.variableValues || {},
            isCustom: item.isCustom || false,
          })),
        },
      },
      update: {
        title: data.title || "",
        date: new Date(data.date),
        gstPercent: gstPercent,
        subtotal: subtotal,
        gstAmount: gstAmount,
        grandTotal: grandTotal,
        amountInWords: amountInWords,
        notes: data.notes || "",
        terms: data.terms || "",
        paymentTerms: data.paymentTerms || "",
        isDraft: data.isDraft ?? false,
        projectSpecifications: data.projectSpecifications as any,
        sections: (data.sections as any) || [],
        items: {
          deleteMany: {},
          create: sanitizedItems.map((item) => ({
            section: item.section,
            serialNo: item.serialNo,
            category: item.category || "General",
            description: item.description,
            warranty: item.warranty || "",
            qty: item.qty,
            unit: item.unit,
            rate: item.rate,
            amount: item.amount,
            imageUrl: item.imageUrl || null,
            productId: item.productId || null,
            variableValues: item.variableValues || {},
            isCustom: item.isCustom || false,
          })),
        },
      }
    });

    invalidateActivityCache();
    await writeAudit({
      request: req,
      userId: session.userId,
      username: session.username,
      action: existing ? "quotation.updated" : "quotation.created",
      entity: "quotation",
      entityId: quotation.id,
      detail: data.quoteNumber,
    });

    return NextResponse.json({ success: true, id: quotation.id });
  } catch (error: unknown) {
    return jsonError(error, "Could not save quotation");
  }
}

