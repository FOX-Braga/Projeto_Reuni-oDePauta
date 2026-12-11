import { beforeAll, afterAll, beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/v1/[...path]/route";
import { createUser, login } from "@/features/auth/service";
import { getDb } from "@/lib/db";
import { broadcastCapabilities } from "@/features/rundown/access";
import { roles, type Role } from "@/types/domain";

let directory: string;
const accounts = {} as Record<Role, { id: string; token: string }>;
const password = randomUUID() + randomUUID();
beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), "newsroom-broadcast-"));
  process.env.DATABASE_PATH = join(directory, "test.sqlite");
  for (const role of roles) {
    const email = `${role}@broadcast.example.test`;
    const user = createUser({ name: role, email, password, role, desk: "Política" });
    accounts[role] = { id: user.id, token: login(email, password).token };
  }
});
beforeEach(() => {
  vi.stubEnv("FEATURE_RUNDOWN_ENABLED", "true");
  vi.stubEnv("FEATURE_TELEPROMPTER_ENABLED", "true");
});
afterEach(() => vi.unstubAllEnvs());
afterAll(() => {
  getDb().close();
  rmSync(directory, { recursive: true, force: true });
});
function read(path: string, token?: string) {
  return GET(
    new NextRequest(`http://localhost:3000/api/v1/${path}`, {
      headers: token ? { Cookie: `newsroom_session=${token}` } : {},
    }),
    { params: Promise.resolve({ path: path.split("/") }) },
  );
}
describe("Acesso à navegação de Espelho e Teleprompter", () => {
  it.each<Role>([
    "reporter",
    "producer",
    "editor",
    "chief",
    "freelancer",
    "media",
    "social",
    "legal",
  ])("%s acessa os dois módulos sem depender do diretório ou editoria", async (role) => {
    for (const [path, module] of [
      ["rundowns/access", "rundown"],
      ["teleprompter/access", "teleprompter"],
    ]) {
      const response = await read(path, accounts[role].token);
      expect(response.status).toBe(200);
      expect(response.headers.get("Cache-Control")).toBe("no-store");
      expect(await response.json()).toMatchObject({
        module,
        availability: module === "rundown" ? "edition_list" : "navigation_only",
        capabilities: { "rundown.view": true, "teleprompter.view": true },
      });
    }
  });
  it.each<Role>(["admin", "executive"])(
    "%s não recebe acesso editorial automaticamente",
    async (role) => {
      for (const path of ["rundowns/access", "teleprompter/access"]) {
        const response = await read(path, accounts[role].token);
        expect(response.status).toBe(403);
        expect((await response.json()).error.code).toBe("CAPABILITY_REQUIRED");
      }
    },
  );
  it("recusa anônimos e contas inativas", async () => {
    expect((await read("rundowns/access")).status).toBe(401);
    expect(broadcastCapabilities({ role: "reporter", active: 0 })["rundown.view"]).toBe(false);
    getDb().prepare("UPDATE users SET active=0 WHERE id=?").run(accounts.reporter.id);
    try {
      expect((await read("rundowns/access", accounts.reporter.token)).status).toBe(401);
    } finally {
      getDb().prepare("UPDATE users SET active=1 WHERE id=?").run(accounts.reporter.id);
    }
  });
  it("flag de Espelho é validada no servidor sem desligar Teleprompter", async () => {
    vi.stubEnv("FEATURE_RUNDOWN_ENABLED", "false");
    const response = await read("rundowns/access", accounts.chief.token);
    expect(response.status).toBe(404);
    expect((await response.json()).error.code).toBe("FEATURE_DISABLED");
    expect((await read("teleprompter/access", accounts.chief.token)).status).toBe(200);
  });
  it("flag de Teleprompter é validada no servidor sem desligar Espelho", async () => {
    vi.stubEnv("FEATURE_TELEPROMPTER_ENABLED", "false");
    expect((await read("teleprompter/access", accounts.chief.token)).status).toBe(404);
    expect((await read("rundowns/access", accounts.chief.token)).status).toBe(200);
  });
  it("lista edições reais para toda a equipe sem simular detalhes inexistentes", async () => {
    for (const role of [
      "reporter",
      "producer",
      "editor",
      "chief",
      "media",
      "social",
      "legal",
      "freelancer",
    ] as Role[])
      expect((await read("rundowns", accounts[role].token)).status).toBe(200);
    for (const role of ["admin", "executive"] as Role[])
      expect((await read("rundowns", accounts[role].token)).status).toBe(403);
    expect((await read("rundowns/unknown", accounts.chief.token)).status).toBe(404);
  });
});
