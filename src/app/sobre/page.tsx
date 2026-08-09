import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { getSiteConfig } from "@/lib/site";
import { buildWhatsAppLink } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sobre",
  description:
    "Conheça a Box Car, estética automotiva em Rio Branco - AC. Cuidado profissional, agendamento e acabamento impecável.",
};

export default async function SobrePage() {
  const [config, serviceCount, bookingCount] = await Promise.all([
    getSiteConfig(),
    prisma.service.count({ where: { active: true } }),
    prisma.booking.count({ where: { status: { not: "cancelled" } } }),
  ]);

  const waLink = buildWhatsAppLink(
    config.whatsapp,
    "Olá! Quero saber mais sobre a Box Car.",
  );

  return (
    <div className="container-x py-24 sm:py-28">
      <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
        <div>
          <span className="label">Sobre a Box Car</span>
          <h1 className="mt-3 font-display text-4xl font-bold uppercase tracking-tight sm:text-6xl">
            {config.aboutTitle}
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-mist">
            {config.aboutText}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-mist">
            Trabalhamos com horários agendados para que cada veículo receba a
            atenção que merece, do começo ao fim. Produtos de qualidade,
            cuidado com os detalhes e um acabamento que faz a diferença no
            visual do seu carro.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="/agendar" className="btn btn-brand">
              Agendar horário
            </a>
            {waLink && (
              <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                Falar no WhatsApp
              </a>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {[
            { n: String(serviceCount), d: "serviços especializados" },
            { n: String(bookingCount), d: "atendimentos já agendados" },
            { n: "Seg–Sáb", d: "07h às 18h" },
            { n: "Rio Branco", d: "Acre · AC" },
          ].map((s) => (
            <div key={s.d} className="card p-7">
              <div className="font-display text-4xl font-bold text-brand">
                {s.n}
              </div>
              <div className="mt-2 text-xs uppercase tracking-widest text-mist">
                {s.d}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
