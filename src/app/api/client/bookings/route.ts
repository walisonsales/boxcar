import { prisma } from "@/lib/db";
import { getClientPhone } from "@/lib/client-auth";

export async function GET() {
  const phone = await getClientPhone();
  if (!phone) {
    return Response.json({ error: "Não autenticado" }, { status: 401 });
  }

  const bookings = await prisma.booking.findMany({
    where: { clientPhone: phone },
    include: { items: true },
    orderBy: [{ date: "desc" }, { startTime: "desc" }],
    take: 100,
  });

  return Response.json({ bookings });
}
