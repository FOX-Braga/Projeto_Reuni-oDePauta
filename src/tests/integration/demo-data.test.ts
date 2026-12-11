import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
import { seedDemo, demoAccounts } from "../../../scripts/demo-data";
import { getDb } from "@/lib/db";
import { createUser, login, logout, sessionUser } from "@/features/auth/service";
import { createStory, listStories, publicStory } from "@/features/stories/service";
import { listSources } from "@/features/sources/service";
import { verifyPassword } from "@/lib/crypto";
import { roles, type User } from "@/types/domain";

let directory: string, existing: User, originalHash: string;
const password = randomUUID() + randomUUID(),
  existingPassword = randomUUID() + randomUUID();
function counts() {
  return Object.fromEntries(
    [
      "users",
      "assignments",
      "stories",
      "sources",
      "tasks",
      "assignment_notes",
      "notifications",
      "audit_events",
    ].map((table) => [
      table,
      Number(getDb().prepare(`SELECT count(*) AS n FROM ${table}`).get()?.n),
    ]),
  );
}
beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), "newsroom-demo-test-"));
  process.env.DATABASE_PATH = join(directory, "test.sqlite");
  existing = createUser({
    name: "Usuário existente",
    email: "existing@example.test",
    role: "chief",
    desk: "Política",
    password: existingPassword,
  });
  originalHash = String(
    getDb().prepare("SELECT password_hash FROM users WHERE id=?").get(existing.id)?.password_hash,
  );
  createStory(existing, {
    title: "Matéria existente que deve ser preservada",
    desk: existing.desk,
  });
});
afterAll(() => {
  getDb().close();
  rmSync(directory, { recursive: true, force: true });
});
describe("Dados fictícios locais", () => {
  it("valida a senha e desfaz toda a inclusão quando um efeito falha", () => {
    const before = counts();
    expect(() => seedDemo("curta")).toThrow();
    expect(counts()).toEqual(before);
    getDb().exec(
      "CREATE TRIGGER demo_fail BEFORE INSERT ON notifications BEGIN SELECT RAISE(ABORT,'demo failure'); END;",
    );
    try {
      expect(() => seedDemo(password)).toThrow(/demo failure/);
    } finally {
      getDb().exec("DROP TRIGGER demo_fail");
    }
    expect(counts()).toEqual(before);
  });
  it("cria todos os perfis e dados relacionados sem alterar conta ou matéria existentes", () => {
    const result = seedDemo(password);
    expect(result.created).toBe(true);
    expect(result.counts).toEqual({
      users: 10,
      assignments: 13,
      stories: 11,
      sources: 5,
      tasks: 13,
      notes: 13,
    });
    expect(result.accounts.map((u) => u.role).sort()).toEqual([...roles].sort());
    expect(
      getDb().prepare("SELECT password_hash FROM users WHERE id=?").get(existing.id)?.password_hash,
    ).toBe(originalHash);
    expect(verifyPassword(existingPassword, originalHash)).toBe(true);
    expect(
      getDb()
        .prepare(
          "SELECT count(*) AS n FROM stories WHERE title='Matéria existente que deve ser preservada'",
        )
        .get()?.n,
    ).toBe(1);
    expect(
      getDb()
        .prepare("SELECT DISTINCT json_extract(details,'$.content_type') AS type FROM assignments")
        .all(),
    ).toHaveLength(13);
    expect(getDb().prepare("SELECT DISTINCT priority FROM assignments").all()).toHaveLength(5);
    expect(getDb().prepare("PRAGMA foreign_key_check").all()).toEqual([]);
    expect(getDb().prepare("PRAGMA integrity_check").get()?.integrity_check).toBe("ok");
  });
  it("autentica os dez perfis com a senha recebida e mantém confidencialidade e workflow reais", () => {
    for (const role of roles) {
      const session = login(demoAccounts[role].email, password);
      expect(sessionUser(session.token)?.role).toBe(role);
      logout(session.token);
    }
    const legal = getDb()
      .prepare("SELECT id,name,email,role,desk,active FROM users WHERE email=?")
      .get(demoAccounts.legal.email) as unknown as User;
    const reporter = getDb()
      .prepare("SELECT id,name,email,role,desk,active FROM users WHERE email=?")
      .get(demoAccounts.reporter.email) as unknown as User;
    const editor = getDb()
      .prepare("SELECT id,name,email,role,desk,active FROM users WHERE email=?")
      .get(demoAccounts.editor.email) as unknown as User;
    expect(listStories(legal)).toHaveLength(1);
    expect(listStories(legal)[0].status).toBe("legal");
    expect(listSources(reporter).some((s) => s.confidentiality === "confidential")).toBe(true);
    expect(listSources(editor).every((s) => s.confidentiality === "internal")).toBe(true);
    const published = getDb().prepare("SELECT slug FROM stories WHERE status='published'").get();
    expect(publicStory(String(published?.slug))?.body).toContain("DADOS FICTÍCIOS");
    const scheduled = getDb()
      .prepare(
        "SELECT scheduled_at,embargo,approved_version,version FROM stories WHERE status='scheduled'",
      )
      .get();
    expect(Date.parse(String(scheduled?.scheduled_at))).toBeGreaterThan(
      Date.parse(String(scheduled?.embargo)),
    );
    expect(scheduled?.approved_version).toBe(scheduled?.version);
  });
  it("reexecução não duplica dados, eventos ou notificações nem redefine senhas", () => {
    const before = counts();
    expect(seedDemo(password).created).toBe(false);
    expect(counts()).toEqual(before);
    expect(
      getDb().prepare("SELECT password_hash FROM users WHERE id=?").get(existing.id)?.password_hash,
    ).toBe(originalHash);
  });
});
