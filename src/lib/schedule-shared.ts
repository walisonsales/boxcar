export const DAY_NAMES_PT = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

export const DAY_NAMES_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export const DEFAULT_SLOTS = [
  { start: "07:00", end: "08:30" },
  { start: "08:30", end: "10:00" },
  { start: "10:00", end: "11:30" },
  { start: "13:00", end: "14:30" },
  { start: "14:30", end: "16:00" },
  { start: "16:00", end: "18:00" },
];

export function slotsToString(slots: { start: string }[]): string {
  return slots.map((s) => s.start).join(",");
}

export function parseSlotsString(value: string): { start: string; end: string }[] {
  if (!value) return [];
  const starts = value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return DEFAULT_SLOTS.filter((s) => starts.includes(s.start));
}
