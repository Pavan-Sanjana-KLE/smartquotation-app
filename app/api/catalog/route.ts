import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CompanyType } from "@/generated-client";
import {
  fetchMRCatalogProducts,
  getMRCatalogProductsFromDefinitions,
} from "@/lib/templates/mr-catalog";
import { getAuthenticatedSession } from "@/lib/security/auth";
import { assignHsnCode } from "@/lib/hsn-codes";

export async function GET(request: Request) {
  const session = await getAuthenticatedSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const companyType = searchParams.get("companyType") as CompanyType;
  const query = searchParams.get("query") || "";
  const category = searchParams.get("category") || "";

  if (!companyType) {
    return NextResponse.json({ error: "companyType is required" }, { status: 400 });
  }

  try {
    if (companyType === "MR_SWIMMING_POOLS") {
      try {
        const products = await fetchMRCatalogProducts({ query, category });
        return NextResponse.json(products);
      } catch (dbError) {
        console.error("MR catalog DB fetch failed, using definitions:", dbError);
        const products = getMRCatalogProductsFromDefinitions({ query, category });
        return NextResponse.json(products);
      }
    }

    const products = await prisma.productCatalog.findMany({
      where: {
        companyType,
        AND: [
          category ? { category } : {},
          query ? {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { code: { contains: query, mode: "insensitive" } },
              { description: { contains: query, mode: "insensitive" } },
            ],
          } : {},
        ],
      },
      select: {
        id: true,
        companyType: true,
        category: true,
        code: true,
        name: true,
        description: true,
        unitPrice: true,
        unit: true,
        specifications: true,
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(
      products.map((product) => ({
        ...product,
        hsnCode: assignHsnCode({
          name: product.name,
          description: product.description,
          category: product.category,
          productId: product.id,
        }),
      })),
    );
  } catch (error) {
    console.error("Error fetching catalog:", error);
    return NextResponse.json({ error: "Failed to fetch catalog" }, { status: 500 });
  }
}
