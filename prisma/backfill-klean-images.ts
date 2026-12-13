import "dotenv/config";
import { PrismaClient } from "../generated-client";
import {
  assignKleanTechImage,
  isKleanTechQuotation,
  quotationItemKleanTechImage,
} from "../lib/klean-tech-images";

const prisma = new PrismaClient();

async function updateGrouped(
  idsByPath: Map<string, string[]>,
  update: (imagePath: string, ids: string[]) => Promise<unknown>,
) {
  for (const [imagePath, ids] of idsByPath) {
    if (!ids.length) continue;
    await update(imagePath, ids);
  }
}

export async function backfillKleanTechImages() {
  const products = await prisma.product.findMany({
    where: {
      OR: [
        { category: { in: ["MACHINE", "SPARE"] } },
        { id: { startsWith: "kt-" } },
      ],
    },
    select: {
      id: true,
      name: true,
      description: true,
      category: true,
      imagePath: true,
      productCode: true,
    },
  });

  const idsByPath = new Map<string, string[]>();
  let productUpdates = 0;
  for (const product of products) {
    const next = assignKleanTechImage(product);
    if ((product.imagePath || "").trim() === next) continue;
    const ids = idsByPath.get(next) ?? [];
    ids.push(product.id);
    idsByPath.set(next, ids);
    productUpdates += 1;
  }

  await updateGrouped(idsByPath, (imagePath, ids) =>
    prisma.product.updateMany({
      where: { id: { in: ids } },
      data: { imagePath },
    }),
  );

  const quotations = await prisma.quotation.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      quoteNumber: true,
      projectSpecifications: true,
      items: {
        select: {
          id: true,
          description: true,
          category: true,
          imageUrl: true,
          productId: true,
          title: true,
        },
      },
    },
  });

  let itemUpdates = 0;
  for (const quotation of quotations) {
    if (!isKleanTechQuotation(quotation)) continue;
    for (const item of quotation.items) {
      const next = quotationItemKleanTechImage(item);
      if ((item.imageUrl || "").trim() === next) continue;
      await prisma.quotationItem.update({
        where: { id: item.id },
        data: { imageUrl: next },
      });
      itemUpdates += 1;
    }
  }

  const remaining = await prisma.product.count({
    where: {
      AND: [
        {
          OR: [
            { category: { in: ["MACHINE", "SPARE"] } },
            { id: { startsWith: "kt-" } },
          ],
        },
        {
          OR: [{ imagePath: null }, { imagePath: "" }],
        },
      ],
    },
  });

  console.log(
    JSON.stringify(
      {
        products: products.length,
        productUpdates,
        itemUpdates,
        remainingEmpty: remaining,
      },
      null,
      2,
    ),
  );
}

if (require.main === module) {
  backfillKleanTechImages()
    .then(() => prisma.$disconnect())
    .catch(async (error) => {
      console.error(error);
      await prisma.$disconnect();
      process.exit(1);
    });
}
