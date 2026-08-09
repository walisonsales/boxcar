import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";
import { getSiteConfig } from "@/lib/site";

export async function GET() {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }

  const [config, gifts, referrals] = await Promise.all([
    getSiteConfig(),
    prisma.gift.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.referral.findMany({
      include: {
        booking: { include: { items: true } },
        gift: true,
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
  ]);

  const data = referrals.map((r) => ({
    id: r.id,
    referrerPhone: r.referrerPhone,
    clientPhone: r.clientPhone,
    clientName: r.booking?.clientName ?? "",
    bookingDate: r.booking ? `${r.booking.date} ${r.booking.startTime}` : "",
    bookingTotalCents: r.booking
      ? r.booking.items.reduce((a, i) => a + i.priceCents, 0)
      : 0,
    status: r.status,
    giftId: r.giftId,
    giftName: r.gift?.name ?? "",
    createdAt: r.createdAt,
  }));

  return Response.json({ enabled: config.referralEnabled, gifts, referrals: data });
}

/** Ativa/desativa o programa de indicação: body { enabled: boolean } */
export async function PUT(request: Request) {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }

  let body: { enabled?: boolean };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  if (typeof body.enabled !== "boolean") {
    return Response.json({ error: "Parâmetro enabled inválido" }, { status: 400 });
  }

  const config = await prisma.siteConfig.upsert({
    where: { id: 1 },
    update: { referralEnabled: body.enabled },
    create: { id: 1, referralEnabled: body.enabled },
  });

  return Response.json({ referralEnabled: config.referralEnabled });
}

/** Entrega um brinde para uma indicação. body { id, giftId } */
export async function POST(request: Request) {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }

  let body: { id?: string; giftId?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  if (!body.id || !body.giftId) {
    return Response.json(
      { error: "Informe a indicação e o brinde" },
      { status: 400 },
    );
  }

  const [referral, gift] = await Promise.all([
    prisma.referral.findUnique({ where: { id: body.id } }),
    prisma.gift.findUnique({ where: { id: body.giftId } }),
  ]);

  if (!referral) {
    return Response.json({ error: "Indicação não encontrada" }, { status: 404 });
  }
  if (!gift || !gift.active) {
    return Response.json({ error: "Brinde não encontrado ou inativo" }, { status: 404 });
  }

  const updated = await prisma.referral.update({
    where: { id: referral.id },
    data: {
      giftId: gift.id,
      status: "rewarded",
      rewardedAt: new Date(),
    },
  });

  return Response.json({ referral: updated });
}