import type { Metadata } from "next";
import { getSiteConfig } from "@/lib/site";
import { buildWhatsAppLink } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contato",
  description:
    "Entre em contato com a Box Car em Rio Branco - AC. WhatsApp, Instagram, endereço e horário de funcionamento.",
};

export default async function ContatoPage() {
  const config = await getSiteConfig();
  const waLink = buildWhatsAppLink(
    config.whatsapp,
    "Olá! Vim pelo site e quero mais informações.",
  );
  const mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(config.address)}&output=embed`;

  return (
    <div className="container-x py-24 sm:py-28">
      <span className="label">Contato</span>
      <h1 className="mt-3 font-display text-4xl font-bold uppercase tracking-tight sm:text-6xl">
        Fale com a <span className="text-brand">Box Car</span>
      </h1>
      <p className="mt-4 max-w-xl text-mist">
        Dúvidas, orçamentos ou agendamentos: escolha o canal e chame a gente.
      </p>

      <div className="mt-12 grid gap-6 lg:grid-cols-3">
        <div className="card p-7">
          <span className="label">Endereço</span>
          <p className="mt-4 text-sm leading-relaxed text-mist">{config.address}</p>
          <p className="mt-2 text-sm text-mist">{config.hoursNote}</p>
        </div>

        <div className="card p-7">
          <span className="label">Atendimento</span>
          <ul className="mt-4 space-y-3 text-sm text-mist">
            <li>
              {config.phone ? (
                <a href={`tel:${config.phone.replace(/\D/g, "")}`} className="transition-colors hover:text-brand">
                  {config.phone}
                </a>
              ) : (
                "Telefone disponível em breve"
              )}
            </li>
            <li>
              <a
                href={config.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-brand"
              >
                Instagram @boxcar.ac
              </a>
            </li>
            {waLink && (
              <li>
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-brand"
                >
                  WhatsApp
                </a>
              </li>
            )}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="/agendar" className="btn btn-brand">
              Agendar agora
            </a>
          </div>
        </div>

        <div className="card overflow-hidden">
          <span className="label px-7 pt-7">Mapa</span>
          <iframe
            src={mapSrc}
            title="Mapa - Box Car"
            className="mt-4 h-64 w-full border-0"
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </div>
  );
}
