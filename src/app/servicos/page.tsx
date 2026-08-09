import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import ServiceCard from "@/components/ServiceCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Serviços",
  description:
    "Conheça os serviços de estética automotiva da Box Car: lavagem detalhada, polimento, vitrificação, PPF, higienização e mais.",
};

export default async function ServicosPage() {
  const services = await prisma.service.findMany({
    where: { active: true },
    orderBy: { sort: "asc" },
  });

  return (
    <div className="container-x py-24 sm:py-28">
      <span className="label">Serviços</span>
      <h1 className="mt-3 font-display text-4xl font-bold uppercase tracking-tight sm:text-6xl">
        Tudo para o seu <span className="text-brand">veículo</span>
      </h1>
      <p className="mt-4 max-w-2xl text-mist">
        Preços e durações transparentes. Serviços de dia inteiro ocupam a agenda
        do dia (07h às 18h) — os demais cabem na manhã ou na tarde.
      </p>

      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s) => (
          <ServiceCard key={s.id} service={s} />
        ))}
      </div>

      <div className="mt-16 rounded-lg border border-line bg-coal p-8 text-center">
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide">
          Não encontrou o que procura?
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-mist">
          Fale com a gente no WhatsApp e monte um pacote personalizado para o
          seu carro.
        </p>
        <a
          href="/agendar"
          className="btn btn-brand mt-5"
        >
          Agendar agora
        </a>
      </div>
    </div>
  );
}
