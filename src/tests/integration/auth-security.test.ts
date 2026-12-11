import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { NextRequest } from "next/server";
import { GET, POST, DELETE } from "@/app/api/v1/[...path]/route";
import { createUser, login, sessionUser } from "@/features/auth/service";
import { getDb, migrate } from "@/lib/db";
import { hashToken, verifyPassword } from "@/lib/crypto";
import type { ActiveSession } from "@/features/auth/types";

let directory: string;
const origin = "http://localhost:3000";
beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), "newsroom-auth-"));
  process.env.DATABASE_PATH = join(directory, "test.sqlite");
  process.env.APP_ORIGIN = origin;
});
afterAll(() => {
  getDb().close();
  rmSync(directory, { recursive: true, force: true });
});
function account() {
  const password = randomUUID() + randomUUID();
  const user = createUser({
    name: "Conta de teste",
    email: `${randomUUID()}@example.test`,
    password,
    role: "reporter",
    desk: "Política",
  });
  return { user, password, session: login(user.email, password) };
}
function request(
  path: string,
  method = "GET",
  token?: string,
  body: unknown = {},
  key: string = randomUUID(),
  requestOrigin = origin,
) {
  const handler = method === "GET" ? GET : method === "DELETE" ? DELETE : POST;
  return handler(
    new NextRequest(`${origin}/api/v1/${path}`, {
      method,
      headers: {
        Origin: requestOrigin,
        "Content-Type": "application/json",
        "Idempotency-Key": key,
        ...(token ? { Cookie: `newsroom_session=${token}` } : {}),
      },
      ...(method === "GET" ? {} : { body: JSON.stringify(body) }),
    }),
    { params: Promise.resolve({ path: path.split("/") }) },
  );
}
describe("Migração compatível e isolamento de sessões", () => {
  it("preserva sessões anteriores e pode ser reaplicada", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec(readFileSync("migrations/001_initial.sql", "utf8"));
      db.exec("CREATE TABLE schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)");
      db.prepare("INSERT INTO schema_migrations VALUES (?,?)").run("001_initial.sql", "now");
      db.prepare("INSERT INTO users VALUES (?,?,?,?,?,?,1,?)").run(
        "u",
        "Usuário",
        "old@example.test",
        "hash",
        "reporter",
        "Política",
        "now",
      );
      db.prepare("INSERT INTO sessions VALUES (?,?,?,?)").run(
        "existing-token-hash",
        "u",
        Date.now() + 60000,
        "now",
      );
      migrate(db);
      const before = db.prepare("SELECT * FROM sessions").get();
      expect(before?.token_hash).toBe("existing-token-hash");
      expect(before?.id).toMatch(/^[a-f0-9]{32}$/);
      migrate(db);
      expect(db.prepare("SELECT * FROM sessions").get()).toEqual(before);
    } finally {
      db.close();
    }
  });
  it("lista somente acessos ativos da própria conta sem expor credenciais", async () => {
    const a = account(),
      b = account(),
      expired = login(a.user.email, a.password);
    getDb()
      .prepare("UPDATE sessions SET expires_at=? WHERE token_hash=?")
      .run(Date.now() - 1, hashToken(expired.token));
    const response = await request("auth/sessions", "GET", a.session.token);
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const sessions = (await response.json()) as ActiveSession[];
    expect(sessions).toHaveLength(1);
    expect(sessions[0].current).toBe(true);
    expect(Object.keys(sessions[0]).sort()).toEqual(["created_at", "current", "expires_at", "id"]);
    expect(JSON.stringify(sessions)).not.toContain(a.session.token);
    expect(JSON.stringify(sessions)).not.toContain(hashToken(a.session.token));
    expect(sessionUser(b.session.token)?.id).toBe(b.user.id);
    expect((await request("auth/sessions")).status).toBe(401);
    expect((await request("auth/sessions", "GET", expired.token)).status).toBe(401);
  });
  it("bloqueia IDOR e revoga imediatamente apenas a sessão escolhida", async () => {
    const a = account(),
      b = account();
    const bSessions = (await (
      await request("auth/sessions", "GET", b.session.token)
    ).json()) as ActiveSession[];
    expect(
      (await request(`auth/sessions/${bSessions[0].id}`, "DELETE", a.session.token)).status,
    ).toBe(404);
    expect(sessionUser(b.session.token)).toBeTruthy();
    const second = login(a.user.email, a.password);
    const sessions = (await (
      await request("auth/sessions", "GET", a.session.token)
    ).json()) as ActiveSession[];
    const other = sessions.find((session) => !session.current)!;
    const key = randomUUID();
    expect(
      (await request(`auth/sessions/${other.id}`, "DELETE", a.session.token, {}, key)).status,
    ).toBe(200);
    expect(
      (await request(`auth/sessions/${other.id}`, "DELETE", a.session.token, {}, key)).status,
    ).toBe(200);
    expect(sessionUser(second.token)).toBeNull();
    expect(sessionUser(a.session.token)).toBeTruthy();
    expect(sessionUser(b.session.token)).toBeTruthy();
  });
  it("encerra os outros acessos sem atingir outra conta", async () => {
    const a = account(),
      b = account(),
      second = login(a.user.email, a.password);
    const response = await request("auth/sessions/revoke-others", "POST", a.session.token);
    expect(await response.json()).toEqual({ ok: true, revoked: 1 });
    expect(sessionUser(second.token)).toBeNull();
    expect(sessionUser(a.session.token)).toBeTruthy();
    expect(sessionUser(b.session.token)).toBeTruthy();
  });
  it("encerra o acesso atual, limpa cookie e bloqueia requisições seguintes", async () => {
    const a = account();
    const sessions = (await (
      await request("auth/sessions", "GET", a.session.token)
    ).json()) as ActiveSession[];
    const response = await request(`auth/sessions/${sessions[0].id}`, "DELETE", a.session.token);
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("newsroom_session=;");
    expect((await request("me", "GET", a.session.token)).status).toBe(401);
  });
});
describe("Troca de senha autenticada", () => {
  it("valida confirmação, tamanho, senha diferente e senha atual no servidor", async () => {
    const a = account(),
      newPassword = randomUUID();
    for (const input of [
      { current_password: a.password, new_password: "curta", confirm_password: "curta" },
      { current_password: a.password, new_password: newPassword, confirm_password: "diferente" },
      { current_password: a.password, new_password: a.password, confirm_password: a.password },
      {
        current_password: a.password,
        new_password: newPassword,
        confirm_password: newPassword,
        user_id: "outra-conta",
      },
    ])
      expect((await request("auth/password", "POST", a.session.token, input)).status).toBe(422);
    const input = {
      current_password: "errada",
      new_password: newPassword,
      confirm_password: newPassword,
    };
    expect((await request("auth/password", "POST", a.session.token, input)).status).toBe(403);
    expect(login(a.user.email, a.password)).toBeTruthy();
  });
  it("persiste a nova senha, revoga outros acessos e não duplica auditoria em retry", async () => {
    const a = account(),
      b = account(),
      second = login(a.user.email, a.password);
    const newPassword = randomUUID() + randomUUID(),
      key = randomUUID();
    const input = {
      current_password: a.password,
      new_password: newPassword,
      confirm_password: newPassword,
    };
    const before = getDb()
      .prepare("SELECT password_hash FROM users WHERE id=?")
      .get(a.user.id)?.password_hash;
    expect((await request("auth/password", "POST", a.session.token, input, key)).status).toBe(200);
    expect((await request("auth/password", "POST", a.session.token, input, key)).status).toBe(200);
    expect(
      (
        await request(
          "auth/password",
          "POST",
          a.session.token,
          { ...input, confirm_password: "different" },
          key,
        )
      ).status,
    ).toBe(409);
    const hash = String(
      getDb().prepare("SELECT password_hash FROM users WHERE id=?").get(a.user.id)?.password_hash,
    );
    expect(hash).not.toBe(before);
    expect(hash).not.toContain(newPassword);
    expect(verifyPassword(newPassword, hash)).toBe(true);
    expect(sessionUser(second.token)).toBeNull();
    expect(sessionUser(a.session.token)).toBeTruthy();
    expect(sessionUser(b.session.token)).toBeTruthy();
    expect(() => login(a.user.email, a.password)).toThrow(/inválidos/);
    expect(login(a.user.email, newPassword)).toBeTruthy();
    const events = getDb()
      .prepare("SELECT * FROM audit_events WHERE actor_id=? AND action='user.password_changed'")
      .all(a.user.id);
    expect(events).toHaveLength(1);
    expect(JSON.stringify(events)).not.toContain(newPassword);
    const cached = getDb().prepare("SELECT * FROM idempotency WHERE key=?").get(key);
    expect(JSON.stringify(cached)).not.toContain(a.password);
    expect(JSON.stringify(cached)).not.toContain(newPassword);
  });
  it("mantém tentativas incorretas após rollback e limita abuso sem bloquear outra conta", async () => {
    const a = account(),
      b = account(),
      newPassword = randomUUID();
    const input = {
      current_password: "incorreta",
      new_password: newPassword,
      confirm_password: newPassword,
    };
    for (let i = 0; i < 8; i++)
      expect((await request("auth/password", "POST", a.session.token, input)).status).toBe(403);
    expect(
      (
        await request("auth/password", "POST", a.session.token, {
          ...input,
          current_password: a.password,
        })
      ).status,
    ).toBe(429);
    expect(
      (
        await request("auth/password", "POST", b.session.token, {
          ...input,
          current_password: b.password,
        })
      ).status,
    ).toBe(200);
    getDb()
      .prepare("UPDATE login_attempts SET expires_at=? WHERE key=?")
      .run(Date.now() - 1, hashToken(`password-change:${a.user.id}`));
    expect(
      (
        await request("auth/password", "POST", a.session.token, {
          ...input,
          current_password: a.password,
        })
      ).status,
    ).toBe(200);
  });
  it("exige sessão, origem autorizada e chave de idempotência", async () => {
    const a = account();
    expect((await request("auth/password", "POST")).status).toBe(401);
    expect(
      (
        await request(
          "auth/password",
          "POST",
          a.session.token,
          {},
          randomUUID(),
          "https://evil.example",
        )
      ).status,
    ).toBe(403);
    expect((await request("auth/password", "POST", a.session.token, {}, "")).status).toBe(400);
  });
});
