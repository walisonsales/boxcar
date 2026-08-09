import { prisma } from "./db";
export { DAY_NAMES_PT, DAY_NAMES_SHORT } from "./schedule-shared";
import { DEFAULT_SLOTS, parseSlotsString } from "./schedule-shared";

export interface Slot {
  start: string;
  end: string;
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function toHHMM(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayLocal(): string {
  return toDateStr(new Date());
}

export function dateToDayOfWeek(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
}

export function parseDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Calcula os horários disponíveis para um serviço em uma data.
 * - As janelas de início são fixas (07:00, 08:30, 10:00, 13:00, 14:30, 16:00),
 *   e o admin pode habilitar/desabilitar cada uma por dia (enabledSlots).
 * - Serviços que excedem fullDayMinutes ocupam o dia inteiro (manhã até fim da tarde).
 * - Demais serviços só podem começar nas janelas habilitadas e precisam caber
 *   inteiros na manhã (até almoço) ou na tarde (até o fim).
 * - O dia atual não permite horários já passados.
 */
export async function availableSlots(
  serviceDuration: number,
  dateStr: string,
  dayRules?: {
    enabled: boolean;
    morningStart: string;
    morningEnd: string;
    afternoonStart: string;
    afternoonEnd: string;
    startIncrementMinutes: number;
    fullDayMinutes: number;
    enabledSlots?: string;
  },
): Promise<Slot[]> {
  const rules =
    dayRules ??
    (await prisma.workingDay.findUnique({
      where: { dayOfWeek: dateToDayOfWeek(dateStr) },
    }));

  if (!rules || !rules.enabled) return [];

  const bookings = await prisma.booking.findMany({
    where: { date: dateStr, status: { not: "cancelled" } },
  });

  const taken = (start: number, end: number) =>
    bookings.some((b) =>
      overlaps(start, end, toMinutes(b.startTime), toMinutes(b.endTime)),
    );

  const morningStart = toMinutes(rules.morningStart);
  const morningEnd = toMinutes(rules.morningEnd);
  const afternoonStart = toMinutes(rules.afternoonStart);
  const afternoonEnd = toMinutes(rules.afternoonEnd);

  // Janelas de início habilitadas pelo admin (padrão: todas as 6).
  const enabledStarts =
    rules.enabledSlots !== undefined
      ? parseSlotsString(rules.enabledSlots).map((s) => toMinutes(s.start))
      : [
          ...DEFAULT_SLOTS.map((s) => toMinutes(s.start)),
        ];

  const isFullDay = serviceDuration > rules.fullDayMinutes;

  if (enabledStarts.length === 0) return [];

  if (isFullDay) {
    if (bookings.length > 0) return [];
    return [{ start: rules.morningStart, end: rules.afternoonEnd }];
  }

  const isToday = dateStr === todayLocal();
  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const starts: number[] = [];
  for (const t of enabledStarts) {
    if (t >= morningStart && t < morningEnd) starts.push(t);
    if (t >= afternoonStart && t < afternoonEnd && !starts.includes(t)) starts.push(t);
  }

  const slots: Slot[] = [];
  for (const t of starts) {
    if (isToday && t <= nowMinutes) continue;
    const end = t + serviceDuration;
    const fitsMorning = t >= morningStart && end <= morningEnd;
    const fitsAfternoon = t >= afternoonStart && end <= afternoonEnd;
    if (!fitsMorning && !fitsAfternoon) continue;
    if (taken(t, end)) continue;
    slots.push({ start: toHHMM(t), end: toHHMM(end) });
  }

  return slots;
}
