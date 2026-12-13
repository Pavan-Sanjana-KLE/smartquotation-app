import { prisma } from "@/lib/prisma";
import {
  type ActivityFilter,
  type ActivityItem,
  filterActivities,
  mapInvoiceToActivity,
  mapQuotationToActivity,
} from "@/lib/activity";
import { createTtlCache } from "@/lib/ttl-cache";

type QuotationActivityRow = {
  id: string;
  quoteNumber: string;
  title: string;
  isDraft: boolean;
  createdAt: Date;
  date: Date;
  quotationType: string | null;
};

const activityCache = createTtlCache<ActivityItem[]>(20_000);

export function invalidateActivityCache() {
  activityCache.clear();
}

async function loadRecentActivity(options: {
  limit?: number;
  filter?: ActivityFilter;
}): Promise<ActivityItem[]> {
  const limit = Math.min(Math.max(options.limit ?? 20, 1), 100);
  const filter = options.filter ?? "all";

  const fetchQuotations = filter !== "invoices";
  const fetchInvoices = filter === "all" || filter === "invoices";

  const quotationTake =
    filter === "mr-quotations" ? Math.min(limit * 6, 120) : Math.min(limit * 2, 80);
  const invoiceTake = Math.min(limit * 2, 80);

  const [quotations, invoices] = await Promise.all([
    fetchQuotations
      ? prisma.$queryRaw<QuotationActivityRow[]>`
          SELECT id, "quoteNumber", title, "isDraft", "createdAt", date,
                 "projectSpecifications"->>'quotationType' AS "quotationType"
          FROM "Quotation"
          WHERE "deletedAt" IS NULL
          ORDER BY "createdAt" DESC
          LIMIT ${quotationTake}
        `
      : Promise.resolve([] as QuotationActivityRow[]),
    fetchInvoices
      ? prisma.invoice.findMany({
          select: {
            id: true,
            invoiceNumber: true,
            isDraft: true,
            createdAt: true,
            invoiceDate: true,
          },
          orderBy: { createdAt: "desc" },
          take: invoiceTake,
        })
      : Promise.resolve([]),
  ]);

  const items: ActivityItem[] = [
    ...quotations.map((q) =>
      mapQuotationToActivity({
        id: q.id,
        quoteNumber: q.quoteNumber,
        title: q.title,
        isDraft: q.isDraft,
        createdAt: q.createdAt.toISOString(),
        date: q.date.toISOString(),
        projectSpecifications: { quotationType: q.quotationType ?? undefined },
      }),
    ),
    ...invoices.map((i) =>
      mapInvoiceToActivity({
        ...i,
        createdAt: i.createdAt.toISOString(),
        invoiceDate: i.invoiceDate.toISOString(),
      }),
    ),
  ];

  return filterActivities(items, filter)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit);
}

export async function listRecentActivity(options: {
  limit?: number;
  filter?: ActivityFilter;
}): Promise<ActivityItem[]> {
  const limit = Math.min(Math.max(options.limit ?? 20, 1), 100);
  const filter = options.filter ?? "all";

  if (limit === 8 && filter === "all") {
    return activityCache.wrap(() => loadRecentActivity({ limit, filter }));
  }

  return loadRecentActivity({ limit, filter });
}
