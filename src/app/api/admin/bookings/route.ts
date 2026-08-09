import { prisma } from "@/lib/db";
import { requireSuperadminApi } from "@/lib/auth";

export async function GET(request: Request) {
  if (!(await requireSuperadminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }

  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const date = url.searchParams.get("date");

  const bookings = await prisma.booking.findMany({
    where: {
      ...(status && status !== "all" ? { status } : {}),
      ...(date ? { date } : {}),
    },
    include: { items: true },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
    take: 300,
  });

  return Response.json({ bookings });
}
