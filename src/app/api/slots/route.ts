import { prisma } from "@/lib/db";
import { availableSlots } from "@/lib/schedule";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const serviceId = url.searchParams.get("serviceId");
  const serviceIdsParam = url.searchParams.get("serviceIds");
  const date = url.searchParams.get("date");

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return Response.json({ error: "Data inválida" }, { status: 400 });
  }

  let ids: string[] = [];
  if (serviceIdsParam) {
    ids = serviceIdsParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  } else if (serviceId) {
    ids = [serviceId];
  }

  if (ids.length === 0) {
    return Response.json(
      { error: "Informe ao menos um serviço" },
      { status: 400 },
    );
  }

  const services = await prisma.service.findMany({
    where: { id: { in: ids }, active: true },
  });

  if (services.length !== ids.length) {
    return Response.json(
      { error: "Um ou mais serviços não encontrados" },
      { status: 404 },
    );
  }

  const totalMinutes = services.reduce(
    (acc, s) => acc + s.durationMinutes,
    0,
  );

  const slots = await availableSlots(totalMinutes, date);
  return Response.json({ slots, totalMinutes });
}
