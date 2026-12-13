import { prisma } from "@/lib/prisma";
import { assignHsnCode } from "@/lib/hsn-codes";
import { assignKleanTechImage } from "@/lib/klean-tech-images";
import { createTtlCache } from "@/lib/ttl-cache";

export type CleantechProduct = {
  id: string;
  name: string;
  description: string;
  category: string;
  defaultRate: number;
  imagePath: string | null;
  hsnCode: string | null;
  unit: string;
  productCode: string | null;
};

type CatalogPayload = {
  products: CleantechProduct[];
  total: number;
};

const cache = createTtlCache<CatalogPayload>(60_000);

const PRODUCT_SELECT = {
  id: true,
  name: true,
  description: true,
  category: true,
  defaultRate: true,
  imagePath: true,
  hsnCode: true,
  unit: true,
  productCode: true,
} as const;

function toProduct(row: {
  id: string;
  name: string;
  description: string;
  category: string;
  defaultRate: { toString(): string } | number;
  imagePath: string | null;
  hsnCode: string | null;
  unit: string;
  productCode: string | null;
}): CleantechProduct {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    category: row.category,
    defaultRate: Number(row.defaultRate),
    imagePath: assignKleanTechImage({
      imagePath: row.imagePath,
      name: row.name,
      description: row.description,
      category: row.category,
      productId: row.id,
      id: row.id,
      productCode: row.productCode,
    }),
    hsnCode: assignHsnCode({
      hsnCode: row.hsnCode,
      name: row.name,
      description: row.description,
      category: row.category,
      productId: row.id,
    }),
    unit: row.unit,
    productCode: row.productCode,
  };
}

export function invalidateCleantechProductCache() {
  cache.clear();
}

export async function listCleantechProducts(options?: {
  limit?: number;
  offset?: number;
  all?: boolean;
}): Promise<CatalogPayload> {
  const all = Boolean(options?.all);
  if (all) {
    return cache.wrap(async () => {
      const where = { category: { in: ["MACHINE", "SPARE"] } };
      const rows = await prisma.product.findMany({
        where,
        select: PRODUCT_SELECT,
        orderBy: [{ category: "asc" }, { name: "asc" }],
      });
      const products = rows.map(toProduct);
      return { products, total: products.length };
    });
  }

  const limit = Math.min(Math.max(options?.limit ?? 50, 1), 500);
  const offset = Math.max(options?.offset ?? 0, 0);
  const where = { category: { in: ["MACHINE", "SPARE"] } };

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: PRODUCT_SELECT,
      orderBy: [{ category: "asc" }, { name: "asc" }],
      take: limit,
      skip: offset,
    }),
    prisma.product.count({ where }),
  ]);

  return { products: rows.map(toProduct), total };
}
