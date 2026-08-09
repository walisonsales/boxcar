import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";

export async function GET() {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const days = await prisma.workingDay.findMany({ orderBy: { dayOfWeek: "asc" } });
  return Response.json({ days });
}

export async function PUT(request: Request) {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }

  let body: {
    days?: Array<{
      dayOfWeek: number;
      enabled: boolean;
      morningStart: string;
      morningEnd: string;
      afternoonStart: string;
      afternoonEnd: string;
      startIncrementMinutes: number;
      fullDayMinutes: number;
      enabledSlots: string;
    }>;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  if (!Array.isArray(body.days) || body.days.length === 0) {
    return Response.json({ error: "Nenhum dia enviado" }, { status: 400 });
  }

  for (const d of body.days) {
    await prisma.workingDay.upsert({
      where: { dayOfWeek: d.dayOfWeek },
      update: {
        enabled: d.enabled,
        morningStart: d.morningStart,
        morningEnd: d.morningEnd,
        afternoonStart: d.afternoonStart,
        afternoonEnd: d.afternoonEnd,
        startIncrementMinutes: d.startIncrementMinutes,
        fullDayMinutes: d.fullDayMinutes,
        enabledSlots: d.enabledSlots,
      },
      create: { ...d, dayOfWeek: d.dayOfWeek },
    });
  }

  return Response.json({ ok: true });
}
