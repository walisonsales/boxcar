import { prisma } from "@/lib/db";
import { requireSuperadminApi } from "@/lib/auth";

const FIELDS = [
  "businessName",
  "whatsapp",
  "instagram",
  "phone",
  "address",
  "hoursNote",
  "heroTitle",
  "heroSubtitle",
  "aboutTitle",
  "aboutText",
  "pixKey",
  "whatsappApiToken",
  "whatsappApiPhone",
  "pixWebhookSecret",
] as const;

export async function GET() {
  if (!(await requireSuperadminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const config = await prisma.siteConfig.findUnique({ where: { id: 1 } });
  return Response.json({ config });
}

export async function PUT(request: Request) {
  if (!(await requireSuperadminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const data: Record<string, string> = {};
  for (const field of FIELDS) {
    if (typeof body[field] === "string") {
      data[field] = body[field].trim();
    }
  }

  const config = await prisma.siteConfig.upsert({
    where: { id: 1 },
    update: data,
    create: { id: 1, ...data },
  });

  return Response.json({ config });
}
