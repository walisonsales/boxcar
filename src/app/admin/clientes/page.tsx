"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { ClientDto, VehicleTypeDto } from "@/lib/types";
import { formatDateShortPt } from "@/lib/format";

interface EditForm {
  phone: string;
  name: string;
  address: string;
  vehicleType: string;
  vehicleInfo: string;
  notes: string;
}

export default function ClientsAdmin() {
  const [clients, setClients] = useState<ClientDto[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<VehicleTypeDto[]>([]);
  const [editing, setEditing] = useState<EditForm | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => {
    fetch("/api/admin/clients", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setClients(j.clients ?? []));
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/admin/clients", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/admin/vehicle-types", { cache: "no-store" }).then((r) => r.json()),
    ]).then(([c, v]) => {
      if (!cancelled) {
        setClients(c.clients ?? []);
        setVehicleTypes(v.types ?? []);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const startEdit = (c: ClientDto) => {
    setEditing({
      phone: c.phone,
      name: c.name,
      address: c.address,
      vehicleType: c.vehicleType,
      vehicleInfo: c.vehicleInfo,
      notes: c.notes,
    });
    setError("");
  };

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/clients/${editing.phone}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Erro ao salvar.");
        return;
      }
      setEditing(null);
      load();
    } catch {
      setError("Erro de conexão.");
    } finally {
      setSaving(false);
    }
  };

  const late = clients.filter((c) => c.daysSince !== null && c.daysSince > 30);

  return (
    <div>
      <h1 className="font-display text-4xl font-bold uppercase tracking-tight">Clientes</h1>
      <p className="mt-2 text-sm text-mist">
        {clients.length} cliente{clients.length !== 1 ? "s" : ""} ·{" "}
        <span className="text-brand">{late.length} há mais de 30 dias sem lavar</span>
      </p>

      {late.length > 0 && (
        <div className="mt-6 rounded-md border border-brand/40 bg-brand-soft px-4 py-3 text-sm">
          <span className="font-semibold text-brand">Lembrete:</span>{" "}
          {late.length} cliente{late.length > 1 ? "s" : ""} não lava{late.length > 1 ? "m" : ""} o
          veículo há mais de 30 dias — vale uma mensagem de retorno!
        </div>
      )}

      {editing && (
        <div className="card mt-6 p-6">
          <h2 className="font-display text-xl font-bold uppercase tracking-wide">
            Dados do cliente · {editing.phone}
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Field label="Nome completo">
              <input
                className="field"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="Nome do cliente"
              />
            </Field>
            <Field label="Tipo de veículo">
              <select
                className="field"
                value={editing.vehicleType}
                onChange={(e) => setEditing({ ...editing, vehicleType: e.target.value })}
              >
                <option value="">Selecione</option>
                {vehicleTypes.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Dados do veículo (modelo/cor/placa)">
              <input
                className="field"
                value={editing.vehicleInfo}
                onChange={(e) => setEditing({ ...editing, vehicleInfo: e.target.value })}
                placeholder="Ex.: Onix branco 2022, placa QWE-1A23"
              />
            </Field>
            <Field label="Endereço">
              <input
                className="field"
                value={editing.address}
                onChange={(e) => setEditing({ ...editing, address: e.target.value })}
                placeholder="Rua, número e bairro"
              />
            </Field>
            <Field label="Observações">
              <textarea
                className="field min-h-16 resize-y"
                value={editing.notes}
                onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                placeholder="Anotações internas"
              />
            </Field>
          </div>
          {error && (
            <p className="mt-3 rounded-md border border-brand/40 bg-brand-soft px-3 py-2 text-sm">{error}</p>
          )}
          <div className="mt-5 flex gap-3">
            <button
              type="button"
              className="btn btn-brand disabled:opacity-50"
              disabled={saving}
              onClick={save}
            >
              {saving ? "Salvando..." : "Salvar dados"}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setEditing(null);
                setError("");
              }}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div className="mt-6 overflow-x-auto rounded-lg border border-line md:block hidden">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="border-b border-line bg-coal text-xs uppercase tracking-widest text-mist">
            <tr>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Veículo</th>
              <th className="px-4 py-3">Endereço</th>
              <th className="px-4 py-3">Última lavagem</th>
              <th className="px-4 py-3">Dias sem lavar</th>
              <th className="px-4 py-3">Reservas</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c.phone} className="border-b border-line last:border-0">
                <td className="px-4 py-3">
                  <div className="font-semibold">{c.name || "—"}</div>
                  <a
                    href={`https://wa.me/${c.phone}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-brand hover:underline"
                  >
                    {c.phone}
                  </a>
                  {!c.hasAccount && (
                    <span className="ml-2 text-[10px] uppercase tracking-widest text-mist">
                      só reserva
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-mist">
                  {[c.vehicleType, c.vehicleInfo].filter(Boolean).join(" · ") ||
                    c.bookingVehicles.join(", ") ||
                    "—"}
                </td>
                <td className="px-4 py-3 text-mist">
                  {c.address || c.bookingAddresses.join(" | ") || "—"}
                </td>
                <td className="px-4 py-3">
                  {c.lastBooking ? formatDateShortPt(c.lastBooking) : "—"}
                </td>
                <td className="px-4 py-3">
                  {c.daysSince !== null && c.daysSince > 30 ? (
                    <span className="rounded-full border border-brand/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-brand">
                      {c.daysSince} dias
                    </span>
                  ) : c.daysSince !== null ? (
                    <span className="text-mist">{c.daysSince} dias</span>
                  ) : (
                    <span className="text-mist">—</span>
                  )}
                </td>
                <td className="px-4 py-3">{c.count}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    className="btn btn-ghost !px-3 !py-2 !text-[10px]"
                    onClick={() => startEdit(c)}
                  >
                    Editar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {clients.length === 0 && (
          <p className="p-10 text-center text-sm text-mist">
            Nenhum cliente ainda. Quando um cliente fizer login na Minha Área ou agendar,
            ele aparece aqui.
          </p>
        )}
      </div>

      <div className="mt-6 space-y-3 md:hidden">
        {clients.map((c) => (
          <div key={c.phone} className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold">{c.name || "—"}</div>
                <a
                  href={`https://wa.me/${c.phone}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-brand hover:underline"
                >
                  {c.phone}
                </a>
                {!c.hasAccount && (
                  <span className="ml-2 text-[10px] uppercase tracking-widest text-mist">
                    só reserva
                  </span>
                )}
              </div>
              <button
                type="button"
                className="btn btn-ghost shrink-0 !px-3 !py-2 !text-[10px]"
                onClick={() => startEdit(c)}
              >
                Editar
              </button>
            </div>
            <div className="mt-2 space-y-0.5 text-xs text-mist">
              <div>
                Veículo:{" "}
                <span className="text-bone">
                  {[c.vehicleType, c.vehicleInfo].filter(Boolean).join(" · ") ||
                    c.bookingVehicles.join(", ") ||
                    "—"}
                </span>
              </div>
              <div>
                Endereço:{" "}
                <span className="text-bone">
                  {c.address || c.bookingAddresses.join(" | ") || "—"}
                </span>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs">
              <span className="text-mist">
                {c.lastBooking ? `Última lavagem: ${formatDateShortPt(c.lastBooking)}` : "Sem lavagens"} · {c.count} reserva{c.count !== 1 ? "s" : ""}
              </span>
              {c.daysSince !== null && c.daysSince > 30 && (
                <span className="rounded-full border border-brand/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-brand">
                  {c.daysSince} dias sem lavar
                </span>
              )}
            </div>
          </div>
        ))}
        {clients.length === 0 && (
          <p className="rounded-lg border border-dashed border-line p-10 text-center text-sm text-mist">
            Nenhum cliente ainda.
          </p>
        )}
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
