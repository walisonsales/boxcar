"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { ServiceDto, SlotDto, DayRulesDto, VehicleTypeDto } from "@/lib/types";
import { formatBRL } from "@/lib/format";

const DAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MONTHS_SHORT = [
  "jan", "fev", "mar", "abr", "mai", "jun",
  "jul", "ago", "set", "out", "nov", "dez",
];

const BOOKING_FORM_KEY = "bc_booking_form";
const DEFAULT_FORM = { name: "", phone: "", delivery: "presencial", vehicle: "", address: "", message: "" };

function loadSavedForm(): Partial<typeof DEFAULT_FORM> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(BOOKING_FORM_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    return parsed;
  } catch {
    return null;
  }
}

function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function todayStr(): string {
  return toDateStr(new Date());
}

export default function BookingWizard({
  initialServiceSlug,
  referralCode,
}: {
  initialServiceSlug?: string;
  referralCode?: string;
}) {
  const searchParams = useSearchParams();

  const [services, setServices] = useState<ServiceDto[]>([]);
  const [days, setDays] = useState<DayRulesDto[]>([]);
  const [step, setStep] = useState(1);
  const [selected, setSelected] = useState<ServiceDto[]>([]);
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<SlotDto[]>([]);
  const [slot, setSlot] = useState<SlotDto | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [form, setForm] = useState<typeof DEFAULT_FORM>(() => ({
    ...DEFAULT_FORM,
    ...loadSavedForm(),
  }));
  const [vehicleTypes, setVehicleTypes] = useState<VehicleTypeDto[]>([]);
  const [pixKey, setPixKey] = useState("");
  const [referrerPhone] = useState(referralCode ?? "");
  const [pixCopied, setPixCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState<{ booking: unknown; waLink: string } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [svcRes, cfgRes, vtRes] = await Promise.all([
          fetch("/api/services", { cache: "no-store" }),
          fetch("/api/config", { cache: "no-store" }),
          fetch("/api/vehicle-types", { cache: "no-store" }),
        ]);
        const svcJson = await svcRes.json();
        const cfgJson = await cfgRes.json();
        const vtJson = await vtRes.json();
        setServices(svcJson.services ?? []);
        setDays(cfgJson.days ?? []);
        setPixKey(cfgJson.config?.pixKey ?? "");
        setVehicleTypes(vtJson.types ?? []);
        const slug = initialServiceSlug ?? searchParams.get("servico");
        if (slug) {
          const found = (svcJson.services ?? []).find(
            (s: ServiceDto) => s.slug === slug,
          );
          if (found) setSelected([found]);
        }
      } catch {
        /* ignore */
      }
    })();
  }, [initialServiceSlug, searchParams]);

  const { name, phone, delivery, vehicle, address } = form;

  useEffect(() => {
    try {
      window.localStorage.setItem(
        BOOKING_FORM_KEY,
        JSON.stringify({ name, phone, delivery, vehicle, address }),
      );
    } catch {
      /* ignore */
    }
  }, [name, phone, delivery, vehicle, address]);

  const totalCents = useMemo(
    () => selected.reduce((acc, s) => acc + s.priceCents, 0),
    [selected],
  );

  const toggleService = (s: ServiceDto) => {
    setSelected((prev) =>
      prev.some((x) => x.id === s.id)
        ? prev.filter((x) => x.id !== s.id)
        : [...prev, s],
    );
    setDate(null);
    setSlots([]);
    setSlot(null);
  };

  const loadSlots = useCallback(
    async (dateStr: string) => {
      if (selected.length === 0) return;
      setSlotsLoading(true);
      setSlotsError("");
      setSlots([]);
      setSlot(null);
      try {
        const ids = selected.map((s) => s.id).join(",");
        const res = await fetch(
          `/api/slots?serviceIds=${encodeURIComponent(ids)}&date=${dateStr}`,
          { cache: "no-store" },
        );
        const json = await res.json();
        if (!res.ok) {
          setSlotsError(json.error ?? "Erro ao buscar horários.");
          return;
        }
        setSlots(json.slots ?? []);
      } catch {
        setSlotsError("Não foi possível buscar os horários.");
      } finally {
        setSlotsLoading(false);
      }
    },
    [selected],
  );

  const dates = useMemo(() => {
    const out: string[] = [];
    const d = new Date();
    for (let i = 0; i < 21; i++) {
      out.push(toDateStr(d));
      d.setDate(d.getDate() + 1);
    }
    return out;
  }, []);

  const isDayOpen = (dateStr: string) => {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dow = new Date(y, m - 1, d).getDay();
    return days.find((x) => x.dayOfWeek === dow)?.enabled ?? true;
  };

  const dateLabel = (dateStr: string) => {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const today = todayStr();
    if (dateStr === today) return "Hoje";
    const tmr = new Date();
    tmr.setDate(tmr.getDate() + 1);
    if (dateStr === toDateStr(tmr)) return "Amanhã";
    return `${DAY_SHORT[dt.getDay()]}, ${d} ${MONTHS_SHORT[dt.getMonth()]}`;
  };

  const selectDate = (dateStr: string) => {
    setDate(dateStr);
    setSlot(null);
    loadSlots(dateStr);
  };

  const submit = async () => {
    if (selected.length === 0 || !date || !slot) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceIds: selected.map((s) => s.id),
          date,
          startTime: slot.start,
          clientName: form.name,
          clientPhone: form.phone,
          delivery: form.delivery,
          vehicleType: form.vehicle,
          address: form.address,
          notes: form.message,
          referrerPhone: referrerPhone || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          setSubmitError("Ops! Esse horário acabou de ser reservado. Escolha outro.");
          loadSlots(date);
          setStep(2);
        } else {
          setSubmitError(json.error ?? "Erro ao reservar. Tente novamente.");
        }
        return;
      }
      setResult(json);
      setStep(5);
    } catch {
      setSubmitError("Erro de conexão. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setStep(1);
    setSelected([]);
    setDate(null);
    setSlots([]);
    setSlot(null);
    setForm((f) => ({
      name: f.name,
      phone: f.phone,
      delivery: f.delivery,
      vehicle: f.vehicle,
      address: f.address,
      message: "",
    }));
    setPixCopied(false);
    setSubmitError("");
    setResult(null);
  };

  const canContinue = () => {
    if (step === 1) return selected.length > 0;
    if (step === 2) return !!date && !!slot;
    return false;
  };

  const steps = [
    { n: 1, label: "Serviços" },
    { n: 2, label: "Data e horário" },
    { n: 3, label: "Seus dados" },
  ];

  if (step === 5 && result) {
    const b = result.booking as {
      items?: { name: string; priceCents: number }[];
      date: string;
      startTime: string;
      endTime: string;
      clientName: string;
      delivery?: string;
    };
    const itemTotal = (b.items ?? []).reduce((a, i) => a + i.priceCents, 0);
    return (
      <div className="mx-auto max-w-xl">
        <div className="card p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-brand/50 bg-brand-soft">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <path d="M5 13l4 4L19 7" stroke="#c23b33" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h2 className="mt-5 font-display text-4xl font-bold uppercase tracking-tight">
            Reserva <span className="text-brand">recebida!</span>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-mist">
            Sua reserva está pendente de confirmação. Toque no botão abaixo
            para enviar a confirmação direto no nosso WhatsApp — a vaga fica
            garantida assim que confirmarmos. Você também pode acompanhar em
            &quot;Minha área&quot;.
          </p>

          <div className="mt-7 rounded-md border border-line bg-ink p-5 text-left text-sm">
            <div className="space-y-1.5">
              {(b.items ?? []).map((i, idx) => (
                <div key={idx} className="flex justify-between gap-3">
                  <span>{i.name}</span>
                  <span className="font-medium">{formatBRL(i.priceCents)}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-between gap-3 border-t border-line pt-3 font-semibold">
              <span>Total</span>
              <span>{formatBRL(itemTotal)}</span>
            </div>
            <div className="mt-3 space-y-1 border-t border-line pt-3">
              <Row k="Data" v={dateLabel(b.date)} />
              <Row k="Horário" v={`${b.startTime} às ${b.endTime}`} />
              {b.delivery === "leva-e-traz" && <Row k="Forma" v="Leva e Traz" />}
              {b.clientName && <Row k="Nome" v={b.clientName} />}
            </div>
          </div>

          {pixKey && (
            <div className="mt-7 rounded-md border border-brand/40 bg-brand-soft p-5 text-left">
              <div className="text-xs font-semibold uppercase tracking-widest text-brand">
                Pagamento via Pix
              </div>
              <p className="mt-1 text-sm text-mist">
                Transfira o valor total para a chave abaixo e envie o comprovante
                junto com a confirmação no WhatsApp.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <code className="flex-1 truncate rounded border border-line bg-ink px-3 py-2 text-sm">
                  {pixKey}
                </code>
                <button
                  type="button"
                  className="btn btn-brand !px-3 !py-2 !text-[11px]"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(pixKey);
                      setPixCopied(true);
                      setTimeout(() => setPixCopied(false), 2000);
                    } catch {
                      /* ignore */
                    }
                  }}
                >
                  {pixCopied ? "Copiado!" : "Copiar"}
                </button>
              </div>
            </div>
          )}

          <div className="mt-7 flex flex-col gap-3">
            {result.waLink ? (
              <a href={result.waLink} target="_blank" rel="noopener noreferrer" className="btn btn-brand">
                Confirmar pelo WhatsApp
              </a>
            ) : (
              <p className="text-xs text-mist">
                O WhatsApp da empresa ainda não foi configurado. Nossa equipe
                entrará em contato em breve.
              </p>
            )}
            <a href="/minha-area" className="btn btn-ghost">
              Ver meus agendamentos
            </a>
            <button type="button" onClick={reset} className="btn btn-ghost">
              Fazer nova reserva
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-10 pb-24 lg:grid-cols-[300px_1fr] lg:pb-0">
      {/* Steps nav */}
      <aside>
        <ol className="flex gap-1 overflow-x-auto lg:flex-col lg:space-y-1 lg:overflow-visible">
          {steps.map((s) => (
            <li key={s.n} className="shrink-0 lg:shrink">
              <button
                type="button"
                onClick={() => s.n < step && setStep(s.n)}
                disabled={s.n > step}
                className={`flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left transition-colors lg:px-4 lg:py-3 ${
                  s.n === step
                    ? "bg-brand-soft text-bone"
                    : s.n < step
                      ? "text-mist hover:bg-graphite"
                      : "text-mist/40"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                    s.n === step
                      ? "border-brand bg-brand text-white"
                      : s.n < step
                        ? "border-brand/50 text-brand"
                        : "border-line"
                  }`}
                >
                  {s.n < step ? "✓" : s.n}
                </span>
                <span className="text-xs font-semibold uppercase tracking-widest lg:text-sm">
                  {s.label}
                </span>
              </button>
            </li>
          ))}
        </ol>

        {selected.length > 0 && (
          <div className="mt-6 hidden rounded-md border border-line bg-coal p-4 text-sm lg:block">
            <div className="text-xs uppercase tracking-widest text-mist">Resumo</div>
            <ul className="mt-2 space-y-1">
              {selected.map((s) => (
                <li key={s.id} className="flex justify-between gap-3">
                  <span>{s.name}</span>
                  <span className="text-mist">{formatBRL(s.priceCents)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-between gap-3 border-t border-line pt-2 font-semibold">
              <span>Total</span>
              <span>{formatBRL(totalCents)}</span>
            </div>
            {date && (
              <div className="mt-2 text-mist">{dateLabel(date)}</div>
            )}
          </div>
        )}
      </aside>

      {/* Step content */}
      <div className="min-h-[420px]">
        {step === 1 && (
          <div>
            <h2 className="font-display text-3xl font-bold uppercase tracking-tight">
              Escolha os <span className="text-brand">serviços</span>
            </h2>
            <p className="mt-2 text-sm text-mist">
              Pode escolher um ou mais serviços — o total é somado.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {services.map((s) => {
                const on = selected.some((x) => x.id === s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleService(s)}
                    className={`card group flex flex-col items-start gap-1 p-5 text-left transition-all ${
                      on ? "border-brand bg-brand-soft" : "hover:border-brand/60"
                    }`}
                  >
                    <span className="flex w-full items-center justify-between gap-3">
                      <span className="font-display text-xl font-bold uppercase tracking-wide">
                        {s.name}
                      </span>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                          on
                            ? "border-brand bg-brand text-white"
                            : "border-line text-transparent"
                        }`}
                      >
                        ✓
                      </span>
                    </span>
                    <span className="text-xs text-mist">{formatBRL(s.priceCents)}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-6 hidden items-center gap-3 lg:flex">
              <button
                type="button"
                className="btn btn-brand disabled:cursor-not-allowed disabled:opacity-40"
                disabled={selected.length === 0}
                onClick={() => setStep(2)}
              >
                Continuar →
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h2 className="font-display text-3xl font-bold uppercase tracking-tight">
              Escolha <span className="text-brand">data e horário</span>
            </h2>
            <p className="mt-2 text-sm text-mist">
              Atendemos de segunda a sábado, das 07h às 18h. Selecione o dia
              para ver os horários disponíveis.
            </p>
            <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {dates.map((d) => {
                const open = isDayOpen(d);
                const past = d < todayStr();
                const disabled = !open || past;
                const active = d === date;
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={disabled}
                    onClick={() => selectDate(d)}
                    className={`flex flex-col items-center gap-1 rounded-md border px-3 py-4 text-sm transition-all ${
                      active
                        ? "border-brand bg-brand-soft text-bone"
                        : disabled
                          ? "cursor-not-allowed border-line text-mist/30"
                          : "border-line text-bone hover:border-brand/60"
                    }`}
                  >
                    <span className="text-xs uppercase tracking-widest text-mist">
                      {dateLabel(d) === "Hoje" || dateLabel(d) === "Amanhã"
                        ? dateLabel(d)
                        : DAY_SHORT[new Date(d + "T12:00:00").getDay()]}
                    </span>
                    <span className="font-display text-2xl font-bold">
                      {Number(d.split("-")[2])}
                    </span>
                    <span className="text-[10px] uppercase text-mist">
                      {MONTHS_SHORT[Number(d.split("-")[1]) - 1]}
                    </span>
                  </button>
                );
              })}
            </div>

            {date && (
              <div className="mt-8">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-2xl font-bold uppercase tracking-tight">
                    Horários para <span className="text-brand">{dateLabel(date)}</span>
                  </h3>
                </div>

                {slotsLoading ? (
                  <p className="mt-5 text-sm text-mist">Buscando horários...</p>
                ) : slotsError ? (
                  <p className="mt-5 text-sm text-brand">{slotsError}</p>
                ) : slots.length === 0 ? (
                  <p className="mt-5 rounded-md border border-dashed border-line p-6 text-sm text-mist">
                    Nenhum horário disponível nessa data. Escolha outro dia.
                  </p>
                ) : (
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {slots.map((s) => (
                      <button
                        key={s.start}
                        type="button"
                        onClick={() => setSlot(s)}
                        className={`rounded-md border px-4 py-4 text-sm font-semibold uppercase tracking-wider transition-all ${
                          slot?.start === s.start
                            ? "border-brand bg-brand text-white"
                            : "border-line text-bone hover:border-brand/60"
                        }`}
                      >
                        {s.start} – {s.end}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div className="mt-6 hidden items-center gap-3 lg:flex">
              <button
                type="button"
                className="btn btn-brand disabled:cursor-not-allowed disabled:opacity-40"
                disabled={!slot}
                onClick={() => setStep(3)}
              >
                Continuar →
              </button>
              <button type="button" onClick={() => setStep(1)} className="btn btn-ghost">
                Voltar
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h2 className="font-display text-3xl font-bold uppercase tracking-tight">
              Seus <span className="text-brand">dados</span>
            </h2>
            {referrerPhone && (
              <p className="mt-3 rounded-md border border-brand/40 bg-brand-soft px-3 py-2 text-sm">
                🎁 Obrigado por usar um link de indicação! Sua reserva vai contar
                um brinde para quem te indicou.
              </p>
            )}
            <div className="mt-6 grid max-w-lg gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-mist">
                  Nome
                </label>
                <input
                  className="field"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Seu nome (opcional)"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-mist">
                  WhatsApp (com DDD) *
                </label>
                <input
                  className="field"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="(68) 99999-9999"
                  inputMode="tel"
                />
                <p className="mt-1 text-xs text-mist">
                  Use este número para entrar em &quot;Minha área&quot; e ver seu histórico.
                </p>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-mist">
                  Tipo de veículo
                </label>
                <select
                  className="field"
                  value={form.vehicle}
                  onChange={(e) => setForm({ ...form, vehicle: e.target.value })}
                >
                  <option value="">Selecione o tipo (opcional)</option>
                  {vehicleTypes.map((t) => (
                    <option key={t.id} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-mist">
                  Forma de atendimento
                </label>
                <select
                  className="field"
                  value={form.delivery}
                  onChange={(e) => setForm({ ...form, delivery: e.target.value })}
                >
                  <option value="presencial">Presencial — levo o veículo</option>
                  <option value="leva-e-traz">Leva e Traz — retirada e entrega</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-mist">
                  Endereço
                </label>
                <input
                  className="field"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Rua, número e bairro (opcional)"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-mist">
                  Mensagem (opcional)
                </label>
                <textarea
                  className="field min-h-20 resize-y"
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Ex.: preço a combinar, alguma observação..."
                />
              </div>
              {pixKey && (
                <div className="rounded-md border border-brand/40 bg-brand-soft p-4">
                  <div className="text-xs font-semibold uppercase tracking-widest text-brand">
                    Pagamento via Pix
                  </div>
                  <p className="mt-1 text-sm text-mist">
                    Transfira para a chave abaixo e envie o comprovante no WhatsApp.
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <code className="flex-1 truncate rounded border border-line bg-ink px-3 py-2 text-sm">
                      {pixKey}
                    </code>
                    <button
                      type="button"
                      className="btn btn-brand !px-3 !py-2 !text-[11px]"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(pixKey);
                          setPixCopied(true);
                          setTimeout(() => setPixCopied(false), 2000);
                        } catch {
                          /* ignore */
                        }
                      }}
                    >
                      {pixCopied ? "Copiado!" : "Copiar"}
                    </button>
                  </div>
                </div>
              )}

              {submitError && (
                <p className="rounded-md border border-brand/40 bg-brand-soft px-4 py-3 text-sm text-bone">
                  {submitError}
                </p>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  className="btn btn-brand disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={submitting || form.phone.replace(/\D/g, "").length < 10}
                  onClick={submit}
                >
                  {submitting ? "Reservando..." : "Confirmar reserva"}
                </button>
                <button type="button" onClick={() => setStep(2)} className="btn btn-ghost">
                  Voltar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sticky bar (mobile) */}
      {step < 3 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/95 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
            <div className="text-sm">
              <div className="font-semibold">
                {selected.length === 0
                  ? "Nenhum serviço selecionado"
                  : `${selected.length} serviço${selected.length > 1 ? "s" : ""} · ${formatBRL(totalCents)}`}
              </div>
              <div className="text-xs text-mist">
                {step === 1 ? "Agora escolha o dia e horário" : "Escolha um horário"}
              </div>
            </div>
            <button
              type="button"
              disabled={!canContinue()}
              onClick={() => {
                if (step === 1) setStep(2);
                else if (step === 2 && slot) setStep(3);
              }}
              className="btn btn-brand shrink-0 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Continuar →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line py-2 last:border-0">
      <span className="uppercase tracking-widest text-mist">{k}</span>
      <span className="text-right font-medium">{v}</span>
    </div>
  );
}
