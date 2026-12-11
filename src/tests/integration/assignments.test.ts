import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { POST, PATCH, GET } from "@/app/api/v1/[...path]/route";
import { createUser, login } from "@/features/auth/service";
import {
  createAssignment,
  getAssignment,
  listAssignments,
  updateAssignment,
} from "@/features/assignments/service";
import { getDb } from "@/lib/db";
import type { User } from "@/types/domain";
const password = randomUUID() + randomUUID();
let directory: string,
  editor: User,
  reporter: User,
  producer: User,
  other: User,
  inactive: User,
  admin: User;
function minimal() {
  return {
    title: "Pauta mínima válida",
    briefing: "Apurar os dados e verificar as informações da cobertura.",
    desk: "Política",
    priority: "normal",
    assignee_id: reporter.id,
    editor_id: editor.id,
    deadline: new Date(Date.now() + 86400000).toISOString(),
  };
}
function complete() {
  return {
    ...minimal(),
    title: "Pauta completa de reportagem",
    content_type: "reportage",
    priority: "breaking",
    reporter_ids: [reporter.id],
    producer_id: producer.id,
    planned_at: new Date(Date.now() + 3600000).toISOString(),
    event: "Audiência pública",
    location: "Câmara municipal",
    link: "https://example.test/evento",
    accreditation: "Solicitar credencial",
    questions: "Qual o impacto do projeto?",
    planned_sources: "Portal de dados abertos",
    context: "Orçamento aprovado no ano anterior",
    deliverables: ["Texto", "Vídeo"],
    sensitive: true,
    risk: "Preservar identificação de entrevistados",
    embargo: new Date(Date.now() + 7200000).toISOString(),
    tags: "cidade, orçamento",
    checklist: [{ text: "Conferir dados", completed: false }],
    observations: "Revisar antes da entrega",
  };
}
beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), "assignments-test-"));
  process.env.DATABASE_PATH = join(directory, "db.sqlite");
  process.env.APP_ORIGIN = "http://localhost:3000";
  function person(role: User["role"], desk = "Política") {
    return createUser({ name: role, email: `${randomUUID()}@example.test`, password, role, desk });
  }
  editor = person("editor");
  reporter = person("reporter");
  producer = person("producer");
  other = person("reporter", "Economia");
  inactive = person("reporter");
  admin = person("admin");
  getDb().prepare("UPDATE users SET active=0 WHERE id=?").run(inactive.id);
});
afterAll(() => {
  getDb().close();
  rmSync(directory, { recursive: true, force: true });
});
describe("Criação e leitura real de pautas", () => {
  it("aceita a pauta mínima, preenche defaults e registra criador, horário e timeline", () => {
    const a = createAssignment(editor, minimal());
    expect(a).toMatchObject({
      created_by: editor.id,
      content_type: "news",
      reporter_ids: [],
      deliverables: [],
      producer_id: null,
      status: "draft",
      version: 1,
    });
    expect(a.id).toMatch(/^[a-f0-9-]{36}$/);
    expect(Date.parse(a.created_at)).toBeGreaterThan(0);
    expect(getDb().prepare("SELECT action FROM audit_events WHERE entity_id=?").all(a.id)).toEqual([
      expect.objectContaining({ action: "assignment.created" }),
    ]);
  });
  it("persiste todos os campos, deduplica destinatários e permite acesso à equipe", () => {
    const input = complete(),
      a = createAssignment(editor, input);
    expect(getAssignment(reporter, a.id)).toMatchObject(input);
    expect(getAssignment(producer, a.id).producer_name).toBe(producer.name);
    expect(listAssignments(producer).some((item) => item.id === a.id)).toBe(true);
    const recipients = getDb()
      .prepare("SELECT user_id FROM notifications WHERE href=?")
      .all(`/pautas/${a.id}`)
      .map((r) => r.user_id)
      .sort();
    expect(recipients).toEqual([editor.id, reporter.id, producer.id].sort());
    expect(() => getAssignment(other, a.id)).toThrow(/acesso/);
    expect(() => getAssignment(admin, a.id)).toThrow(/acesso/);
  });
  it.each(["title", "briefing", "desk", "assignee_id", "editor_id", "deadline"])(
    "recusa campo obrigatório vazio: %s",
    (field) => {
      expect(() => createAssignment(editor, { ...minimal(), [field]: "" })).toThrow();
    },
  );
  it.each(["invalid", "2027-01-01T12:00", "2020-01-01T00:00:00Z"])(
    "recusa prazo inválido ou passado: %s",
    (deadline) => {
      expect(() => createAssignment(editor, { ...minimal(), deadline })).toThrow();
    },
  );
  it.each(["embargo", "planned_at"])("recusa %s anterior ao horário atual", (field) => {
    expect(() =>
      createAssignment(editor, {
        ...minimal(),
        [field]: new Date(Date.now() - 1000).toISOString(),
      }),
    ).toThrow(/futuro/);
  });
  it("recusa responsável inexistente, inativo ou de outra editoria sem efeitos parciais", () => {
    const before = getDb().prepare("SELECT count(*) AS n FROM assignments").get()?.n;
    for (const id of [randomUUID(), inactive.id, other.id])
      expect(() => createAssignment(editor, { ...minimal(), assignee_id: id })).toThrow(
        /responsável ativo/,
      );
    expect(getDb().prepare("SELECT count(*) AS n FROM assignments").get()?.n).toBe(before);
  });
  it("valida papel e escopo de repórteres, produtor e editor", () => {
    for (const invalid of [
      { reporter_ids: [other.id] },
      { reporter_ids: [inactive.id] },
      { reporter_ids: [editor.id] },
      { producer_id: reporter.id },
      { editor_id: producer.id },
    ])
      expect(() => createAssignment(editor, { ...minimal(), ...invalid })).toThrow();
    expect(() => createAssignment(admin, minimal())).toThrow(/perfil/);
    expect(() => createAssignment(reporter, { ...minimal(), assignee_id: editor.id })).toThrow(
      /Somente editores/,
    );
  });
  it("rollback inclui pauta e equipe quando a notificação falha", () => {
    const db = getDb(),
      before = db.prepare("SELECT count(*) AS n FROM assignments").get()?.n;
    db.exec(
      "CREATE TRIGGER reject_assignment_notification BEFORE INSERT ON notifications BEGIN SELECT RAISE(ABORT,'test failure'); END;",
    );
    try {
      expect(() => createAssignment(editor, complete())).toThrow(/test failure/);
    } finally {
      db.exec("DROP TRIGGER reject_assignment_notification");
    }
    expect(db.prepare("SELECT count(*) AS n FROM assignments").get()?.n).toBe(before);
    expect(db.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
  });
  it("edita campos completos, preserva dados omitidos e exige versão atual", () => {
    const a = createAssignment(editor, complete());
    const b = updateAssignment(editor, a.id, {
      title: "Novo título confirmado",
      version: a.version,
    });
    expect(b).toMatchObject({
      ...complete(),
      title: "Novo título confirmado",
      deadline: a.deadline,
      embargo: a.embargo,
      planned_at: a.planned_at,
      version: 2,
    });
    expect(() => updateAssignment(editor, a.id, { title: "Sem versão válida" })).toThrow();
    expect(() => updateAssignment(editor, a.id, { version: a.version })).toThrow(/alterada/);
    expect(() => updateAssignment(producer, a.id, { version: b.version })).toThrow(/editar/);
  });
  it("permite corrigir texto de uma pauta vencida sem obrigar mudança do prazo", () => {
    const a = createAssignment(editor, minimal()),
      past = "2020-01-01T00:00:00.000Z";
    getDb().prepare("UPDATE assignments SET deadline=? WHERE id=?").run(past, a.id);
    expect(
      updateAssignment(editor, a.id, { version: a.version, title: "Título corrigido após prazo" })
        .deadline,
    ).toBe(past);
    expect(() =>
      updateAssignment(editor, a.id, { version: 2, deadline: "2021-01-01T00:00:00Z" }),
    ).toThrow(/futuro/);
  });
});
describe("API de pautas", () => {
  async function request(body: unknown, token: string, key: string) {
    return POST(
      new NextRequest("http://localhost:3000/api/v1/assignments", {
        method: "POST",
        headers: {
          Origin: "http://localhost:3000",
          "Content-Type": "application/json",
          Cookie: `newsroom_session=${token}`,
          "Idempotency-Key": key,
        },
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({ path: ["assignments"] }) },
    );
  }
  it("reenvio após resposta perdida retorna mesmo ID sem duplicar pauta, auditoria ou notificações", async () => {
    const token = login(editor.email, password).token,
      key = randomUUID(),
      body = complete();
    const first = await request(body, token, key);
    expect(first.status).toBe(201);
    const result = await first.json();
    const retry = await request(body, token, key);
    expect(retry.status).toBe(201);
    expect(await retry.json()).toEqual(result);
    expect(
      getDb().prepare("SELECT count(*) AS n FROM audit_events WHERE entity_id=?").get(result.id)?.n,
    ).toBe(1);
    expect(
      getDb()
        .prepare("SELECT count(*) AS n FROM notifications WHERE href=?")
        .get(`/pautas/${result.id}`)?.n,
    ).toBe(3);
    const response = await GET(
      new NextRequest(`http://localhost:3000/api/v1/assignments/${result.id}`, {
        headers: { Cookie: `newsroom_session=${token}` },
      }),
      { params: Promise.resolve({ path: ["assignments", result.id] }) },
    );
    expect(await response.json()).toMatchObject(body);
  });
  it("422 identifica o campo sem stack e PATCH detecta concorrência", async () => {
    const token = login(editor.email, password).token;
    const invalid = await request({ ...minimal(), assignee_id: randomUUID() }, token, randomUUID());
    expect(invalid.status).toBe(422);
    expect((await invalid.json()).error.fields).toHaveProperty("assignee_id");
    const a = createAssignment(editor, minimal());
    updateAssignment(editor, a.id, { version: 1, title: "Primeira edição persistida" });
    const response = await PATCH(
      new NextRequest(`http://localhost:3000/api/v1/assignments/${a.id}`, {
        method: "PATCH",
        headers: {
          Origin: "http://localhost:3000",
          "Content-Type": "application/json",
          Cookie: `newsroom_session=${token}`,
          "Idempotency-Key": randomUUID(),
        },
        body: JSON.stringify({ ...a, title: "Edição concorrente" }),
      }),
      { params: Promise.resolve({ path: ["assignments", a.id] }) },
    );
    expect(response.status).toBe(409);
  });
});
