"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import type { ServiceDto } from "@/lib/types";
import { formatBRL, formatDuration } from "@/lib/format";

interface FormState {
  id: string | null;
  name: string;
  description: string;
  price: string;
  durationMinutes: string;
  image: string;
  featured: boolean;
  active: boolean;
  sort: string;
}

const EMPTY: FormState = {
  id: null,
  name: "",
  description: "",
  price: "",
  durationMinutes: "90",
  image: "",
  featured: false,
  active: true,
  sort: "0",
};

export default function ServicesAdmin() {
  const [services, setServices] = useState<ServiceDto[]>([]);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/services");
    if (res.status === 401) return;
    const json = await res.json();
    setServices(json.services ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/services")
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setServices(json.services ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const startEdit = (s: ServiceDto) => {
    setForm({
      id: s.id,
      name: s.name,
      description: s.description,
      price: (s.priceCents / 100).toFixed(2).replace(".", ","),
      durationMinutes: String(s.durationMinutes),
      image: s.image ?? "",
      featured: s.featured,
      active: s.active,
      sort: String(s.sort),
    });
    setError("");
  };

  const save = async () => {
    setSaving(true);
    setError("");
    const priceNum = parseFloat(form.price.replace(",", "."));
    const payload = {
      name: form.name,
      description: form.description,
      priceCents: Math.round(priceNum * 100),
      durationMinutes: Number(form.durationMinutes),
      image: form.image,
      featured: form.featured,
      active: form.active,
      sort: Number(form.sort || 0),
    };
    try {
      const res = form.id
        ? await fetch(`/api/admin/services/${form.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/admin/services", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Erro ao salvar.");
        return;
      }
      setForm(EMPTY);
      load();
    } catch {
      setError("Erro de conexão.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (s: ServiceDto) => {
    if (!confirm(`Excluir o serviço "${s.name}"? As reservas vinculadas também serão excluídas.`)) return;
    await fetch(`/api/admin/services/${s.id}`, { method: "DELETE" });
    load();
  };

  return (
    <div>
      <h1 className="font-display text-4xl font-bold uppercase tracking-tight">Serviços</h1>
      <p className="mt-2 text-sm text-mist">
        Cadastre os serviços exibidos no site, com preço e duração.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[380px_1fr]">
        <div className="card h-fit p-6">
          <h2 className="font-display text-xl font-bold uppercase tracking-wide">
            {form.id ? "Editar serviço" : "Novo serviço"}
          </h2>
          <div className="mt-5 space-y-4">
            <Field label="Nome *">
              <input className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Lavagem Detalhada" />
            </Field>
            <Field label="Descrição *">
              <textarea className="field min-h-20 resize-y" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Preço (R$) *">
                <input className="field" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="120,00" inputMode="decimal" />
              </Field>
              <Field label="Duração (min) *">
                <input className="field" type="number" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
              </Field>
            </div>
            <Field label="Imagem (caminho)">
              <input className="field" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="/services/lavagem.svg" />
            </Field>
            <Field label="Ordem">
              <input className="field" type="number" value={form.sort} onChange={(e) => setForm({ ...form, sort: e.target.value })} />
            </Field>
            <div className="flex gap-6 pt-1">
              <Checkbox label="Em destaque" checked={form.featured} onChange={(v) => setForm({ ...form, featured: v })} />
              <Checkbox label="Ativo" checked={form.active} onChange={(v) => setForm({ ...form, active: v })} />
            </div>

            {error && <p className="rounded-md border border-brand/40 bg-brand-soft px-3 py-2 text-sm">{error}</p>}

            <div className="flex gap-3">
              <button type="button" className="btn btn-brand flex-1 disabled:opacity-50" disabled={saving || !form.name || !form.description || !form.price || !form.durationMinutes} onClick={save}>
                {saving ? "Salvando..." : form.id ? "Salvar alterações" : "Criar serviço"}
              </button>
              {form.id && (
                <button type="button" className="btn btn-ghost" onClick={() => { setForm(EMPTY); setError(""); }}>
                  Cancelar
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {services.map((s) => (
            <div key={s.id} className="card flex flex-wrap items-center gap-4 p-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`font-display text-lg font-bold uppercase ${s.active ? "" : "text-mist line-through"}`}>
                    {s.name}
                  </span>
                  {s.featured && <span className="chip border-brand/40 text-brand">Destaque</span>}
                </div>
                <div className="mt-1 text-sm text-mist">
                  {formatBRL(s.priceCents)} · {formatDuration(s.durationMinutes)}
                </div>
              </div>
              <div className="flex gap-2">
                <Link href={`/agendar?servico=${s.slug}`} target="_blank" className="btn btn-ghost !px-3 !py-2 !text-[10px]">
                  Ver
                </Link>
                <button type="button" className="btn btn-ghost !px-3 !py-2 !text-[10px]" onClick={() => startEdit(s)}>
                  Editar
                </button>
                <button type="button" className="btn btn-ghost !px-3 !py-2 !text-[10px] hover:!border-brand hover:!text-brand" onClick={() => remove(s)}>
                  Excluir
                </button>
              </div>
            </div>
          ))}
          {services.length === 0 && (
            <p className="rounded-lg border border-dashed border-line p-10 text-center text-sm text-mist">
              Nenhum serviço cadastrado.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-mist">{label}</label>
      {children}
    </div>
  );
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-mist">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-[#c23b33]" />
      {label}
    </label>
  );
}
