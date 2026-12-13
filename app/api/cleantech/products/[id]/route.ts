import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { invalidateCleantechProductCache } from "@/lib/cleantech-products";
import { assignHsnCode } from "@/lib/hsn-codes";
import { assignKleanTechImage } from "@/lib/klean-tech-images";

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { name, description, category, defaultRate, hsnCode, imagePath, unit } = body;

    const product = await prisma.product.update({
      where: { id: params.id },
      data: {
        name,
        description,
        category,
        defaultRate: parseFloat(defaultRate.toString()),
        hsnCode: assignHsnCode({ hsnCode, name, description, category }),
        imagePath: assignKleanTechImage({ imagePath, name, description, category }),
        unit
      }
    });
    invalidateCleantechProductCache();
    return NextResponse.json(product);
  } catch (error: any) {
    console.error("PUT product failed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await prisma.product.delete({
      where: { id: params.id }
    });
    invalidateCleantechProductCache();
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
