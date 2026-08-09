"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { SiteConfigDto } from "@/lib/types";

const EMPTY: SiteConfigDto = {
  businessName: "",
  whatsapp: "",
  instagram: "",
  phone: "",
  address: "",
  hoursNote: "",
  heroTitle: "",
  heroSubtitle: "",
  aboutTitle: "",
  aboutText: "",
  pixKey: "",
  referralEnabled: false,
  whatsappApiToken: "",
  whatsappApiPhone: "",
  pixWebhookSecret: "",
};

export default function ConfigAdmin() {
  const [form, setForm] = useState<SiteConfigDto>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/admin/config");
      const json = await res.json();
      if (json.config) {
        const c = json.config;
        setForm({
          businessName: c.businessName ?? "",
          whatsapp: c.whatsapp ?? "",
          instagram: c.instagram ?? "",
          phone: c.phone ?? "",
          address: c.address ?? "",
          hoursNote: c.hoursNote ?? "",
          heroTitle: c.heroTitle ?? "",
          heroSubtitle: c.heroSubtitle ?? "",
          aboutTitle: c.aboutTitle ?? "",
          aboutText: c.aboutText ?? "",
          pixKey: c.pixKey ?? "",
          referralEnabled: (c as Record<string, unknown>).referralEnabled === true,
          whatsappApiToken: c.whatsappApiToken ?? "",
          whatsappApiPhone: c.whatsappApiPhone ?? "",
          pixWebhookSecret: c.pixWebhookSecret ?? "",
        });
      }
      setLoaded(true);
    })();
  }, []);

  const set = (k: keyof SiteConfigDto, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    setSaving(true);
    setMsg("");
    const res = await fetch("/api/admin/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    setSaving(false);
    if (res.ok) {
      setMsg("Configurações salvas.");
      setTimeout(() => setMsg(""), 3000);
    } else {
      setMsg(json.error ?? "Erro ao salvar.");
    }
  };

  if (!loaded) {
    return <p className="py-10 text-sm text-mist">Carregando...</p>;
  }

  return (
    <div>
      <h1 className="font-display text-4xl font-bold uppercase tracking-tight">Configurações</h1>
      <p className="mt-2 text-sm text-mist">
        Dados da empresa usados no site, no rodapé e nos links de WhatsApp.
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <Field label="Nome da empresa">
            <input className="field" value={form.businessName} onChange={(e) => set("businessName", e.target.value)} />
          </Field>
          <Field label="WhatsApp (com DDD e 55 — ex.: 5568999999999)">
            <input className="field" value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="5568999999999" />
            <p className="mt-1 text-xs text-mist">
              Sem isso, o botão de confirmação via WhatsApp não aparece.
            </p>
          </Field>
          <Field label="Instagram">
            <input className="field" value={form.instagram} onChange={(e) => set("instagram", e.target.value)} />
          </Field>
          <Field label="Telefone">
            <input className="field" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </Field>
          <Field label="Endereço">
            <textarea className="field min-h-16 resize-y" value={form.address} onChange={(e) => set("address", e.target.value)} />
          </Field>
          <Field label="Texto de horários">
            <input className="field" value={form.hoursNote} onChange={(e) => set("hoursNote", e.target.value)} />
          </Field>
          <Field label="Chave PIX">
            <input className="field" value={form.pixKey} onChange={(e) => set("pixKey", e.target.value)} placeholder="68984021987" />
            <p className="mt-1 text-xs text-mist">
              Exibida no formulário de agendamento e na tela de confirmação.
            </p>
          </Field>

          <div className="rounded-lg border border-line p-4">
            <h3 className="font-display text-base font-bold uppercase tracking-wide text-brand">
              Pagamento PIX automático (opcional)
            </h3>
            <p className="mt-1 text-xs text-mist">
              Preencha quando conectar um provedor de PIX. A confirmação
              automática entra no ar pela URL:
            </p>
            <code className="mt-2 block rounded bg-ink px-3 py-2 text-xs break-all text-mist">
              https://SEU-DOMINIO/api/webhooks/pix
            </code>
            <div className="mt-4">
              <Field label="Senha do webhook (pixWebhookSecret)">
                <input className="field" value={form.pixWebhookSecret} onChange={(e) => set("pixWebhookSecret", e.target.value)} placeholder="senha-secreta" />
                <p className="mt-1 text-xs text-mist">
                  O provedor deve enviar essa senha em toda notificação.
                </p>
              </Field>
            </div>
          </div>

          <div className="rounded-lg border border-line p-4">
            <h3 className="font-display text-base font-bold uppercase tracking-wide text-brand">
              WhatsApp automático (opcional)
            </h3>
            <p className="mt-1 text-xs text-mist">
              Avisa você no WhatsApp quando houver nova reserva. É preciso da
              API oficial (Meta WhatsApp Cloud) — preencha quando tiver.
            </p>
            <div className="mt-4 space-y-4">
              <Field label="ID do número (Phone Number ID)">
                <input className="field" value={form.whatsappApiPhone} onChange={(e) => set("whatsappApiPhone", e.target.value)} placeholder="102345678901234" />
              </Field>
              <Field label="Token de acesso (Access Token)">
                <input className="field" value={form.whatsappApiToken} onChange={(e) => set("whatsappApiToken", e.target.value)} placeholder="EAA..." />
                <p className="mt-1 text-xs text-mist">
                  As mensagens são enviadas para o número &quot;WhatsApp&quot; acima.
                </p>
              </Field>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <Field label="Título do hero (início)">
            <input className="field" value={form.heroTitle} onChange={(e) => set("heroTitle", e.target.value)} />
          </Field>
          <Field label="Subtítulo do hero">
            <textarea className="field min-h-16 resize-y" value={form.heroSubtitle} onChange={(e) => set("heroSubtitle", e.target.value)} />
          </Field>
          <Field label="Título da seção Sobre">
            <input className="field" value={form.aboutTitle} onChange={(e) => set("aboutTitle", e.target.value)} />
          </Field>
          <Field label="Texto Sobre">
            <textarea className="field min-h-28 resize-y" value={form.aboutText} onChange={(e) => set("aboutText", e.target.value)} />
          </Field>
        </div>
      </div>

      <div className="mt-8 flex items-center gap-4">
        <button type="button" className="btn btn-brand" onClick={save} disabled={saving}>
          {saving ? "Salvando..." : "Salvar configurações"}
        </button>
        {msg && <span className="text-sm text-mist">{msg}</span>}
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
