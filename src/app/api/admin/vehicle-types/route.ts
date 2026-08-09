import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";

export async function GET() {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const types = await prisma.vehicleType.findMany({
    orderBy: { sort: "asc" },
  });
  return Response.json({ types });
}

export async function POST(request: Request) {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }

  let body: { name?: string; active?: boolean; sort?: number };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const name = body.name?.trim();
  if (!name) {
    return Response.json({ error: "Informe o nome do tipo de veículo" }, { status: 400 });
  }

  const existing = await prisma.vehicleType.findUnique({ where: { name } });
  if (existing) {
    return Response.json({ error: "Já existe um tipo de veículo com esse nome" }, { status: 409 });
  }

  const type = await prisma.vehicleType.create({
    data: {
      name,
      active: body.active ?? true,
      sort: body.sort ?? 0,
    },
  });

  return Response.json({ type }, { status: 201 });
}
