"use client";

import { useCallback, useEffect, useState } from "react";
import type { VehicleTypeDto } from "@/lib/types";

export default function VehicleTypesAdmin() {
  const [types, setTypes] = useState<VehicleTypeDto[]>([]);
  const [name, setName] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/vehicle-types");
    if (res.status === 401) return;
    const json = await res.json();
    setTypes(json.types ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/vehicle-types")
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setTypes(json.types ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async () => {
    setSaving(true);
    setError("");
    const payload = { name, active: true };
    try {
      const res = editId
        ? await fetch(`/api/admin/vehicle-types/${editId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/admin/vehicle-types", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Erro ao salvar.");
        return;
      }
      setName("");
      setEditId(null);
      load();
    } catch {
      setError("Erro de conexão.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (t: VehicleTypeDto) => {
    if (!confirm(`Excluir o tipo de veículo "${t.name}"?`)) return;
    await fetch(`/api/admin/vehicle-types/${t.id}`, { method: "DELETE" });
    load();
  };

  return (
    <div>
      <h1 className="font-display text-4xl font-bold uppercase tracking-tight">Tipos de veículo</h1>
      <p className="mt-2 text-sm text-mist">
        Categorias disponíveis no formulário de agendamento (Sedan/Hatch, SUV,
        Caminhonete etc.).
      </p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[380px_1fr]">
        <div className="card h-fit p-6">
          <h2 className="font-display text-xl font-bold uppercase tracking-wide">
            {editId ? "Editar tipo" : "Novo tipo"}
          </h2>
          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-mist">
                Nome *
              </label>
              <input
                className="field"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: SUV Compacto"
              />
            </div>
            {error && (
              <p className="rounded-md border border-brand/40 bg-brand-soft px-3 py-2 text-sm">{error}</p>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                className="btn btn-brand flex-1 disabled:opacity-50"
                disabled={saving || !name.trim()}
                onClick={save}
              >
                {saving ? "Salvando..." : editId ? "Salvar alterações" : "Adicionar tipo"}
              </button>
              {editId && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setEditId(null);
                    setName("");
                    setError("");
                  }}
                >
                  Cancelar
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          {types.map((t, idx) => (
            <div key={t.id} className="card flex items-center justify-between gap-4 p-4">
              <div className="flex items-center gap-3">
                <span className="w-5 text-right text-xs text-mist">{idx + 1}.</span>
                <span className={`font-display text-lg font-bold uppercase ${t.active ? "" : "text-mist line-through"}`}>
                  {t.name}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-ghost !px-3 !py-2 !text-[10px]"
                  onClick={() => {
                    setEditId(t.id);
                    setName(t.name);
                    setError("");
                  }}
                >
                  Editar
                </button>
                <button
                  type="button"
                  className="btn btn-ghost !px-3 !py-2 !text-[10px] hover:!border-brand hover:!text-brand"
                  onClick={() => remove(t)}
                >
                  Excluir
                </button>
              </div>
            </div>
          ))}
          {types.length === 0 && (
            <p className="rounded-lg border border-dashed border-line p-10 text-center text-sm text-mist">
              Nenhum tipo de veículo cadastrado.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
