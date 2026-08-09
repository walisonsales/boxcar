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

  let body: { name?: string; active?: boolean; sort?: number };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const existing = await prisma.vehicleType.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "Tipo de veículo não encontrado" }, { status: 404 });
  }

  const name = body.name?.trim() ?? existing.name;
  if (name !== existing.name) {
    const conflict = await prisma.vehicleType.findUnique({ where: { name } });
    if (conflict) {
      return Response.json({ error: "Já existe um tipo de veículo com esse nome" }, { status: 409 });
    }
  }

  const type = await prisma.vehicleType.update({
    where: { id },
    data: {
      name,
      active: body.active ?? existing.active,
      sort: body.sort ?? existing.sort,
    },
  });

  return Response.json({ type });
}

export async function DELETE(_request: Request, { params }: Params) {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { id } = await params;

  const existing = await prisma.vehicleType.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "Tipo de veículo não encontrado" }, { status: 404 });
  }

  await prisma.vehicleType.delete({ where: { id } });
  return Response.json({ ok: true });
}
