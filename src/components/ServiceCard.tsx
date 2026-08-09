import Image from "next/image";
import Link from "next/link";
import type { ServiceDto } from "@/lib/types";
import { formatBRL } from "@/lib/format";

export default function ServiceCard({
  service,
  compact = false,
}: {
  service: ServiceDto;
  compact?: boolean;
}) {
  return (
    <Link
      href={`/agendar?servico=${service.slug}`}
      className="card group flex flex-col overflow-hidden transition-all duration-300 hover:border-brand/60 hover:shadow-[0_0_40px_rgba(194,59,51,0.12)]"
    >
      <div className={`relative overflow-hidden ${compact ? "aspect-[16/9]" : "aspect-[16/10]"}`}>
        {service.image ? (
          <Image
            src={service.image}
            alt={service.name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            unoptimized
          />
        ) : (
          <div className="hero-grid-bg flex h-full items-center justify-center bg-graphite">
            <span className="font-display text-4xl font-bold uppercase text-line">
              {service.name}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-xl font-bold uppercase tracking-wide">
          {service.name}
        </h3>
        <p className={`mt-2 text-sm leading-relaxed text-mist ${compact ? "line-clamp-2" : ""}`}>
          {service.description}
        </p>
        <div className="mt-auto flex items-center justify-between pt-4">
          <span className="font-display text-2xl font-bold text-brand">
            {formatBRL(service.priceCents)}
          </span>
          <span className="text-xs font-semibold uppercase tracking-widest text-mist transition-colors group-hover:text-brand">
            Agendar →
          </span>
        </div>
      </div>
    </Link>
  );
}
