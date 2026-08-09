import { prisma } from "@/lib/db";
import { requireSuperadminApi } from "@/lib/auth";

interface Params {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, { params }: Params) {
  if (!(await requireSuperadminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { id } = await params;

  let body: { status?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const valid = ["pending", "confirmed", "cancelled"];
  if (!body.status || !valid.includes(body.status)) {
    return Response.json({ error: "Status inválido" }, { status: 400 });
  }

  const existing = await prisma.booking.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "Reserva não encontrada" }, { status: 404 });
  }

  const booking = await prisma.booking.update({
    where: { id },
    data: { status: body.status },
  });

  return Response.json({ booking });
}
