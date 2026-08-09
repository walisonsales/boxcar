import { prisma } from "@/lib/db";
import { requireAdminApi } from "@/lib/auth";

const DAY_MS = 24 * 60 * 60 * 1000;

export async function GET() {
  if (!(await requireAdminApi())) {
    return Response.json({ error: "Não autorizado" }, { status: 401 });
  }

  const [clients, bookings] = await Promise.all([
    prisma.client.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.booking.findMany({
      select: {
        clientPhone: true,
        date: true,
        status: true,
        vehicle: true,
        address: true,
      },
      orderBy: { date: "desc" },
      take: 2000,
    }),
  ]);

  const stats = new Map<
    string,
    { lastBooking: string | null; count: number; vehicles: string[]; addresses: string[] }
  >();
  for (const b of bookings) {
    const s = stats.get(b.clientPhone) ?? {
      lastBooking: null,
      count: 0,
      vehicles: [],
      addresses: [],
    };
    s.count += 1;
    if (b.status !== "cancelled" && (!s.lastBooking || b.date > s.lastBooking)) {
      s.lastBooking = b.date;
    }
    if (b.vehicle && !s.vehicles.includes(b.vehicle)) s.vehicles.push(b.vehicle);
    if (b.address && !s.addresses.includes(b.address)) s.addresses.push(b.address);
    stats.set(b.clientPhone, s);
  }

  const phones = new Set<string>([...clients.map((c) => c.phone), ...stats.keys()]);

  const result = Array.from(phones).map((phone) => {
    const c = clients.find((x) => x.phone === phone);
    const s = stats.get(phone);
    const lastBooking = s?.lastBooking ?? null;
    const daysSince =
      lastBooking == null
        ? null
        : Math.floor((Date.now() - new Date(lastBooking + "T12:00:00").getTime()) / DAY_MS);
    return {
      phone,
      name: c?.name ?? "",
      address: c?.address ?? "",
      vehicleType: c?.vehicleType ?? "",
      vehicleInfo: c?.vehicleInfo ?? "",
      notes: c?.notes ?? "",
      hasAccount: !!c,
      lastBooking,
      daysSince,
      count: s?.count ?? 0,
      bookingVehicles: s?.vehicles ?? [],
      bookingAddresses: s?.addresses ?? [],
    };
  });

  return Response.json({ clients: result });
}
