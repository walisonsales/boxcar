import type { Metadata } from "next";
import { Suspense } from "react";
import BookingWizard from "@/components/BookingWizard";
import { getSiteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "Agendar horário",
  description:
    "Agende online seu horário na Box Car. Escolha o serviço, a data e o horário disponível — confirmação via WhatsApp.",
};

export default async function AgendarPage({
  searchParams,
}: {
  searchParams: Promise<{ servico?: string; indique?: string }>;
}) {
  const [{ servico, indique }, siteConfig] = await Promise.all([searchParams, getSiteConfig()]);

  return (
    <div className="container-x py-24 sm:py-28">
      <span className="label">Agendamento online</span>
      <h1 className="mt-3 font-display text-4xl font-bold uppercase tracking-tight sm:text-6xl">
        Reserve seu <span className="text-brand">horário</span>
      </h1>
      <p className="mt-4 max-w-2xl text-mist">
        Escolha o serviço, veja os horários livres em tempo real e finalize em
        menos de um minuto.
      </p>

      <div className="mt-12 rounded-xl border border-line bg-coal p-6 sm:p-10">
        <Suspense fallback={<p className="py-16 text-center text-sm text-mist">Carregando...</p>}>
          <BookingWizard initialServiceSlug={servico} referralCode={siteConfig.referralEnabled ? indique : undefined} />
        </Suspense>
      </div>
    </div>
  );
}
