"use client";

import { useCallback, useEffect, useState } from "react";
import type { BookingDto } from "@/lib/types";
import { formatBRL, formatDateShortPt } from "@/lib/format";
import StatusBadge from "@/components/admin/StatusBadge";

type Filter = "all" | "pending" | "confirmed" | "cancelled";

function googleCalendarUrl(b: BookingDto): string {
  const d = b.date.replace(/-/g, "");
  const start = `${d}T${b.startTime.replace(":", "")}00`;
  const end = `${d}T${b.endTime.replace(":", "")}00`;
  const text = encodeURIComponent(`Box Car — ${b.clientName}`);
  const details = encodeURIComponent(b.items.map((i) => i.name).join(", "));
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${start}/${end}&details=${details}`;
}

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "pending", label: "Pendentes" },
  { id: "confirmed", label: "Confirmadas" },
  { id: "cancelled", label: "Canceladas" },
];

export default function BookingsAdmin() {
  const [bookings, setBookings] = useState<BookingDto[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/bookings?status=" + filter, { cache: "no-store" });
    const json = await res.json();
    setBookings(json.bookings ?? []);
    setLoading(false);
  }, [filter]);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/bookings?status=${filter}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) {
          setBookings(json.bookings ?? []);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [filter]);

  const setStatus = async (id: string, status: string) => {
    await fetch(`/api/admin/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setLoading(true);
    load();
  };

  return (
    <div>
      <h1 className="font-display text-4xl font-bold uppercase tracking-tight">Reservas</h1>
      <p className="mt-2 text-sm text-mist">
        Confirme ou cancele as reservas dos clientes.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => {
              setLoading(true);
              setFilter(f.id);
            }}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-widest transition-colors ${
              filter === f.id
                ? "border-brand bg-brand text-white"
                : "border-line text-mist hover:border-brand/60"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="py-10 text-sm text-mist">Carregando...</p>
      ) : bookings.length === 0 ? (
        <p className="mt-8 rounded-lg border border-dashed border-line p-10 text-center text-sm text-mist">
          Nenhuma reserva {filter !== "all" ? `com status "${FILTERS.find((f) => f.id === filter)?.label.toLowerCase()}"` : ""} encontrada.
        </p>
      ) : (
        <div className="mt-6 space-y-3">
          {bookings.map((b) => (
            <div key={b.id} className={`card p-5 ${b.status === "cancelled" ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-display text-lg font-bold uppercase">
                      {b.clientName}
                    </span>
                    <StatusBadge status={b.status} />
                  </div>
                  <div className="mt-1.5 text-sm text-mist">
                    {formatDateShortPt(b.date)} · {b.startTime} – {b.endTime}
                  </div>
                  <div className="mt-2 space-y-0.5 text-sm">
                    <div>
                      <span className="text-mist">Serviços: </span>
                      {b.items.map((i) => i.name).join(", ")} ·{" "}
                      {formatBRL(b.items.reduce((acc, i) => acc + i.priceCents, 0))}
                    </div>
                    {b.vehicle && (
                    <div>
                      <span className="text-mist">Veículo: </span>
                      {b.vehicle}
                    </div>
                  )}
                    {b.address && (
                      <div>
                        <span className="text-mist">Endereço: </span>
                        {b.address}
                      </div>
                    )}
                    {b.delivery === "leva-e-traz" && (
                      <div>
                        <span className="text-mist">Forma: </span>
                        <span className="text-brand">Leva e Traz</span>
                      </div>
                    )}
                    <div>
                      <span className="text-mist">WhatsApp: </span>
                      <a
                        href={`https://wa.me/${b.clientPhone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand hover:underline"
                      >
                        {b.clientPhone}
                      </a>
                    </div>
                    {b.notes && (
                      <div>
                        <span className="text-mist">Obs.: </span>
                        {b.notes}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {b.status !== "cancelled" && (
                    <a
                      href={googleCalendarUrl(b)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-ghost !px-4 !py-2 !text-[11px]"
                    >
                      Google Agenda
                    </a>
                  )}
                  {b.status !== "confirmed" && (
                    <button type="button" className="btn btn-brand !px-4 !py-2 !text-[11px]" onClick={() => setStatus(b.id, "confirmed")}>
                      Confirmar
                    </button>
                  )}
                  {b.status !== "pending" && (
                    <button type="button" className="btn btn-ghost !px-4 !py-2 !text-[11px]" onClick={() => setStatus(b.id, "pending")}>
                      Reabrir
                    </button>
                  )}
                  {b.status !== "cancelled" && (
                    <button type="button" className="btn btn-ghost !px-4 !py-2 !text-[11px] hover:!border-brand hover:!text-brand" onClick={() => setStatus(b.id, "cancelled")}>
                      Cancelar
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
