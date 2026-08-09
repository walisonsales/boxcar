"use client";

import { useEffect, useState } from "react";
import type { DayRulesDto } from "@/lib/types";
import { DAY_NAMES_PT, DEFAULT_SLOTS, parseSlotsString, slotsToString } from "@/lib/schedule-shared";

export default function HoursAdmin() {
  const [days, setDays] = useState<DayRulesDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/admin/hours");
      const json = await res.json();
      setDays(json.days ?? []);
      setLoading(false);
    })();
  }, []);

  const update = (dayOfWeek: number, patch: Partial<DayRulesDto>) => {
    setDays((prev) => prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, ...patch } : d)));
  };

  const toggleSlot = (dayOfWeek: number, start: string) => {
    setDays((prev) => prev.map((d) => {
      if (d.dayOfWeek !== dayOfWeek) return d;
      const enabled = parseSlots(d.enabledSlots);
      const on = enabled.some((s) => s.start === start);
      const next = on
        ? enabled.filter((s) => s.start !== start)
        : [...enabled, { start, end: "" }].sort((a, b) => a.start.localeCompare(b.start));
      return { ...d, enabledSlots: slotsToString(next) };
    }));
  };

  const save = async () => {
    setSaving(true);
    setMsg("");
    const res = await fetch("/api/admin/hours", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ days }),
    });
    const json = await res.json();
    setSaving(false);
    if (res.ok) {
      setMsg("Horários salvos com sucesso.");
      setTimeout(() => setMsg(""), 3000);
    } else {
      setMsg(json.error ?? "Erro ao salvar.");
    }
  };

  if (loading) {
    return <p className="py-10 text-sm text-mist">Carregando...</p>;
  }

  return (
    <div>
      <h1 className="font-display text-4xl font-bold uppercase tracking-tight">Horários</h1>
      <p className="mt-2 text-sm text-mist">
        Habilite ou desabilite as janelas de atendimento em cada dia da semana.
      </p>

      <div className="mt-8 space-y-3">
        {days.map((d) => (
          <div key={d.dayOfWeek} className={`card p-5 ${d.enabled ? "" : "opacity-50"}`}>
            <label className="flex cursor-pointer items-center gap-4 text-sm">
              <input
                type="checkbox"
                checked={d.enabled}
                onChange={(e) => update(d.dayOfWeek, { enabled: e.target.checked })}
                className="accent-[#c23b33]"
              />
              <span className="font-display text-lg font-bold uppercase">
                {DAY_NAMES_PT[d.dayOfWeek]}
              </span>
            </label>

            {d.enabled && (
              <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {DEFAULT_SLOTS.map((slot) => {
                  const on = parseSlots(d.enabledSlots).some((s) => s.start === slot.start);
                  return (
                    <label
                      key={slot.start}
                      className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2.5 text-sm transition-all ${
                        on ? "border-brand/60 bg-brand/10 text-bone" : "border-line text-mist"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => toggleSlot(d.dayOfWeek, slot.start)}
                        className="accent-[#c23b33]"
                      />
                      <span>
                        {slot.start}h às {slot.end}h
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-8 flex items-center gap-4">
        <button type="button" className="btn btn-brand" onClick={save} disabled={saving}>
          {saving ? "Salvando..." : "Salvar horários"}
        </button>
        {msg && <span className="text-sm text-mist">{msg}</span>}
      </div>
    </div>
  );
}

function parseSlots(value: string): { start: string; end: string }[] {
  return parseSlotsString(value ?? "");
}
