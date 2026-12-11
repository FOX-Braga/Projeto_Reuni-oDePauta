import { beforeAll, afterAll, beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { GET, POST } from "@/app/api/v1/[...path]/route";
import { createUser, login } from "@/features/auth/service";
import { getDb, migrate } from "@/lib/db";
import { listRundowns } from "@/features/rundown/queries";
import type { User } from "@/types/domain";

let directory: string, editor: User, other: User, token: string, adminToken: string;
const timestamp = "2026-10-17T10:00:00.000Z";
beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), "newsroom-rundown-list-"));
  process.env.DATABASE_PATH = join(directory, "test.sqlite");
  process.env.APP_ORIGIN = "http://localhost:3000";
  const password = randomUUID() + randomUUID();
  editor = createUser({
    name: "Editora",
    email: "editor@example.test",
    password,
    role: "editor",
    desk: "Política",
  });
  other = createUser({
    name: "Editor de Cultura",
    email: "other@example.test",
    password,
    role: "editor",
    desk: "Cultura",
  });
  createUser({
    name: "Admin",
    email: "admin@example.test",
    password,
    role: "admin",
    desk: "Tecnologia",
  });
  token = login(editor.email, password).token;
  adminToken = login("admin@example.test", password).token;
});
beforeEach(() => {
  getDb().exec("DELETE FROM rundowns");
  vi.stubEnv("FEATURE_RUNDOWN_ENABLED", "true");
});
afterEach(() => vi.unstubAllEnvs());
afterAll(() => {
  getDb().close();
  rmSync(directory, { recursive: true, force: true });
});
function seed(index: number, overrides: Record<string, string | number | null> = {}) {
  const row = {
    id: randomUUID(),
    name: `Edição ${String(index).padStart(3, "0")}`,
    program: "Jornal da manhã",
    edition_date: "2026-10-17",
    starts_at: timestamp,
    ends_at: "2026-10-17T10:30:00.000Z",
    editor_id: editor.id,
    status: "DRAFT",
    planned_duration_seconds: 255,
    actual_duration_seconds: null,
    created_by: editor.id,
    created_at: timestamp,
    updated_at: timestamp,
    notes: "Não retornar notas na listagem",
    ...overrides,
  };
  const fields = Object.keys(row);
  getDb()
    .prepare(
      `INSERT INTO rundowns (${fields.join(",")}) VALUES (${fields.map(() => "?").join(",")})`,
    )
    .run(...Object.values(row));
  return row;
}
const list = (query = "") => listRundowns(editor, new URLSearchParams(query));
function read(query = "", session: string | null = token) {
  return GET(
    new NextRequest(`http://localhost:3000/api/v1/rundowns${query}`, {
      headers: session ? { Cookie: `newsroom_session=${session}` } : {},
    }),
    { params: Promise.resolve({ path: ["rundowns"] }) },
  );
}

describe("Listagem persistida de edições do jornal", () => {
  it.each([0, 1, 20, 100])("lista %i edições sem truncar o total ou duplicar páginas", (count) => {
    const ids = Array.from({ length: count }, (_, index) => seed(index).id);
    const first = list();
    expect(first.total).toBe(count);
    expect(first.items).toHaveLength(Math.min(count, 20));
    const all = [];
    for (let offset = 0; offset < count; offset += 20)
      all.push(...list(`offset=${offset}`).items.map((item) => item.id));
    expect(all.sort()).toEqual(ids.sort());
    expect(new Set(all).size).toBe(count);
  });
  it("combina período, programa, status, responsável e busca; preserva resultados após migração reaplicada", () => {
    seed(0, {
      program: "Jornal da noite",
      editor_id: other.id,
      edition_date: "2026-10-18",
      status: "READY",
    });
    const selected = seed(1, {
      program: "Jornal da noite",
      editor_id: other.id,
      edition_date: "2026-10-19",
      status: "READY",
    });
    seed(2);
    seed(3, { status: "FINISHED", actual_duration_seconds: 0 });
    migrate(getDb());
    const result = list(
      `from=2026-10-19&to=2026-10-19&program=Jornal+da+noite&status=READY&editor_id=${other.id}&q=001`,
    );
    expect(result.items.map((r) => r.id)).toEqual([selected.id]);
    expect(result.programs).toEqual(["Jornal da manhã", "Jornal da noite"]);
    expect(result.editors).toContainEqual({ id: other.id, name: other.name });
    expect(list("status=FINISHED").items[0].actual_duration_seconds).toBe(0);
  });
  it("busca título/programa/editor, trata curingas como texto e não executa injeção", () => {
    seed(0, { name: "Plantão 100%_\\ completo", program: "Noticiário" });
    expect(list("q=notici").total).toBe(1);
    expect(list("q=Notici%C3%A1rio").total).toBe(1);
    expect(list("q=editora").total).toBe(1);
    expect(list("q=100%25_\\").total).toBe(1);
    expect(list("q=%25_").total).toBe(1);
    expect(list("q=%27+OR+1%3D1--").total).toBe(0);
    expect(list("q=inexistente").items).toEqual([]);
  });
  it.each([
    "status=FAKE",
    "from=2026-02-30",
    "from=2026-10-20&to=2026-10-19",
    "limit=101",
    "limit=0",
    "offset=-1",
    "offset=0.5",
    "editor_id=invalid",
    "q=" + "x".repeat(201),
    "unknown=1",
  ])("rejeita filtros inválidos: %s", async (query) => {
    expect((await read(`?${query}`)).status).toBe(422);
  });
  it("API privada exige sessão/capability/flag e devolve apenas os campos da listagem", async () => {
    seed(0);
    expect((await read("", null)).status).toBe(401);
    expect((await read("", adminToken)).status).toBe(403);
    const result = await read();
    expect(result.status).toBe(200);
    expect(result.headers.get("Cache-Control")).toBe("no-store");
    const body = await result.json();
    expect(body.items[0]).not.toHaveProperty("notes");
    expect(body.items[0]).not.toHaveProperty("created_by");
    expect(body.editors[0]).not.toHaveProperty("email");
    vi.stubEnv("FEATURE_RUNDOWN_ENABLED", "false");
    expect((await read()).status).toBe(404);
  });
  it("não antecipa uma criação simulada na API", async () => {
    const result = await POST(
      new NextRequest("http://localhost:3000/api/v1/rundowns", {
        method: "POST",
        headers: {
          Origin: "http://localhost:3000",
          Cookie: `newsroom_session=${token}`,
          "Idempotency-Key": randomUUID(),
          "Content-Type": "application/json",
        },
        body: "{}",
      }),
      { params: Promise.resolve({ path: ["rundowns"] }) },
    );
    expect(result.status).toBe(404);
    expect(list().total).toBe(0);
  });
  it("constraints impedem duração negativa/fracionária, status/data/horário inválidos e FK inexistente", () => {
    const invalidRows: Record<string, string | number | null>[] = [
      { planned_duration_seconds: -1 },
      { planned_duration_seconds: 1.5 },
      { actual_duration_seconds: -1 },
      { status: "UNKNOWN" },
      { edition_date: "2026-02-30" },
      { starts_at: "invalid" },
      { ends_at: timestamp },
      { editor_id: randomUUID() },
    ];
    for (const invalid of invalidRows) expect(() => seed(0, invalid)).toThrow();
    expect(getDb().prepare("PRAGMA foreign_key_check").all()).toEqual([]);
  });
});
