import { prisma } from "@/lib/db";
import { getClientPhone } from "@/lib/client-auth";
import { getSiteConfig } from "@/lib/site";

export async function GET() {
  const phone = await getClientPhone();
  if (!phone) {
    return Response.json({ error: "Não autenticado" }, { status: 401 });
  }

  const [config, referrals] = await Promise.all([
    getSiteConfig(),
    prisma.referral.findMany({
      where: { referrerPhone: phone },
      include: { gift: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const data = referrals.map((r) => ({
    id: r.id,
    clientPhone: r.clientPhone,
    status: r.status,
    giftName: r.gift?.name ?? "",
    createdAt: r.createdAt,
  }));

  return Response.json({
    enabled: config.referralEnabled,
    referrals: data,
  });
}