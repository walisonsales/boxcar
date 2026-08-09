import Link from "next/link";
import Image from "next/image";
import { getSiteConfig } from "@/lib/site";
import { buildWhatsAppLink } from "@/lib/format";

export default async function Footer() {
  const config = await getSiteConfig();

  const waLink = buildWhatsAppLink(config.whatsapp, "Olá! Vim pelo site e quero mais informações.");

  return (
    <footer className="border-t border-line bg-coal">
      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            <Image
              src="/logo.jpg"
              alt="Box Car"
              width={36}
              height={36}
              className="h-9 w-9 rounded-sm object-cover"
              unoptimized
            />
            <span className="font-display text-xl font-bold uppercase tracking-wider">
              Box <span className="text-brand">Car</span>
            </span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-mist">
            Estética automotiva premium em Rio Branco - AC. Cuidado profissional
            e acabamento impecável em cada detalhe.
          </p>
        </div>

        <div>
          <h3 className="label mb-4">Navegação</h3>
          <ul className="space-y-2 text-sm text-mist">
            <li><Link className="transition-colors hover:text-brand" href="/servicos">Serviços</Link></li>
            <li><Link className="transition-colors hover:text-brand" href="/agendar">Agendar horário</Link></li>
            <li><Link className="transition-colors hover:text-brand" href="/portfolio">Portfólio</Link></li>
            <li><Link className="transition-colors hover:text-brand" href="/sobre">Sobre</Link></li>
            <li><Link className="transition-colors hover:text-brand" href="/minha-area">Minha área</Link></li>
            <li><Link className="transition-colors hover:text-brand" href="/admin">Área do administrador</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="label mb-4">Contato</h3>
          <ul className="space-y-2 text-sm text-mist">
            <li>{config.address}</li>
            <li>{config.hoursNote}</li>
            {config.phone && <li>{config.phone}</li>}
          </ul>
          <div className="mt-4 flex items-center gap-2">
            {config.instagram && (
              <a
                href={config.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                title="Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-md border border-line text-mist transition-colors hover:border-brand hover:text-brand"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
            )}
            {waLink && (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                title="WhatsApp"
                className="flex h-10 w-10 items-center justify-center rounded-md border border-line text-mist transition-colors hover:border-brand hover:text-brand"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
                </svg>
              </a>
            )}
          </div>
        </div>

        <div>
          <h3 className="label mb-4">Agende</h3>
          <p className="text-sm text-mist">
            Escolha o serviço, o dia e o horário. A confirmação acontece direto
            no seu WhatsApp.
          </p>
          <div className="mt-4 flex flex-col gap-2.5">
            <Link href="/agendar" className="btn btn-brand">Agendar horário</Link>
            {waLink && (
              <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                Falar no WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-5 text-xs text-mist sm:flex-row">
          <span>© {new Date().getFullYear()} {config.businessName}. Todos os direitos reservados.</span>
          <span>Rio Branco - AC</span>
        </div>
      </div>
    </footer>
  );
}
