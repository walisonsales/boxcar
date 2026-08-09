import type { Metadata } from "next";
import fs from "node:fs";
import path from "node:path";
import Image from "next/image";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Portfólio",
  description:
    "Galeria de trabalhos da Box Car: antes e depois de lavagens detalhadas, polimentos, vitrificações e mais.",
};

function getPortfolioImages(): string[] {
  const dir = path.join(process.cwd(), "public", "portfolio");
  try {
    return fs
      .readdirSync(dir)
      .filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f))
      .map((f) => `/portfolio/${f}`);
  } catch {
    return [];
  }
}

export default function PortfolioPage() {
  const images = getPortfolioImages();

  return (
    <div className="container-x py-24 sm:py-28">
      <span className="label">Portfólio</span>
      <h1 className="mt-3 font-display text-4xl font-bold uppercase tracking-tight sm:text-6xl">
        Trabalhos <span className="text-brand">Box Car</span>
      </h1>
      <p className="mt-4 max-w-2xl text-mist">
        Resultados que falam por si. Acompanhe o dia a dia no Instagram
        @boxcar.ac.
      </p>

      {images.length > 0 ? (
        <div className="mt-12 columns-1 gap-4 sm:columns-2 lg:columns-3 [&>a]:mb-4">
          {images.map((src, i) => (
            <a
              key={src}
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative block overflow-hidden rounded-lg border border-line"
            >
              <Image
                src={src}
                alt={`Trabalho Box Car ${i + 1}`}
                width={800}
                height={600}
                className="h-auto w-full object-cover transition-transform duration-500 group-hover:scale-105"
                unoptimized
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            </a>
          ))}
        </div>
      ) : (
        <div className="mt-12 rounded-lg border border-dashed border-line bg-coal p-14 text-center">
          <div className="font-display text-6xl font-bold text-line">em breve</div>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-mist">
            As fotos dos nossos trabalhos estão chegando. Enquanto isso, veja o
            resultado do dia a dia no nosso Instagram.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href="https://www.instagram.com/boxcar.ac/"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-brand"
            >
              Ver no Instagram
            </a>
            <Link href="/agendar" className="btn btn-ghost">
              Agendar horário
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
