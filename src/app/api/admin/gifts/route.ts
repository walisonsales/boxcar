import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";

export async function GET() {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const gifts = await prisma.gift.findMany({
    orderBy: { createdAt: "asc" },
  });
  return Response.json({ gifts });
}

export async function POST(request: Request) {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }

  let body: { name?: string; description?: string; active?: boolean };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const name = body.name?.trim();
  if (!name) {
    return Response.json({ error: "Informe o nome do brinde" }, { status: 400 });
  }

  const gift = await prisma.gift.create({
    data: {
      name,
      description: body.description?.trim() ?? "",
      active: body.active ?? true,
    },
  });

  return Response.json({ gift }, { status: 201 });
}