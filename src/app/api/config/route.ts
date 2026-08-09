import { prisma } from "@/lib/db";
import { getSiteConfig } from "@/lib/site";

export async function GET() {
  const [config, days] = await Promise.all([
    getSiteConfig(),
    prisma.workingDay.findMany({ orderBy: { dayOfWeek: "asc" } }),
  ]);
  return Response.json({ config, days });
}
