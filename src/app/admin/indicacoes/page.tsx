"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { GiftDto, ReferralDto } from "@/lib/types";
import { formatBRL, formatDateShortPt } from "@/lib/format";

interface ReferralRow extends ReferralDto {
  bookingTotalCents: number;
}

interface Payload {
  enabled: boolean;
  gifts: GiftDto[];
  referrals: ReferralRow[];
}

const EMPTY_PAYLOAD: Payload = { enabled: false, gifts: [], referrals: [] };

export default function IndicacoesAdmin() {
  const [data, setData] = useState<Payload>(EMPTY_PAYLOAD);
  const [loaded, setLoaded] = useState(false);
  const [msg, setMsg] = useState("");
  const [giftForm, setGiftForm] = useState({ name: "", description: "" });
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/referrals");
    if (res.status === 401) return;
    const json = await res.json();
    setData({
      enabled: json.enabled === true,
      gifts: json.gifts ?? [],
      referrals: json.referrals ?? [],
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/referrals")
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        setData({
          enabled: json.enabled === true,
          gifts: json.gifts ?? [],
          referrals: json.referrals ?? [],
        });
        setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const flash = (text: string) => {
    setMsg(text);
    setTimeout(() => setMsg(""), 3000);
  };

  const toggle = async () => {
    const next = !data.enabled;
    setData((d) => ({ ...d, enabled: next }));
    const res = await fetch("/api/admin/referrals", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: next }),
    });
    if (res.ok) {
      flash(next ? "Programa de indicação ativado." : "Programa desativado.");
    } else {
      setData((d) => ({ ...d, enabled: !next }));
    }
  };

  const createGift = async () => {
    if (!giftForm.name.trim()) {
      setError("Informe o nome do brinde.");
      return;
    }
    setError("");
    const res = await fetch("/api/admin/gifts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(giftForm),
    });
    if (!res.ok) {
      const json = await res.json();
      setError(json.error ?? "Erro ao criar brinde.");
      return;
    }
    setGiftForm({ name: "", description: "" });
    load();
  };

  const toggleGift = async (g: GiftDto) => {
    await fetch(`/api/admin/gifts/${g.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !g.active }),
    });
    load();
  };

  const removeGift = async (g: GiftDto) => {
    if (!confirm(`Excluir o brinde "${g.name}"?`)) return;
    await fetch(`/api/admin/gifts/${g.id}`, { method: "DELETE" });
    load();
  };

  const reward = async (r: ReferralRow, giftId: string) => {
    if (!giftId) return;
    const res = await fetch("/api/admin/referrals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: r.id, giftId }),
    });
    if (res.ok) {
      flash("Brinde entregue!");
      load();
    } else {
      const json = await res.json();
      flash(json.error ?? "Erro ao entregar brinde.");
    }
  };

  const pending = data.referrals.filter((r) => r.status === "pending");
  const rewarded = data.referrals.filter((r) => r.status === "rewarded");
  const activeGifts = data.gifts.filter((g) => g.active);

  if (!loaded) {
    return <p className="py-10 text-sm text-mist">Carregando...</p>;
  }

  return (
    <div>
      <h1 className="font-display text-4xl font-bold uppercase tracking-tight">Indicação</h1>
      <p className="mt-2 max-w-2xl text-sm text-mist">
        Programa &quot;indique e ganhe&quot;: o cliente compartilha um link com o seu
        número; quando a pessoa indicada agendar, a indicação aparece aqui para
        você entregar um brinde (serviço sem custo).
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-4 rounded-lg border border-line bg-coal p-5">
        <div className="flex-1">
          <div className="font-display text-lg font-bold uppercase tracking-wide">
            Programa de indicação
          </div>
          <p className="mt-1 text-sm text-mist">
            {data.enabled
              ? 'Ativo — clientes veem o link de indicação em "Minha área".'
              : "Desativado — clientes não veem o link de indicação."}
          </p>
        </div>
        <button
          type="button"
          onClick={toggle}
          className={`btn ${data.enabled ? "btn-ghost" : "btn-brand"}`}
        >
          {data.enabled ? "Desativar programa" : "Ativar programa"}
        </button>
      </div>

      {msg && (
        <p className="mt-4 rounded-md border border-brand/40 bg-brand-soft px-3 py-2 text-sm">
          {msg}
        </p>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[380px_1fr]">
        <div className="card h-fit p-6">
          <h2 className="font-display text-xl font-bold uppercase tracking-wide">
            Brindes (serviços sem custo)
          </h2>
          <p className="mt-1 text-xs text-mist">
            Cadastre os brindes que serão entregues nas indicações.
          </p>
          <div className="mt-5 space-y-4">
            <Field label="Nome *">
              <input
                className="field"
                value={giftForm.name}
                onChange={(e) => setGiftForm({ ...giftForm, name: e.target.value })}
                placeholder="Ex.: Cera automotiva grátis"
              />
            </Field>
            <Field label="Descrição">
              <textarea
                className="field min-h-16 resize-y"
                value={giftForm.description}
                onChange={(e) => setGiftForm({ ...giftForm, description: e.target.value })}
                placeholder="Ex.: Aplicação de cera para o novo indicado"
              />
            </Field>
            {error && (
              <p className="rounded-md border border-brand/40 bg-brand-soft px-3 py-2 text-sm">{error}</p>
            )}
            <button
              type="button"
              className="btn btn-brand w-full disabled:opacity-50"
              disabled={!giftForm.name.trim()}
              onClick={createGift}
            >
              Cadastrar brinde
            </button>
          </div>

          <div className="mt-6 space-y-2">
            {data.gifts.map((g) => (
              <div key={g.id} className="flex items-center gap-3 rounded-md border border-line p-3">
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-semibold ${g.active ? "" : "text-mist line-through"}`}>
                    {g.name}
                  </div>
                  {g.description && (
                    <div className="truncate text-xs text-mist">{g.description}</div>
                  )}
                </div>
                <button
                  type="button"
                  className="text-[10px] font-semibold uppercase tracking-widest text-mist hover:text-brand"
                  onClick={() => toggleGift(g)}
                >
                  {g.active ? "Inativar" : "Ativar"}
                </button>
                <button
                  type="button"
                  className="text-[10px] font-semibold uppercase tracking-widest text-mist hover:text-brand"
                  onClick={() => removeGift(g)}
                >
                  Excluir
                </button>
              </div>
            ))}
            {data.gifts.length === 0 && (
              <p className="rounded-md border border-dashed border-line p-6 text-center text-xs text-mist">
                Nenhum brinde cadastrado.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-8">
          <div>
            <h2 className="font-display text-xl font-bold uppercase tracking-wide">
              Aguardando entrega ({pending.length})
            </h2>
            <div className="mt-4 space-y-3">
              {pending.map((r) => (
                <ReferralCard key={r.id} r={r} gifts={activeGifts} onReward={reward} />
              ))}
              {pending.length === 0 && (
                <p className="rounded-lg border border-dashed border-line p-8 text-center text-sm text-mist">
                  Nenhuma indicação pendente.
                </p>
              )}
            </div>
          </div>

          {rewarded.length > 0 && (
            <div>
              <h2 className="font-display text-xl font-bold uppercase tracking-wide">
                Brindes entregues ({rewarded.length})
              </h2>
              <div className="mt-4 space-y-2">
                {rewarded.map((r) => (
                  <div key={r.id} className="card flex flex-wrap items-center gap-3 p-4 text-sm">
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold">{r.referrerPhone}</span>
                      <span className="text-mist"> indicou {r.clientName || r.clientPhone}</span>
                      {r.bookingDate && (
                        <span className="text-mist"> · {formatDateShortPt(r.bookingDate.slice(0, 10))}</span>
                      )}
                    </div>
                    <span className="chip border-emerald-500/50 text-emerald-400">{r.giftName}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ReferralCard({
  r,
  gifts,
  onReward,
}: {
  r: ReferralRow;
  gifts: GiftDto[];
  onReward: (r: ReferralRow, giftId: string) => void;
}) {
  const [giftId, setGiftId] = useState("");
  return (
    <div className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm">
          <span className="font-semibold">{r.referrerPhone}</span>
          <span className="text-mist"> indicou </span>
          <span className="font-semibold">{r.clientName || r.clientPhone}</span>
          {r.bookingDate && (
            <span className="text-mist">
              {" "}· {formatDateShortPt(r.bookingDate.slice(0, 10))} · {formatBRL(r.bookingTotalCents)}
            </span>
          )}
        </div>
        <span className="chip border-amber-500/50 text-amber-400">Pendente</span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <select
          className="field !w-auto !py-2 text-sm"
          value={giftId}
          onChange={(e) => setGiftId(e.target.value)}
        >
          <option value="">Escolha o brinde...</option>
          {gifts.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn btn-brand !py-2 text-xs"
          disabled={!giftId}
          onClick={() => onReward(r, giftId)}
        >
          Entregar brinde
        </button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-mist">
        {label}
      </label>
      {children}
    </div>
  );
}