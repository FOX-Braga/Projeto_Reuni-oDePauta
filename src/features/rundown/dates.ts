export type DatePeriod = "today" | "tomorrow" | "week" | "range" | "all";
export function newsroomDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function dateRange(period: DatePeriod, now = new Date()) {
  const day = new Date(`${newsroomDate(now)}T12:00:00Z`);
  const iso = (date: Date) => date.toISOString().slice(0, 10);
  if (period === "today") return { from: iso(day), to: iso(day) };
  if (period === "tomorrow") {
    day.setUTCDate(day.getUTCDate() + 1);
    return { from: iso(day), to: iso(day) };
  }
  if (period === "week") {
    day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
    const from = iso(day);
    day.setUTCDate(day.getUTCDate() + 6);
    return { from, to: iso(day) };
  }
  return { from: "", to: "" };
}
export function durationLabel(seconds: number | null) {
  if (seconds === null) return "Ainda não iniciada";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return hours
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`
    : `${minutes}:${String(remainder).padStart(2, "0")}`;
}
