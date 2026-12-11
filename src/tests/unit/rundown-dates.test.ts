import { describe, expect, it } from "vitest";
import { dateRange, durationLabel, newsroomDate } from "@/features/rundown/dates";
describe("Períodos da redação e exibição de duração", () => {
  it("usa a data de São Paulo mesmo quando UTC já está no dia seguinte", () => {
    const now = new Date("2026-10-18T01:30:00Z");
    expect(newsroomDate(now)).toBe("2026-10-17");
    expect(dateRange("today", now)).toEqual({ from: "2026-10-17", to: "2026-10-17" });
  });
  it("amanhã cruza mês/ano e respeita ano bissexto", () => {
    expect(dateRange("tomorrow", new Date("2026-12-31T12:00:00Z"))).toEqual({
      from: "2027-01-01",
      to: "2027-01-01",
    });
    expect(dateRange("tomorrow", new Date("2028-02-28T12:00:00Z"))).toEqual({
      from: "2028-02-29",
      to: "2028-02-29",
    });
  });
  it("semana vai de segunda a domingo inclusive quando cruza o ano", () => {
    for (const date of ["2027-01-01", "2027-01-03", "2026-12-28"])
      expect(dateRange("week", new Date(`${date}T12:00:00Z`))).toEqual({
        from: "2026-12-28",
        to: "2027-01-03",
      });
    expect(dateRange("all")).toEqual({ from: "", to: "" });
    expect(dateRange("range")).toEqual({ from: "", to: "" });
  });
  it("diferencia execução não iniciada de duração zero e preserva segundos/horas", () => {
    expect(durationLabel(null)).toBe("Ainda não iniciada");
    expect(durationLabel(0)).toBe("0:00");
    expect(durationLabel(255)).toBe("4:15");
    expect(durationLabel(3661)).toBe("1:01:01");
  });
});
