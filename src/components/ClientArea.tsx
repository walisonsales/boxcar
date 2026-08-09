"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { BookingDto } from "@/lib/types";
import { formatBRL, formatDatePt, buildWhatsAppLink } from "@/lib/format";

function totalCents(b: BookingDto): number {
  return b.items.reduce((acc, i) => acc + i.priceCents, 0);
}

export default function ClientArea() {
  const [phone, setPhone] = useState("");
  const [logged, setLogged] = useState<boolean | null>(null);
  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [waDigits, setWaDigits] = useState("");
  const [referral, setReferral] = useState<{
    enabled: boolean;
    referrals: { status: string; giftName: string; clientPhone: string; createdAt: string }[];
  }>({ enabled: false, referrals: [] });
  const [copied, setCopied] = useState(false);

  const reload = useCallback(async () => {
    const res = await fetch("/api/client/bookings", { cache: "no-store" });
    const json = await res.json();
    setBookings(json.bookings ?? []);
  }, []);

  useEffect(() => {
    fetch("/api/client/login", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setLogged(!!j.logged));
  }, []);

  useEffect(() => {
    if (!logged) return;
    let cancelled = false;
    fetch("/api/client/bookings", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (!cancelled) setBookings(j.bookings ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, [logged]);

  useEffect(() => {
    if (!logged) return;
    let cancelled = false;
    fetch("/api/client/referrals", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (!cancelled) {
          setReferral({
            enabled: j.enabled === true,
            referrals: j.referrals ?? [],
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [logged]);

  useEffect(() => {
    fetch("/api/config", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        setWaDigits(String(j.config?.whatsapp ?? "").replace(/\D/g, ""));
      });
  }, []);

  const login = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/client/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Erro ao entrar.");
        return;
      }
      setLogged(true);
    } finally {
      setSaving(false);
    }
  };

  const logout = async () => {
    await fetch("/api/client/logout", { method: "POST" });
    setLogged(false);
    setBookings([]);
    setPhone("");
  };

  if (logged === null) {
    return <p className="text-sm text-mist">Carregando...</p>;
  }

  if (!logged) {
    return (
      <div className="card p-7">
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide">
          Entrar com <span className="text-brand">WhatsApp</span>
        </h2>
        <p className="mt-2 text-sm text-mist">
          Informe o mesmo número usado na hora de agendar.
        </p>
        <div className="mt-5">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-mist">
            Número de WhatsApp (com DDD)
          </label>
          <input
            className="field"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(68) 99999-9999"
            inputMode="tel"
            autoFocus
          />
        </div>
        {error && (
          <p className="mt-3 rounded-md border border-brand/40 bg-brand-soft px-3 py-2 text-sm">
            {error}
          </p>
        )}
        <button
          type="button"
          disabled={saving || phone.replace(/\D/g, "").length < 10}
          onClick={login}
          className="btn btn-brand mt-5 w-full disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Entrando..." : "Ver meu histórico"}
        </button>
      </div>
    );
  }

  const upcoming = bookings.filter(
    (b) => b.status !== "cancelled" && b.date >= todayStr(),
  );
  const past = bookings.filter(
    (b) => b.status === "cancelled" || b.date < todayStr(),
  );

  const phoneDigits = phone.replace(/\D/g, "");
  const referralEnabled = referral.enabled;
  const rewardsGained = referral.referrals.filter((x) => x.status === "rewarded");
  const referralUrl = `${locationHref()}/agendar?indique=${phoneDigits}`;
  const shareText = `Olá! Agende seu horário na Box Car usando meu link e ganhe um brinde:\n${referralUrl}`;
  const shareLink = encodeURIComponent(shareText);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-mist">
          Bem-vindo! Veja abaixo os serviços agendados com o número{" "}
          <span className="font-semibold text-bone">{bookings[0]?.clientPhone ?? "seu"}</span>.
        </p>
        <button type="button" onClick={logout} className="btn btn-ghost !py-2 text-xs">
          Sair
        </button>
      </div>

      {referralEnabled && (
        <div className="card mt-8 p-6">
          <h2 className="font-display text-xl font-bold uppercase tracking-wide">
            Indique e <span className="text-brand">ganhe um brinde</span>
          </h2>
          <p className="mt-1 text-sm text-mist">
            Compartilhe seu link de indicação. Quando alguém agendar por ele,
            você garante um brinde (serviço sem custo).
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <input
              readOnly
              className="field min-w-0 flex-1 text-sm"
              value={referralUrl}
              onFocus={(e) => e.target.select()}
            />
            <button
              type="button"
              className="btn btn-ghost !py-2 text-xs"
              onClick={() => {
                navigator.clipboard.writeText(referralUrl).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                });
              }}
            >
              {copied ? "Copiado!" : "Copiar link"}
            </button>
            <a
              href={`https://api.whatsapp.com/send?text=${shareLink}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-brand !py-2 text-xs"
            >
              Enviar por WhatsApp
            </a>
          </div>
          <div className="mt-4 border-t border-line pt-3 text-sm">
            <span className="font-semibold text-bone">
              {referral.referrals.length}{" "}
              {referral.referrals.length === 1 ? "indicação feita" : "indicações feitas"}
            </span>
            {referral.referrals.length > 0 && (
              <span className="text-mist"> · {bookings[0]?.clientPhone ?? phone}</span>
            )}
            {rewardsGained.length > 0 && (
              <div className="mt-2 space-y-1">
                {rewardsGained.map((g) => (
                  <div key={g.clientPhone} className="flex items-center gap-2">
                    <span className="chip border-emerald-500/50 text-emerald-400">Brinde</span>
                    <span className="text-mist">{g.giftName}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {bookings.length === 0 && (
        <div className="mt-6 rounded-lg border border-dashed border-line p-10 text-center text-sm text-mist">
          Nenhum serviço encontrado para este número. Faça uma reserva em{" "}
          <a href="/agendar" className="text-brand hover:underline">Agendar</a>.
        </div>
      )}

      {upcoming.length > 0 && (
        <Section title="Próximos agendamentos">
          {upcoming.map((b) => (
            <BookingCard key={b.id} booking={b} waDigits={waDigits} onCancelled={reload} />
          ))}
        </Section>
      )}

      {past.length > 0 && (
        <Section title="Histórico de lavagens">
          {past.map((b) => (
            <BookingCard key={b.id} booking={b} waDigits={waDigits} onCancelled={reload} />
          ))}
        </Section>
      )}
    </div>
  );
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function locationHref(): string {
  return typeof window !== "undefined" ? window.location.origin : "";
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-8">
      <h2 className="font-display text-2xl font-bold uppercase tracking-wide">{title}</h2>
      <div className="mt-4 space-y-3">{children}</div>
    </div>
  );
}

function BookingCard({
  booking: b,
  waDigits,
  onCancelled,
}: {
  booking: BookingDto;
  waDigits: string;
  onCancelled: () => void;
}) {
  const [cancelling, setCancelling] = useState(false);
  const waLink = waDigits
    ? buildWhatsAppLink(
        waDigits,
        `Olá! Vim pelo site e quero confirmar minha reserva de ${b.date} às ${b.startTime}.`,
      )
    : "";

  const cancel = async () => {
    if (
      !confirm(
        `Cancelar a reserva de ${formatDatePt(b.date)} às ${b.startTime}? O horário será liberado.`,
      )
    )
      return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/client/bookings/${b.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });
      if (res.ok) onCancelled();
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className={`card p-5 ${b.status === "cancelled" ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-display text-xl font-bold uppercase tracking-wide">
          {formatDatePt(b.date)} · {b.startTime} às {b.endTime}
        </div>
        <StatusBadge status={b.status} />
      </div>
      <ul className="mt-3 space-y-1 text-sm text-mist">
        {b.items.map((i) => (
          <li key={i.id} className="flex justify-between gap-3">
            <span>{i.name}</span>
            <span className="font-medium text-bone">{formatBRL(i.priceCents)}</span>
          </li>
        ))}
      </ul>
      {b.vehicle && (
        <div className="mt-1 text-sm text-mist">
          Veículo: <span className="text-bone">{b.vehicle}</span>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-sm font-semibold">Total: {formatBRL(totalCents(b))}</span>
        <div className="flex flex-wrap gap-2">
          {b.status !== "cancelled" && b.date >= todayStr() && (
            <button
              type="button"
              className="btn btn-ghost !py-2 text-xs hover:!border-brand hover:!text-brand"
              disabled={cancelling}
              onClick={cancel}
            >
              {cancelling ? "Cancelando..." : "Cancelar reserva"}
            </button>
          )}
          {b.status === "pending" && b.date >= todayStr() && waLink && (
            <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn btn-brand !py-2 text-xs">
              Confirmar pelo WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "border-amber-500/50 text-amber-400",
    confirmed: "border-emerald-500/50 text-emerald-400",
    cancelled: "border-line text-mist",
  };
  const labels: Record<string, string> = {
    pending: "Aguardando confirmação",
    confirmed: "Confirmada",
    cancelled: "Cancelada",
  };
  return (
    <span
      className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest ${
        map[status] ?? ""
      }`}
    >
      {labels[status] ?? status}
    </span>
  );
}
