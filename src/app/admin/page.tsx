import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSuperadminPage } from "@/lib/auth";
import { formatBRL, formatDateShortPt } from "@/lib/format";
import StatusBadge from "@/components/admin/StatusBadge";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Painel · Admin",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardPage() {
  await requireSuperadminPage();

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;

  const [todayCount, pendingCount, upcoming, tomorrowBookings] = await Promise.all([
    prisma.booking.count({ where: { date: todayStr, status: { not: "cancelled" } } }),
    prisma.booking.count({ where: { status: "pending" } }),
    prisma.booking.findMany({
      where: {
        date: { gte: todayStr },
        status: { not: "cancelled" },
      },
      include: { items: true },
      orderBy: [{ date: "asc" }, { startTime: "asc" }],
      take: 10,
    }),
    prisma.booking.findMany({
      where: { date: tomorrowStr, status: { not: "cancelled" } },
      include: { items: true },
      orderBy: { startTime: "asc" },
    }),
  ]);

  return (
    <div>
      <h1 className="font-display text-4xl font-bold uppercase tracking-tight">
        Painel
      </h1>
      <p className="mt-2 text-sm text-mist">
        Resumo das reservas da Box Car.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Reservas hoje" value={String(todayCount)} />
        <Stat label="Pendentes de confirmação" value={String(pendingCount)} highlight />
        <Stat
          label="Próximas reservas"
          value={String(upcoming.length)}
          sub="nos próximos dias"
        />
        <Stat
          label="Amanhã"
          value={String(tomorrowBookings.length)}
          sub={tomorrowStr}
        />
      </div>

      {pendingCount > 0 && (
        <div className="mt-6 rounded-md border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
          <span className="font-semibold text-amber-400">
            {pendingCount} reserva{pendingCount > 1 ? "s" : ""} aguardando confirmação.
          </span>{" "}
          <Link href="/admin/reservas" className="text-bone underline underline-offset-2 hover:text-brand">
            Revisar agora
          </Link>
        </div>
      )}

      {tomorrowBookings.length > 0 && (
        <div className="mt-8">
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide">
            Reservas de amanhã ({tomorrowBookings.length})
          </h2>
          <div className="mt-4 space-y-2">
            {tomorrowBookings.map((b) => (
              <div key={b.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="font-semibold">
                    {b.startTime} – {b.endTime} · {b.clientName}
                  </div>
                  <div className="text-sm text-mist">
                    {b.items.map((i) => i.name).join(", ")} ·{" "}
                    {formatBRL(b.items.reduce((a, i) => a + i.priceCents, 0))}
                    {b.vehicle ? ` · ${b.vehicle}` : ""}
                    {b.address ? ` · ${b.address}` : ""}
                  </div>
                </div>
                <StatusBadge status={b.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      <h2 className="mt-12 font-display text-2xl font-bold uppercase tracking-wide">
        Próximas reservas
      </h2>
      {upcoming.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-line p-10 text-center text-sm text-mist">
          Nenhuma reserva futura. Compartilhe o link de agendamento com seus
          clientes!
        </div>
      ) : (
        <>
          <div className="mt-4 hidden overflow-x-auto rounded-lg border border-line md:block">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line bg-coal text-xs uppercase tracking-widest text-mist">
                <tr>
                  <th className="px-4 py-3">Data</th>
                  <th className="px-4 py-3">Horário</th>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Veículo</th>
                  <th className="px-4 py-3">Serviço</th>
                  <th className="px-4 py-3">Valor</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {upcoming.map((b) => (
                  <tr key={b.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3">{formatDateShortPt(b.date)}</td>
                    <td className="px-4 py-3">
                      {b.startTime} – {b.endTime}
                    </td>
                    <td className="px-4 py-3">{b.clientName}</td>
                    <td className="px-4 py-3 text-mist">{b.vehicle ? b.vehicle : "—"}</td>
                    <td className="px-4 py-3">
                      {b.items.map((i) => i.name).join(", ")}
                    </td>
                    <td className="px-4 py-3">
                      {formatBRL(b.items.reduce((a, i) => a + i.priceCents, 0))}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 space-y-3 md:hidden">
            {upcoming.map((b) => (
              <div key={b.id} className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold">
                    {formatDateShortPt(b.date)} · {b.startTime} – {b.endTime} · {b.clientName}
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <div className="mt-1.5 text-xs text-mist">
                  {b.items.map((i) => i.name).join(", ")} ·{" "}
                  <span className="font-medium text-bone">
                    {formatBRL(b.items.reduce((a, i) => a + i.priceCents, 0))}
                  </span>
                  {b.vehicle ? ` · ${b.vehicle}` : ""}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/admin/reservas" className="btn btn-brand">Gerenciar reservas</Link>
        <Link href="/admin/servicos" className="btn btn-ghost">Editar serviços</Link>
        <Link href="/admin/config" className="btn btn-ghost">Configurações</Link>
      </div>
    </div>
  );
}

function Stat({ label, value, sub, highlight }: { label: string; value: string; sub?: string; highlight?: boolean }) {
  return (
    <div className={`card p-6 ${highlight ? "border-brand/50" : ""}`}>
      <div className={`font-display text-4xl font-bold ${highlight ? "text-brand" : ""}`}>
        {value}
      </div>
      <div className="mt-1 text-xs uppercase tracking-widest text-mist">{label}</div>
      {sub && <div className="mt-0.5 text-xs text-mist/60">{sub}</div>}
    </div>
  );
}
