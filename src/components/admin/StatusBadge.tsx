export default function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "border-amber-500/50 text-amber-400",
    confirmed: "border-emerald-500/50 text-emerald-400",
    cancelled: "border-line text-mist",
  };
  const labels: Record<string, string> = {
    pending: "Pendente",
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
