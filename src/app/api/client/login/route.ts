import { createClientSession, getClientPhone } from "@/lib/client-auth";
import { normalizePhone } from "@/lib/format";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  let body: { phone?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const phone = normalizePhone(body.phone ?? "");
  if (phone.length < 10) {
    return Response.json(
      { error: "Informe um número válido com DDD. Ex.: (68) 99999-9999" },
      { status: 400 },
    );
  }

  await prisma.client.upsert({
    where: { phone },
    update: {},
    create: { phone },
  });

  await createClientSession(phone);
  return Response.json({ ok: true });
}

export async function GET() {
  const phone = await getClientPhone();
  return Response.json({ logged: !!phone });
}
