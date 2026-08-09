import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";

interface Params {
  params: Promise<{ phone: string }>;
}

export async function PUT(request: Request, { params }: Params) {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { phone } = await params;

  let body: {
    name?: string;
    address?: string;
    vehicleType?: string;
    vehicleInfo?: string;
    notes?: string;
  };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const client = await prisma.client.upsert({
    where: { phone },
    update: {
      name: body.name?.trim() || null,
      address: body.address?.trim() || null,
      vehicleType: body.vehicleType?.trim() || null,
      vehicleInfo: body.vehicleInfo?.trim() || null,
      notes: body.notes?.trim() || null,
    },
    create: {
      phone,
      name: body.name?.trim() || null,
      address: body.address?.trim() || null,
      vehicleType: body.vehicleType?.trim() || null,
      vehicleInfo: body.vehicleInfo?.trim() || null,
      notes: body.notes?.trim() || null,
    },
  });

  return Response.json({ client });
}
