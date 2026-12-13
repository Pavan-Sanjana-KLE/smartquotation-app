import { prisma } from "@/lib/prisma";
import type { QuotationWithRelations } from "@/types";

export async function getQuotationById(id: string): Promise<QuotationWithRelations | null> {
  return prisma.quotation.findFirst({
    where: { id, deletedAt: null },
    include: { customer: true, items: { orderBy: [{ section: "asc" }, { serialNo: "asc" }] } },
  });
}

export async function listQuotations(filters: {
  search?: string;
  from?: Date;
  to?: Date;
}) {
  const where: {
    deletedAt: null;
    OR?: object[];
    date?: { gte?: Date; lte?: Date };
  } = { deletedAt: null };

  if (filters.from || filters.to) {
    where.date = {};
    if (filters.from) where.date.gte = filters.from;
    if (filters.to) where.date.lte = filters.to;
  }

  if (filters.search?.trim()) {
    const q = filters.search.trim();
    where.OR = [
      { quoteNumber: { contains: q, mode: "insensitive" } },
      { title: { contains: q, mode: "insensitive" } },
      { customer: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  const results = await prisma.quotation.findMany({
    where,
    select: {
      id: true,
      quoteNumber: true,
      title: true,
      date: true,
      grandTotal: true,
      isDraft: true,
      projectSpecifications: true,
      customer: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return results;
}

export async function quotationNumberExists(quoteNumber: string, excludeId?: string) {
  const existing = await prisma.quotation.findFirst({
    where: {
      deletedAt: null,
      quoteNumber,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });
  return Boolean(existing);
}

export async function dashboardStats() {
  const [totalQuotations, revenueAgg, recent] = await Promise.all([
    prisma.quotation.count({ where: { deletedAt: null } }),
    prisma.quotation.aggregate({
      where: { deletedAt: null },
      _sum: { grandTotal: true },
    }),
    prisma.quotation.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      take: 6,
      select: {
        id: true,
        quoteNumber: true,
        title: true,
        grandTotal: true,
        date: true,
        customer: {
          select: { name: true }
        }
      },
    }),
  ]);

  return {
    totalQuotations,
    totalRevenue: Number(revenueAgg._sum.grandTotal ?? 0),
    recent,
  };
}
