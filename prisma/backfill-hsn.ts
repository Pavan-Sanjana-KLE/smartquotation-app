import "dotenv/config";
import { PrismaClient } from "../generated-client";
import { assignHsnCode, quotationItemHsn } from "../lib/hsn-codes";

const prisma = new PrismaClient();

async function updateGrouped(
  idsByHsn: Map<string, string[]>,
  update: (hsnCode: string, ids: string[]) => Promise<unknown>,
) {
  for (const [hsnCode, ids] of idsByHsn) {
    if (!ids.length) continue;
    await update(hsnCode, ids);
  }
}

async function backfillProducts() {
  const products = await prisma.product.findMany({
    select: {
      id: true,
      name: true,
      description: true,
      category: true,
      hsnCode: true,
    },
  });

  const idsByHsn = new Map<string, string[]>();
  let updated = 0;
  for (const product of products) {
    const next = assignHsnCode(product);
    if ((product.hsnCode || "").trim() === next) continue;
    const ids = idsByHsn.get(next) ?? [];
    ids.push(product.id);
    idsByHsn.set(next, ids);
    updated += 1;
  }

  await updateGrouped(idsByHsn, (hsnCode, ids) =>
    prisma.product.updateMany({
      where: { id: { in: ids } },
      data: { hsnCode },
    }),
  );
  console.log(`Products updated: ${updated}/${products.length}`);
}

async function backfillInvoiceProducts() {
  const products = await prisma.invoiceProduct.findMany({
    select: { id: true, name: true, description: true, type: true, hsnCode: true },
  });

  const idsByHsn = new Map<string, string[]>();
  let updated = 0;
  for (const product of products) {
    const next = assignHsnCode({
      hsnCode: product.hsnCode,
      name: product.name,
      description: product.description,
      type: product.type,
      category: product.type,
    });
    if ((product.hsnCode || "").trim() === next) continue;
    const ids = idsByHsn.get(next) ?? [];
    ids.push(product.id);
    idsByHsn.set(next, ids);
    updated += 1;
  }

  await updateGrouped(idsByHsn, (hsnCode, ids) =>
    prisma.invoiceProduct.updateMany({
      where: { id: { in: ids } },
      data: { hsnCode },
    }),
  );
  console.log(`Invoice products updated: ${updated}/${products.length}`);
}

async function backfillQuotationItems() {
  const items = await prisma.quotationItem.findMany({
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      productId: true,
      variableValues: true,
      product: { select: { hsnCode: true, name: true, category: true } },
    },
  });

  let updated = 0;
  for (const item of items) {
    const vars = (item.variableValues ?? {}) as Record<string, unknown>;
    const current = typeof vars.hsnCode === "string" ? vars.hsnCode.trim() : "";
    const next = quotationItemHsn({
      title: item.title,
      description: item.description,
      category: item.category || item.product?.category,
      productId: item.productId,
      variableValues: vars,
      hsnCode: current || item.product?.hsnCode,
    });
    if (current === next) continue;
    await prisma.quotationItem.update({
      where: { id: item.id },
      data: { variableValues: { ...vars, hsnCode: next } },
    });
    updated += 1;
  }
  console.log(`Quotation items updated: ${updated}/${items.length}`);
}

async function backfillInvoices() {
  const invoices = await prisma.invoice.findMany({
    select: { id: true, items: true },
  });

  let updated = 0;
  for (const invoice of invoices) {
    const items = Array.isArray(invoice.items) ? (invoice.items as Array<Record<string, unknown>>) : [];
    let changed = false;
    const nextItems = items.map((item) => {
      const current = String(item.hsn ?? "").trim();
      const next = assignHsnCode({
        hsnCode: current,
        name: String(item.description ?? ""),
        description: String(item.description ?? ""),
        productId: typeof item.productId === "string" ? item.productId : null,
      });
      if (current === next) return item;
      changed = true;
      return { ...item, hsn: next };
    });
    if (!changed) continue;
    await prisma.invoice.update({
      where: { id: invoice.id },
      data: { items: nextItems as object[] },
    });
    updated += 1;
  }
  console.log(`Invoices updated: ${updated}/${invoices.length}`);
}

export async function backfillHsnCodes() {
  await backfillProducts();
  await backfillInvoiceProducts();
  await backfillQuotationItems();
  await backfillInvoices();
}

if (require.main === module) {
  backfillHsnCodes()
    .then(() => prisma.$disconnect())
    .catch(async (error) => {
      console.error(error);
      await prisma.$disconnect();
      process.exit(1);
    });
}
