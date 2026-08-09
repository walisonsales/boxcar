import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";

interface Params {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, { params }: Params) {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { id } = await params;

  let body: { name?: string; description?: string; active?: boolean };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const existing = await prisma.gift.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "Brinde não encontrado" }, { status: 404 });
  }

  const gift = await prisma.gift.update({
    where: { id },
    data: {
      name: body.name?.trim() || existing.name,
      description: body.description !== undefined ? body.description.trim() : existing.description,
      active: body.active ?? existing.active,
    },
  });

  return Response.json({ gift });
}

export async function DELETE(_request: Request, { params }: Params) {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { id } = await params;

  await prisma.referral.updateMany({
    where: { giftId: id },
    data: { giftId: null },
  });

  await prisma.gift.delete({ where: { id } });

  return Response.json({ ok: true });
}