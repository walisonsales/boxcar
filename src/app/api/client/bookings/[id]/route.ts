import { prisma } from "@/lib/db";
import { getClientPhone } from "@/lib/client-auth";
import { todayLocal } from "@/lib/schedule";

interface Params {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, { params }: Params) {
  const phone = await getClientPhone();
  if (!phone) {
    return Response.json({ error: "Não autenticado" }, { status: 401 });
  }
  const { id } = await params;

  let body: { status?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  if (body.status !== "cancelled") {
    return Response.json({ error: "Ação inválida" }, { status: 400 });
  }

  const booking = await prisma.booking.findUnique({ where: { id } });
  if (!booking) {
    return Response.json({ error: "Reserva não encontrada" }, { status: 404 });
  }
  if (booking.clientPhone !== phone) {
    return Response.json({ error: "Esta reserva não pertence a este número" }, { status: 403 });
  }
  if (booking.status === "cancelled") {
    return Response.json({ error: "Reserva já cancelada" }, { status: 400 });
  }
  if (booking.date < todayLocal()) {
    return Response.json({ error: "Reservas passadas não podem ser canceladas" }, { status: 400 });
  }

  const updated = await prisma.booking.update({
    where: { id },
    data: { status: "cancelled" },
    include: { items: true },
  });

  return Response.json({ booking: updated });
}
