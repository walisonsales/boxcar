import { prisma } from "@/lib/db";
import { getSiteConfig } from "@/lib/site";

/**
 * Webhook para confirmação real de PIX (a configurar depois).
 * Qualquer provedor de pagamento deve enviar POST com:
 *   { secret, bookingId, paymentId, status }
 * onde "secret" é o pixWebhookSecret cadastrado em Configurações.
 * status "paid"/"approved" marca a reserva como confirmada com pagamento.
 */
export async function POST(request: Request) {
  const config = await getSiteConfig();
  if (!config.pixWebhookSecret) {
    return Response.json(
      { error: "Webhook de pagamento não configurado" },
      { status: 503 },
    );
  }

  let body: {
    secret?: string;
    bookingId?: string;
    paymentId?: string;
    status?: string;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  if (body.secret !== config.pixWebhookSecret) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }

  if (!body.bookingId) {
    return Response.json({ error: "bookingId ausente" }, { status: 400 });
  }

  const booking = await prisma.booking.findUnique({
    where: { id: body.bookingId },
  });
  if (!booking) {
    return Response.json({ error: "Reserva não encontrada" }, { status: 404 });
  }

  const paid = ["paid", "approved", "pago", "pagamento-confirmado"].includes(
    (body.status ?? "").toLowerCase(),
  );

  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: {
      paymentId: body.paymentId?.trim() || booking.paymentId,
      ...(paid
        ? { status: "confirmed", paidAt: new Date() }
        : { paidAt: null }),
    },
  });

  return Response.json({ ok: true, booking: updated });
}