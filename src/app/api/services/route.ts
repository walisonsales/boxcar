import { prisma } from "@/lib/db";

export async function GET() {
  const services = await prisma.service.findMany({
    where: { active: true },
    orderBy: { sort: "asc" },
  });
  return Response.json({ services });
}
