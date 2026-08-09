import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { slugify } from "@/lib/format";

interface Params {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, { params }: Params) {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { id } = await params;

  let body: {
    name?: string;
    description?: string;
    priceCents?: number;
    durationMinutes?: number;
    image?: string;
    featured?: boolean;
    active?: boolean;
    sort?: number;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const existing = await prisma.service.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "Serviço não encontrado" }, { status: 404 });
  }

  const name = body.name?.trim() ?? existing.name;
  const slug = slugify(name);
  const conflict = await prisma.service.findFirst({
    where: { slug, id: { not: id } },
  });
  if (conflict) {
    return Response.json(
      { error: "Já existe um serviço com esse nome" },
      { status: 409 },
    );
  }

  const service = await prisma.service.update({
    where: { id },
    data: {
      name,
      slug,
      description: body.description?.trim() ?? existing.description,
      priceCents: body.priceCents ?? existing.priceCents,
      durationMinutes: body.durationMinutes ?? existing.durationMinutes,
      image: body.image !== undefined ? body.image?.trim() || null : existing.image,
      featured: body.featured ?? existing.featured,
      active: body.active ?? existing.active,
      sort: body.sort ?? existing.sort,
    },
  });

  return Response.json({ service });
}

export async function DELETE(_request: Request, { params }: Params) {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { id } = await params;

  const existing = await prisma.service.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "Serviço não encontrado" }, { status: 404 });
  }

  const bookingItems = await prisma.bookingItem.count({
    where: { serviceId: id },
  });
  if (bookingItems > 0) {
    return Response.json(
      { error: "Este serviço está em reservas existentes. Desative-o em vez de excluir." },
      { status: 400 },
    );
  }
  await prisma.service.delete({ where: { id } });

  return Response.json({ ok: true });
}
