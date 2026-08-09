import { prisma } from "@/lib/db";

export async function GET() {
  const types = await prisma.vehicleType.findMany({
    where: { active: true },
    orderBy: { sort: "asc" },
  });
  return Response.json({ types });
}
