import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { slugify } from "@/lib/format";

export async function GET() {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const services = await prisma.service.findMany({
    orderBy: { sort: "asc" },
  });
  return Response.json({ services });
}

export async function POST(request: Request) {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }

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

  const name = body.name?.trim();
  if (!name || !body.description?.trim() || !body.priceCents || !body.durationMinutes) {
    return Response.json({ error: "Campos obrigatórios incompletos" }, { status: 400 });
  }

  const slug = slugify(name);
  const existing = await prisma.service.findUnique({ where: { slug } });
  if (existing) {
    return Response.json(
      { error: "Já existe um serviço com esse nome" },
      { status: 409 },
    );
  }

  const service = await prisma.service.create({
    data: {
      name,
      slug,
      description: body.description.trim(),
      priceCents: body.priceCents,
      durationMinutes: body.durationMinutes,
      image: body.image?.trim() || null,
      featured: body.featured ?? false,
      active: body.active ?? true,
      sort: body.sort ?? 0,
    },
  });

  return Response.json({ service }, { status: 201 });
}
