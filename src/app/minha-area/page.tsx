import type { Metadata } from "next";
import ClientArea from "@/components/ClientArea";

export const metadata: Metadata = {
  title: "Minha área",
  description:
    "Acompanhe o histórico de serviços agendados na Box Car entrando com o seu número de WhatsApp.",
};

export default function MinhaAreaPage() {
  return (
    <div className="container-x py-24 sm:py-28">
      <span className="label">Área do cliente</span>
      <h1 className="mt-3 font-display text-4xl font-bold uppercase tracking-tight sm:text-6xl">
        Minha <span className="text-brand">área</span>
      </h1>
      <p className="mt-4 max-w-xl text-mist">
        Entre com o número de WhatsApp usado na reserva e veja o histórico dos
        seus serviços.
      </p>
      <div className="mt-10 max-w-xl">
        <ClientArea />
      </div>
    </div>
  );
}
