import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireSuperadminPage } from "@/lib/auth";
import { formatBRL } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Relatório · Admin",
  robots: { index: false, follow: false },
};

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  await requireSuperadminPage();

  const { month } = await searchParams;
  const ym = /^\d{4}-\d{2}$/.test(month ?? "") ? month! : new Date().toISOString().slice(0, 7);
  const [y, m] = ym.split("-").map(Number);
  const monthLabel = new Date(y, m - 1, 1).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });

  const bookings = await prisma.booking.findMany({
    where: {
      date: { startsWith: ym },
    },
    include: { items: true },
    orderBy: { date: "asc" },
  });

  const valid = bookings.filter((b) => b.status !== "cancelled");
  const revenue = valid.reduce(
    (acc, b) => acc + b.items.reduce((a, i) => a + i.priceCents, 0),
    0,
  );
  const cancelled = bookings.length - valid.length;
  const avgTicket = valid.length ? Math.round(revenue / valid.length) : 0;

  const byService = new Map<
    string,
    { name: string; count: number; revenue: number }
  >();
  for (const b of valid) {
    for (const i of b.items) {
      const row = byService.get(i.name) ?? { name: i.name, count: 0, revenue: 0 };
      row.count += 1;
      row.revenue += i.priceCents;
      byService.set(i.name, row);
    }
  }
  const services = Array.from(byService.values()).sort((a, b) => b.revenue - a.revenue);

  const byDay = new Map<string, { count: number; revenue: number }>();
  for (const b of valid) {
    const row = byDay.get(b.date) ?? { count: 0, revenue: 0 };
    row.count += 1;
    row.revenue += b.items.reduce((a, i) => a + i.priceCents, 0);
    byDay.set(b.date, row);
  }
  const days = Array.from(byDay.entries())
    .map(([date, v]) => ({ date, ...v }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold uppercase tracking-tight">Relatório</h1>
          <p className="mt-2 text-sm text-mist">Faturamento mensal de {monthLabel}.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/admin/relatorio?month=${shiftMonth(ym, -1)}`} className="btn btn-ghost !px-3 !py-2 !text-xs">
            ← Mês anterior
          </Link>
          <Link href={`/admin/relatorio?month=${shiftMonth(ym, 1)}`} className="btn btn-ghost !px-3 !py-2 !text-xs">
            Próximo mês →
          </Link>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-6">
          <div className="font-display text-4xl font-bold text-brand">{formatBRL(revenue)}</div>
          <div className="mt-1 text-xs uppercase tracking-widest text-mist">Faturamento</div>
        </div>
        <div className="card p-6">
          <div className="font-display text-4xl font-bold">{valid.length}</div>
          <div className="mt-1 text-xs uppercase tracking-widest text-mist">Reservas válidas</div>
        </div>
        <div className="card p-6">
          <div className="font-display text-4xl font-bold">{cancelled}</div>
          <div className="mt-1 text-xs uppercase tracking-widest text-mist">Canceladas</div>
        </div>
        <div className="card p-6">
          <div className="font-display text-4xl font-bold">{formatBRL(avgTicket)}</div>
          <div className="mt-1 text-xs uppercase tracking-widest text-mist">Ticket médio</div>
        </div>
      </div>

      <h2 className="mt-12 font-display text-2xl font-bold uppercase tracking-wide">
        Por serviço
      </h2>
      <div className="mt-4 overflow-x-auto rounded-lg border border-line">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="border-b border-line bg-coal text-xs uppercase tracking-widest text-mist">
            <tr>
              <th className="px-4 py-3">Serviço</th>
              <th className="px-4 py-3">Quantidade</th>
              <th className="px-4 py-3">Faturamento</th>
            </tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.name} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-medium">{s.name}</td>
                <td className="px-4 py-3">{s.count}</td>
                <td className="px-4 py-3">{formatBRL(s.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {services.length === 0 && (
          <p className="p-10 text-center text-sm text-mist">Sem reservas neste mês.</p>
        )}
      </div>

      <h2 className="mt-12 font-display text-2xl font-bold uppercase tracking-wide">Por dia</h2>
      <div className="mt-4 overflow-x-auto rounded-lg border border-line">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead className="border-b border-line bg-coal text-xs uppercase tracking-widest text-mist">
            <tr>
              <th className="px-4 py-3">Dia</th>
              <th className="px-4 py-3">Reservas</th>
              <th className="px-4 py-3">Faturamento</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.date} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-medium">{d.date}</td>
                <td className="px-4 py-3">{d.count}</td>
                <td className="px-4 py-3">{formatBRL(d.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {days.length === 0 && (
          <p className="p-10 text-center text-sm text-mist">Sem reservas neste mês.</p>
        )}
      </div>
    </div>
  );
}
