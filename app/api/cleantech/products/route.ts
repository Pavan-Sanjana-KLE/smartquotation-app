import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { invalidateCleantechProductCache, listCleantechProducts } from "@/lib/cleantech-products";
import { assignHsnCode } from "@/lib/hsn-codes";
import { assignKleanTechImage } from "@/lib/klean-tech-images";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const all = searchParams.get("all") === "1";
    const limit = parseInt(searchParams.get("limit") || "50", 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);
    const payload = await listCleantechProducts({ all, limit, offset });

    return NextResponse.json(payload, {
      headers: { "Cache-Control": "private, max-age=15" },
    });
  } catch (error: unknown) {
    console.error("GET products failed:", error);
    const message = error instanceof Error ? error.message : "Could not load products";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { prisma } = await import("@/lib/prisma");
    const body = await request.json();

    if (Array.isArray(body)) {
      const products = await prisma.product.createMany({
        data: body.map((p) => ({
          name: p.name,
          description: p.description,
          category: p.category,
          defaultRate: parseFloat(p.defaultRate.toString()),
          hsnCode: assignHsnCode({
            hsnCode: p.hsnCode,
            name: p.name,
            description: p.description,
            category: p.category,
          }),
          imagePath: assignKleanTechImage({
            imagePath: p.imagePath,
            name: p.name,
            description: p.description,
            category: p.category,
          }),
          unit: p.unit || "Nos",
        })),
      });
      invalidateCleantechProductCache();
      return NextResponse.json({ count: products.count });
    }

    const { name, description, category, defaultRate, hsnCode, imagePath, unit } = body;

    if (!name || !description || !category || !defaultRate) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const product = await prisma.product.create({
      data: {
        name,
        description,
        category,
        defaultRate: parseFloat(defaultRate.toString()),
        hsnCode: assignHsnCode({ hsnCode, name, description, category }),
        imagePath: assignKleanTechImage({ imagePath, name, description, category }),
        unit: unit || "Nos",
      },
    });
    invalidateCleantechProductCache();
    return NextResponse.json(product);
  } catch (error: unknown) {
    console.error("POST products failed:", error);
    const message = error instanceof Error ? error.message : "Could not save product";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
