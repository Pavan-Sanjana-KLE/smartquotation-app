import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { NextResponse } from "next/server";
import { assignHsnCode, withAssignedHsn } from "@/lib/hsn-codes";
import { assignKleanTechImage, isKleanTechCatalogProduct } from "@/lib/klean-tech-images";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id }
  });
  if (!product) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(
    withAssignedHsn({
      ...product,
      productId: product.id,
      imagePath: isKleanTechCatalogProduct(product)
        ? assignKleanTechImage({
            imagePath: product.imagePath,
            name: product.name,
            description: product.description,
            category: product.category,
            productId: product.id,
            id: product.id,
            productCode: product.productCode,
          })
        : product.imagePath,
    }),
  );
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const { name, description, category, defaultRate, unit, hsnCode, imagePath } = body;

    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(category !== undefined && { category }),
        ...(defaultRate !== undefined && { defaultRate: parseFloat(defaultRate.toString()) }),
        ...(unit !== undefined && { unit }),
        ...(hsnCode !== undefined && {
          hsnCode: assignHsnCode({
            hsnCode,
            name,
            description,
            category,
          }),
        }),
        ...(imagePath !== undefined && {
          imagePath: isKleanTechCatalogProduct({ category })
            ? assignKleanTechImage({ imagePath, name, description, category, id })
            : imagePath,
        }),
      }
    });

    return NextResponse.json(withAssignedHsn({ ...product, productId: product.id }));
  } catch (error: any) {
    console.error("PUT product failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    await prisma.product.delete({
      where: { id }
    });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("DELETE product failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
