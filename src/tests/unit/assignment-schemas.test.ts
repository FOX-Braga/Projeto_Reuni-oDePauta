import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { assignmentSchema } from "@/schemas";
import { contentTypes } from "@/features/assignments/fields";
import { priorities } from "@/types/domain";
const minimal = () => ({
  title: "Pauta válida",
  briefing: "Briefing detalhado da cobertura.",
  desk: "Política",
  priority: "normal",
  assignee_id: randomUUID(),
  editor_id: randomUUID(),
  deadline: new Date(Date.now() + 86400000).toISOString(),
});
describe("Campos de criação de pauta", () => {
  it("aceita os treze tipos de conteúdo e cinco prioridades", () => {
    for (const content_type of contentTypes)
      expect(assignmentSchema.safeParse({ ...minimal(), content_type }).success).toBe(true);
    for (const priority of priorities)
      expect(assignmentSchema.safeParse({ ...minimal(), priority }).success).toBe(true);
  });
  it("rejeita tipo/prioridade desconhecidos e links executáveis", () => {
    for (const invalid of [
      { content_type: "unknown" },
      { priority: "unknown" },
      { link: "javascript:alert(1)" },
      { link: "file:///secret" },
    ])
      expect(assignmentSchema.safeParse({ ...minimal(), ...invalid }).success).toBe(false);
  });
  it("rejeita equipe repetida, checklist vazio e listas acima dos limites", () => {
    const id = randomUUID();
    for (const invalid of [
      { reporter_ids: [id, id] },
      { checklist: [{ text: " ", completed: false }] },
      { deliverables: Array(31).fill("Texto") },
      { checklist: Array(51).fill({ text: "Item", completed: false }) },
    ])
      expect(assignmentSchema.safeParse({ ...minimal(), ...invalid }).success).toBe(false);
  });
});
