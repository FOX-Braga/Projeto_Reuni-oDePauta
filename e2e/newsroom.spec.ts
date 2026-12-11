import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
const suffix = process.env.E2E_ACCOUNT_SUFFIX!,
  password = process.env.E2E_ACCOUNT_PASSWORD!,
  admin = `admin-${suffix}@example.test`,
  editor = `editor-${suffix}@example.test`;
test("Configuração, equipe, produção, revisão e publicação pelo navegador", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByLabel("Seu nome")).toBeVisible();
  await page.getByLabel("Seu nome").fill("Admin da Redação");
  await page.getByLabel("E-mail profissional").fill(admin);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  const setupResponse = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/v1/auth/setup") && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Criar ambiente" }).click();
  expect((await setupResponse).status()).toBe(201);
  // The first dashboard navigation includes a cold development-server compilation.
  await expect(page.getByRole("heading", { name: /Olá,/ })).toBeVisible({ timeout: 15000 });
  await page.goto("/admin");
  await page.getByRole("button", { name: "Adicionar pessoa" }).click();
  await page.getByLabel("Nome", { exact: true }).fill("Editora de Política");
  await page.getByLabel("E-mail", { exact: true }).fill(editor);
  await page.getByLabel("Senha inicial").fill(password);
  await page.getByLabel("Papel").selectOption("editor");
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByRole("button", { name: /Admin da Redação/ }).click();
  await page.getByRole("button", { name: "Sair da conta" }).click();
  await page.getByLabel("E-mail profissional").fill(editor);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar na redação" }).click();
  await expect(page.getByRole("heading", { name: /Olá,/ })).toBeVisible();
  await page.goto("/pautas");
  await page.getByRole("button", { name: "Nova pauta" }).click();
  await page.getByLabel("Título da pauta").fill("Cobertura do novo parque municipal");
  await page
    .getByLabel("Briefing")
    .fill("Entrevistar moradores e verificar cronograma e orçamento da obra.");
  await page.getByLabel("Editor responsável").selectOption({ label: "Editora de Política" });
  await page.getByLabel("Prazo editorial").fill("2027-01-20T18:00");
  await page.getByRole("button", { name: "Criar pauta", exact: true }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByRole("link", { name: "Cobertura do novo parque municipal", exact: true }).click();
  await page.getByRole("button", { name: "Escrever matéria" }).click();
  await expect(page.getByRole("heading", { name: "Workspace da matéria" })).toBeVisible();
  await page
    .getByLabel("Linha fina", { exact: true })
    .fill("Moradores acompanham a transformação do bairro.");
  await page
    .getByLabel("Corpo da matéria")
    .fill(
      "A comunidade acompanha a implantação do novo parque municipal. A reportagem confirmou as informações com os responsáveis pela obra.",
    );
  await page
    .getByLabel("Resumo SEO")
    .fill("Entenda o projeto do novo parque municipal e os próximos passos da implantação.");
  await expect(page.getByText("Salvo no servidor", { exact: true })).toBeVisible({
    timeout: 15000,
  });
  for (const label of ["Em redação", "Aguardando revisão", "Aprovada", "Publicar no site local"]) {
    await page.getByRole("button", { name: label, exact: true }).click();
    await page.getByRole("button", { name: "Confirmar transição" }).click();
    await expect(page.getByRole("dialog")).not.toBeVisible();
  }
  const href = await page
    .getByRole("link", { name: /Abrir página publicada/ })
    .getAttribute("href");
  await page.goto(href!);
  await expect(
    page.getByRole("heading", { name: "Cobertura do novo parque municipal" }),
  ).toBeVisible();
  await expect(page.getByText(/A comunidade acompanha/)).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Olá,/ })).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 1000 });
  mkdirSync("artifacts", { recursive: true });
  await page.screenshot({ path: "artifacts/dashboard.png", fullPage: true });
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      `Dashboard deve caber em ${width}px: ${JSON.stringify(
        await page.evaluate(() =>
          [...document.querySelectorAll("main *")]
            .filter((element) => element.getBoundingClientRect().right > window.innerWidth)
            .slice(0, 10)
            .map((element) => ({
              tag: element.tagName,
              class: element.className,
              right: element.getBoundingClientRect().right,
            })),
        ),
      )}`,
    ).toBe(true);
  }
});
test("Login responsivo nas oito resoluções especificadas", async ({ page }) => {
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [768, 1024],
    [1024, 768],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/login");
    await expect(page.getByLabel("E-mail profissional")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
});

test("Extensão que adiciona atributo ao body não causa erro de hidratação", async ({ page }) => {
  const hydrationErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrated|hydration|server rendered/i.test(message.text()))
      hydrationErrors.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.addInitScript(() => {
    const applyExtensionAttribute = () => {
      if (!document.body) return;
      document.body.setAttribute("cz-shortcut-listen", "true");
      observer.disconnect();
    };
    const observer = new MutationObserver(applyExtensionAttribute);
    observer.observe(document, { childList: true, subtree: true });
    applyExtensionAttribute();
  });
  await page.route("**/api/v1/auth/*", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    return route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ error: { message: "E-mail ou senha inválidos." } }),
    });
  });
  await page.goto("/login");
  await expect(page.locator("body")).toHaveAttribute("cz-shortcut-listen", "true");
  const name = page.getByLabel("Seu nome");
  if (await name.isVisible()) await name.fill("Teste de hidratação");
  await page.getByLabel("E-mail profissional").fill(`hydration-${randomUUID()}@example.test`);
  await page.getByLabel("Senha", { exact: true }).fill(randomUUID());
  await page.locator(".login-panel button[type=submit]").click();
  await expect(page.locator(".login-panel").getByRole("alert")).toContainText(
    "E-mail ou senha inválidos.",
  );
  expect(hydrationErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

async function assignmentTeam(page: import("@playwright/test").Page) {
  const request = page.request;
  const origin = { Origin: "http://localhost:3100" };
  const setup = await (await request.get("/api/v1/auth/setup")).json();
  if (setup.required) {
    expect(
      (
        await request.post("/api/v1/auth/setup", {
          headers: origin,
          data: { name: "Admin da Redação", email: admin, password, desk: "Política" },
        })
      ).status(),
    ).toBe(201);
  }
  expect(
    (
      await request.post("/api/v1/auth/login", {
        headers: origin,
        data: { email: admin, password },
      })
    ).status(),
  ).toBe(200);
  const accounts = [
    { name: "Editora de Política", email: editor, role: "editor" },
    { name: "Repórter da Cobertura", email: `reporter-${suffix}@example.test`, role: "reporter" },
    { name: "Produtora da Cobertura", email: `producer-${suffix}@example.test`, role: "producer" },
  ];
  for (const account of accounts) {
    const response = await request.post("/api/v1/users", {
      headers: { ...origin, "Idempotency-Key": randomUUID() },
      data: { ...account, password, desk: "Política" },
    });
    expect([201, 409]).toContain(response.status());
  }
  const people = (await (await request.get("/api/v1/people")).json()) as {
    id: string;
    email: string;
    name: string;
  }[];
  expect(
    (
      await request.post("/api/v1/auth/login", {
        headers: origin,
        data: { email: editor, password },
      })
    ).status(),
  ).toBe(200);
  return {
    editor: people.find((p) => p.email === editor)!,
    reporter: people.find((p) => p.email === accounts[1].email)!,
    producer: people.find((p) => p.email === accounts[2].email)!,
  };
}
const futureInput = (hours: number) =>
  new Date(Date.now() + hours * 3600000).toISOString().slice(0, 16);

test("Pauta completa: validação, erro de API, clique repetido, edição, reload e oito larguras", async ({
  page,
}) => {
  const team = await assignmentTeam(page);
  await page.goto("/pautas");
  await page.getByRole("button", { name: "Nova pauta" }).click();
  await page.getByRole("button", { name: "Criar pauta", exact: true }).click();
  await expect(page.getByLabel("Título da pauta")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("Título da pauta")).toBeFocused();
  const title = `Cobertura completa ${randomUUID().slice(0, 8)}`;
  await page.getByLabel("Título da pauta").fill(title);
  await page
    .getByLabel("Briefing", { exact: true })
    .fill("Apurar dados, entrevistar a comunidade e conferir o orçamento.");
  await page.getByLabel("Tipo de conteúdo").selectOption("reportage");
  await page.getByLabel("Prioridade", { exact: true }).selectOption("breaking");
  await page.getByLabel("Responsável", { exact: true }).selectOption(team.reporter.id);
  await page.getByLabel("Editor responsável").selectOption(team.editor.id);
  await page.getByLabel("Prazo editorial").fill(futureInput(48));
  await page.getByLabel("Data/hora planejada").fill(futureInput(24));
  await page.getByText("Equipe e cobertura", { exact: true }).click();
  await page.getByLabel("Repórteres", { exact: true }).selectOption(team.reporter.id);
  await page.getByLabel("Produtor", { exact: true }).selectOption(team.producer.id);
  await page.getByLabel("Evento", { exact: true }).fill("Audiência pública");
  await page.getByLabel("Localização").fill("Câmara municipal");
  await page.getByLabel("Link", { exact: true }).fill("https://example.test/audiencia");
  await page.getByLabel("Credenciamento").fill("Confirmar credencial");
  await page.getByText("Apuração e entregáveis", { exact: true }).click();
  await page.getByLabel("Hipóteses/perguntas").fill("Qual o impacto do projeto?");
  await page.getByLabel("Fontes planejadas").fill("Portal de dados públicos");
  await page.getByLabel("Contexto", { exact: true }).fill("Orçamento aprovado no ano anterior");
  await page.getByLabel("Entregáveis", { exact: true }).fill("Texto\nVídeo");
  await page.getByLabel("Checklist", { exact: true }).fill("Conferir valores\nOuvir responsáveis");
  await page.getByText("Cuidados editoriais e observações", { exact: true }).click();
  await page.getByLabel("Cobertura sensível").check();
  await page.getByLabel("Risco/sensibilidade").fill("Preservar identificação dos entrevistados");
  await page.getByLabel("Embargo", { exact: true }).fill(futureInput(30));
  await page.getByLabel("Tags", { exact: true }).fill("cidade, orçamento");
  await page.getByLabel("Observações", { exact: true }).fill("Revisão final com editor");

  for (const width of [320, 375, 390, 768, 1024, 1366, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    expect(
      await page.getByRole("dialog").evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.route("**/api/v1/assignments", (route) =>
    route.request().method() !== "POST"
      ? route.continue()
      : route.fulfill({
          status: 422,
          contentType: "application/json",
          body: JSON.stringify({
            error: {
              code: "VALIDATION_ERROR",
              message: "Responsável indisponível",
              fields: { assignee_id: "Selecione um responsável ativo." },
            },
          }),
        }),
  );
  await page.getByRole("button", { name: "Criar pauta", exact: true }).click();
  await expect(page.getByLabel("Responsável", { exact: true })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(page.getByLabel("Título da pauta")).toHaveValue(title);
  await expect(page.getByLabel("Observações", { exact: true })).toHaveValue(
    "Revisão final com editor",
  );
  await page.unroute("**/api/v1/assignments");
  let submissions = 0;
  page.on("request", (req) => {
    if (req.method() === "POST" && req.url().endsWith("/api/v1/assignments")) submissions++;
  });
  await page.locator("form.assignment-form").evaluate((form: HTMLFormElement) => {
    form.requestSubmit();
    form.requestSubmit();
  });
  await expect(page.getByRole("dialog")).not.toBeVisible();
  expect(submissions).toBe(1);
  await page.reload();
  await page.getByRole("link", { name: title, exact: true }).click();
  await expect(page.getByRole("heading", { name: "Planejamento da pauta" })).toBeVisible();
  await expect(page.getByText("Audiência pública", { exact: true })).toBeVisible();
  const id = page.url().split("/").pop()!;
  const saved = await (await page.request.get(`/api/v1/assignments/${id}`)).json();
  expect(saved).toMatchObject({
    title,
    content_type: "reportage",
    priority: "breaking",
    reporter_ids: [team.reporter.id],
    producer_id: team.producer.id,
    sensitive: true,
    questions: "Qual o impacto do projeto?",
    planned_sources: "Portal de dados públicos",
    context: "Orçamento aprovado no ano anterior",
    deliverables: ["Texto", "Vídeo"],
    checklist: [
      { text: "Conferir valores", completed: false },
      { text: "Ouvir responsáveis", completed: false },
    ],
  });
  await page.getByRole("button", { name: "Editar pauta", exact: true }).click();
  await expect(page.getByLabel("Título da pauta")).toHaveValue(title);
  await page.getByText("Cuidados editoriais e observações", { exact: true }).click();
  await expect(page.getByLabel("Observações", { exact: true })).toHaveValue(
    "Revisão final com editor",
  );
  await page.getByLabel("Observações", { exact: true }).fill("Observação corrigida e persistida");
  await page.getByRole("button", { name: "Salvar alterações", exact: true }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.reload();
  await expect(page.getByText("Observação corrigida e persistida", { exact: true })).toBeVisible();
  for (const path of ["/", "/agenda", "/pautas"]) {
    await page.goto(path);
    await expect(page.locator(`a[href="/pautas/${id}"]`).first()).toBeVisible();
  }
  await page.getByRole("button", { name: "Visualizar por status" }).click();
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();
});

test("Resposta perdida depois de salvar: reenvio recupera uma única pauta", async ({ page }) => {
  const team = await assignmentTeam(page);
  await page.goto("/pautas");
  await page.getByRole("button", { name: "Nova pauta" }).click();
  const title = `Resposta perdida ${randomUUID().slice(0, 8)}`;
  await page.getByLabel("Título da pauta").fill(title);
  await page
    .getByLabel("Briefing", { exact: true })
    .fill("Cobertura com persistência e confirmação após perda de conexão.");
  await page.getByLabel("Editor responsável").selectOption(team.editor.id);
  await page.getByLabel("Prazo editorial").fill(futureInput(48));
  const keys: string[] = [];
  let committedId = "";
  await page.route("**/api/v1/assignments", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    keys.push(route.request().headers()["idempotency-key"]);
    const response = await route.fetch();
    expect(response.status()).toBe(201);
    const saved = await response.json();
    if (!committedId) {
      committedId = saved.id;
      return route.abort("failed");
    }
    expect(saved.id).toBe(committedId);
    return route.fulfill({ response });
  });
  await page.getByRole("button", { name: "Criar pauta", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Sem conexão");
  await expect(page.getByLabel("Título da pauta")).toHaveValue(title);
  await expect(page.getByLabel("Título da pauta")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Reenviar e confirmar" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  expect(keys).toHaveLength(2);
  expect(keys[0]).toBe(keys[1]);
  await page.reload();
  const assignments = await (
    await page.request.get(`/api/v1/assignments?q=${encodeURIComponent(title)}`)
  ).json();
  expect(assignments).toHaveLength(1);
  expect(assignments[0].id).toBe(committedId);
});

test("Administração orienta acesso editorial, cadastra e edita permissões", async ({ page }) => {
  await assignmentTeam(page);
  const localAlias = await page.request.post("http://127.0.0.1:3100/api/v1/auth/login", {
    headers: { Origin: "http://127.0.0.1:3100" },
    data: { email: admin, password },
  });
  expect(localAlias.status()).toBe(200);
  expect(
    (
      await page.request.post("/api/v1/auth/login", {
        headers: { Origin: "http://localhost:3100" },
        data: { email: admin, password },
      })
    ).status(),
  ).toBe(200);
  await page.goto("/");
  await expect(page.getByText("Você está usando a conta de administração.")).toBeVisible();
  await page.getByRole("link", { name: "Cadastrar acesso editorial", exact: true }).click();
  await page.getByRole("button", { name: "Adicionar pessoa" }).click();
  const email = `new-person-${randomUUID()}@example.test`;
  await page.getByLabel("Nome", { exact: true }).fill("Pessoa para testar cadastro");
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Senha inicial").fill(password);
  await page.getByLabel("Papel", { exact: true }).selectOption("reporter");
  await page.getByRole("button", { name: "Criar conta", exact: true }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  const row = page.getByRole("row").filter({ hasText: email });
  await row.getByRole("button", { name: "Editar acesso" }).click();
  await page.getByLabel("Papel", { exact: true }).selectOption("editor");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Salvar permissões" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(row).toContainText("Editor");
});

test("Espelho e Teleprompter aparecem para todos os perfis jornalísticos existentes", async ({
  page,
  browser,
}) => {
  test.setTimeout(120000);
  await assignmentTeam(page);
  const origin = { Origin: "http://localhost:3100" };
  expect(
    (
      await page.request.post("/api/v1/auth/login", {
        headers: origin,
        data: { email: admin, password },
      })
    ).status(),
  ).toBe(200);
  const newsroom = [
    "reporter",
    "producer",
    "editor",
    "chief",
    "freelancer",
    "media",
    "social",
    "legal",
  ];
  for (const role of [...newsroom, "executive"]) {
    const response = await page.request.post("/api/v1/users", {
      headers: { ...origin, "Idempotency-Key": randomUUID() },
      data: {
        name: `Pessoa ${role}`,
        email: `${role}-${suffix}@example.test`,
        role,
        password,
        desk: "Política",
      },
    });
    expect([201, 409]).toContain(response.status());
  }
  for (const role of [...newsroom, "admin", "executive"]) {
    const context = await browser.newContext();
    try {
      const viewer = await context.newPage();
      await viewer.goto("/login");
      await viewer.getByLabel("E-mail profissional").fill(`${role}-${suffix}@example.test`);
      await viewer.getByLabel("Senha", { exact: true }).fill(password);
      await viewer.getByRole("button", { name: "Entrar na redação" }).click();
      await expect(viewer.getByRole("heading", { name: /Olá,/ })).toBeVisible();
      const sidebar = viewer.getByRole("navigation");
      if (newsroom.includes(role)) {
        await expect(
          sidebar.getByRole("link", { name: "Espelho do Jornal", exact: true }),
        ).toBeVisible();
        await expect(
          sidebar.getByRole("link", { name: "Teleprompter", exact: true }),
        ).toBeVisible();
        await sidebar.getByRole("link", { name: "Espelho do Jornal", exact: true }).click();
        await expect(viewer).toHaveURL(/\/espelho$/);
        await expect(
          viewer.getByRole("heading", { name: "Espelho do Jornal", exact: true }),
        ).toBeVisible();
        await expect(
          viewer.getByRole("heading", { name: "Nenhum espelho encontrado" }),
        ).toBeVisible();
        await expect(
          sidebar.getByRole("link", { name: "Espelho do Jornal", exact: true }),
        ).toHaveAttribute("aria-current", "page");
        expect((await viewer.request.get("/api/v1/rundowns/access")).status()).toBe(200);
        await viewer.getByRole("link", { name: "Ir para Teleprompter", exact: true }).click();
        await expect(viewer).toHaveURL(/\/teleprompter$/);
        await expect(
          viewer.getByRole("heading", { name: "Teleprompter em preparação" }),
        ).toBeVisible();
        await viewer.goto("/espelho");
        await viewer.reload();
        await expect(
          viewer.getByRole("heading", { name: "Nenhum espelho encontrado" }),
        ).toBeVisible();
        await viewer.goto("/teleprompter");
        await expect(
          viewer.getByRole("heading", { name: "Teleprompter em preparação" }),
        ).toBeVisible();
        if (role === "reporter") {
          for (const width of [320, 375, 390, 768, 1024, 1366, 1440, 1920]) {
            await viewer.setViewportSize({ width, height: 900 });
            expect(
              await viewer.evaluate(
                () => document.documentElement.scrollWidth <= window.innerWidth,
              ),
            ).toBe(true);
          }
          await viewer.setViewportSize({ width: 375, height: 667 });
          await viewer.getByRole("button", { name: "Abrir menu", exact: true }).click();
          await sidebar.getByRole("link", { name: "Espelho do Jornal", exact: true }).focus();
          await viewer.keyboard.press("Enter");
          await expect(viewer).toHaveURL(/\/espelho$/);
          await expect(
            viewer.getByRole("heading", { name: "Nenhum espelho encontrado" }),
          ).toBeVisible();
        }
      } else {
        await expect(
          sidebar.getByRole("link", { name: "Espelho do Jornal", exact: true }),
        ).toHaveCount(0);
        await expect(sidebar.getByRole("link", { name: "Teleprompter", exact: true })).toHaveCount(
          0,
        );
        for (const path of ["/espelho", "/teleprompter"]) {
          await viewer.goto(path);
          await expect(viewer.getByRole("main").getByRole("alert")).toContainText(
            "conta editorial",
          );
        }
        expect((await viewer.request.get("/api/v1/rundowns/access")).status()).toBe(403);
      }
    } finally {
      await context.close();
    }
  }
});

test("Navegação broadcast trata loading, erro, rede, retry e acesso anônimo", async ({ page }) => {
  await assignmentTeam(page);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/v1/rundowns?*", async (route) => {
    await gate;
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ error: { message: "Falha temporária ao consultar acesso" } }),
    });
  });
  await page.goto("/espelho");
  await expect(page.locator(".panel").getByRole("status")).toBeVisible();
  release();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Falha temporária");
  await page.unroute("**/api/v1/rundowns?*");
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.getByRole("heading", { name: "Nenhum espelho encontrado" })).toBeVisible();
  await page.route("**/api/v1/rundowns?*", (route) => route.abort("failed"));
  await page.reload();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Sem conexão");
  await expect(page.getByRole("heading", { name: "Espelho do Jornal", exact: true })).toBeVisible();
  await page.unroute("**/api/v1/rundowns?*");
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.getByRole("heading", { name: "Nenhum espelho encontrado" })).toBeVisible();
  await page.request.post("/api/v1/auth/logout", {
    headers: { Origin: "http://localhost:3100" },
    data: {},
  });
  for (const path of ["/espelho", "/teleprompter"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  }
});

test("Listagem de espelhos: 0/1/20/100, filtros, paginação, reload, offline e oito larguras", async ({
  page,
}) => {
  test.setTimeout(120000);
  const team = await assignmentTeam(page);
  await page.goto("/espelho?period=all");
  await expect(page.getByRole("heading", { name: "Nenhum espelho encontrado" })).toBeVisible();
  // This stage has no creation API: fixtures go only into Playwright's isolated temporary database.
  const fixturePath = resolve(process.env.E2E_DATABASE_PATH!);
  expect(dirname(fixturePath).startsWith(join(tmpdir(), "newsroom-e2e-"))).toBe(true);
  const db = new DatabaseSync(fixturePath, { timeout: 5000 });
  db.exec("PRAGMA foreign_keys=ON");
  const ids: string[] = [];
  function add(from: number, to: number) {
    const insert =
      db.prepare(`INSERT INTO rundowns (id,name,program,edition_date,starts_at,ends_at,editor_id,created_by,created_at,updated_at,status,planned_duration_seconds)
      VALUES (?,?,?,'2040-01-19',?,'2040-01-19T13:00:00.000Z',?,?,?, ?,?,255)`);
    for (let i = from; i < to; i++) {
      const id = randomUUID();
      ids.push(id);
      const start = new Date(Date.parse("2040-01-19T10:00:00Z") + i * 1000).toISOString();
      insert.run(
        id,
        `Espelho teste ${String(i).padStart(3, "0")}`,
        i % 2 ? "Jornal da noite" : "Jornal da manhã",
        start,
        team.editor.id,
        team.editor.id,
        start,
        start,
        i >= 50 ? "READY" : "DRAFT",
      );
    }
  }
  try {
    add(0, 1);
    await page.reload();
    await expect(page.getByText("1 edição encontrada", { exact: true })).toBeVisible();
    await expect(page.locator(".rundown-card")).toHaveCount(1);
    await expect(page.getByText("4:15", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Abrir espelho", exact: true })).toBeDisabled();
    add(1, 20);
    await page.reload();
    await expect(page.getByText("20 edições encontradas", { exact: true })).toBeVisible();
    await expect(page.locator(".rundown-card")).toHaveCount(20);
    add(20, 100);
    await page.reload();
    await expect(page.getByText("100 edições encontradas", { exact: true })).toBeVisible();
    await expect(page.getByText("Página 1 de 5", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Próxima página", exact: true }).click();
    await expect(page.getByText("Página 2 de 5", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Espelho teste 020", exact: true }),
    ).toBeVisible();
    await page.reload();
    await expect(page.getByText("Página 2 de 5", { exact: true })).toBeVisible();
    await page.getByLabel("Programa", { exact: true }).selectOption("Jornal da noite");
    await page.getByLabel("Status", { exact: true }).selectOption("READY");
    await page.getByLabel("Responsável", { exact: true }).selectOption(team.editor.id);
    await page.getByRole("button", { name: "Aplicar filtros" }).click();
    await expect(page.getByText("25 edições encontradas", { exact: true })).toBeVisible();
    await expect(page.getByText("Página 1 de 2", { exact: true })).toBeVisible();
    await page.getByLabel("Pesquisar espelho", { exact: true }).fill("099");
    await page.getByLabel("Período", { exact: true }).selectOption("range");
    await page.getByLabel("Data inicial").fill("2040-01-19");
    await page.getByLabel("Data final").fill("2040-01-19");
    await page.getByRole("button", { name: "Aplicar filtros" }).click();
    await expect(
      page.getByRole("heading", { name: "Espelho teste 099", exact: true }),
    ).toBeVisible();
    await expect(page.locator(".rundown-card")).toHaveCount(1);
    await page.reload();
    await expect(page.getByLabel("Pesquisar espelho", { exact: true })).toHaveValue("099");
    await page.context().setOffline(true);
    await page.getByRole("button", { name: "Atualizar lista" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Sem conexão");
    await expect(
      page.getByRole("heading", { name: "Espelho teste 099", exact: true }),
    ).toBeVisible();
    await expect(page.getByText(/última consulta recebida/)).toBeVisible();
    await page.context().setOffline(false);
    await page.getByRole("button", { name: "Tentar novamente" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
    for (const period of ["today", "tomorrow", "week"]) {
      await page.getByLabel("Período", { exact: true }).selectOption(period);
      await page.getByRole("button", { name: "Aplicar filtros" }).click();
      await expect(page.getByRole("heading", { name: "Nenhum espelho encontrado" })).toBeVisible();
    }
    await page.getByRole("link", { name: "Limpar filtros", exact: true }).click();
    await expect(page.getByText("100 edições encontradas", { exact: true })).toBeVisible();
    for (const width of [320, 375, 390, 768, 1024, 1366, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    }
    await page.setViewportSize({ width: 1366, height: 900 });
    mkdirSync("data/broadcast-verification", { recursive: true });
    await page.screenshot({ path: "data/broadcast-verification/edition-list.png" });
  } finally {
    await page.context().setOffline(false);
    const remove = db.prepare("DELETE FROM rundowns WHERE id=?");
    for (const id of ids) remove.run(id);
    db.close();
  }
});

test("Segurança da conta, sessões, erros, teclado e troca de senha", async ({ page, browser }) => {
  // Also supports running this scenario alone against a fresh isolated database.
  const setup = await (await page.request.get("/api/v1/auth/setup")).json();
  if (setup.required) {
    await page.request.post("/api/v1/auth/setup", {
      headers: { Origin: "http://localhost:3100" },
      data: { name: "Admin da Redação", email: admin, password, desk: "Política" },
    });
  }
  async function signIn(request: typeof page.request, secret = password) {
    const response = await request.post("/api/v1/auth/login", {
      headers: { Origin: "http://localhost:3100" },
      data: { email: admin, password: secret },
    });
    expect(response.status()).toBe(200);
  }
  const otherContext = await browser.newContext();
  try {
    await signIn(page.request);
    await signIn(otherContext.request);
    await page.goto("/");
    await page.getByRole("button", { name: /Admin da Redação/ }).click();
    await page.getByRole("link", { name: "Segurança da conta" }).click();
    await expect(
      page.getByRole("heading", { name: "Segurança da conta", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Esta sessão", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Encerrar outras sessões", exact: true }),
    ).toBeEnabled();
    for (const [width, height] of [
      [320, 568],
      [375, 667],
      [390, 844],
      [768, 1024],
      [1024, 768],
      [1366, 768],
      [1440, 900],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width, height });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    }
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.getByRole("button", { name: "Encerrar outras sessões", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(
      page.getByRole("button", { name: "Encerrar outras sessões", exact: true }),
    ).toBeFocused();
    await page.getByRole("button", { name: "Encerrar outras sessões", exact: true }).click();
    await page.getByRole("button", { name: "Confirmar encerramento" }).click();
    await expect(
      page.getByRole("button", { name: "Encerrar outras sessões", exact: true }),
    ).toBeDisabled();
    expect((await otherContext.request.get("/api/v1/me")).status()).toBe(401);
    await signIn(otherContext.request);

    const newPassword = randomUUID() + randomUUID();
    await page.getByLabel("Senha atual", { exact: true }).fill(password);
    await page.getByLabel("Nova senha", { exact: true }).fill(newPassword);
    await page.getByLabel("Confirmar nova senha", { exact: true }).fill("confirmacao-diferente");
    await page.getByRole("button", { name: "Salvar nova senha" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "A confirmação não corresponde",
    );
    await page.getByLabel("Confirmar nova senha", { exact: true }).fill(newPassword);
    await page.getByLabel("Senha atual", { exact: true }).fill("senha-incorreta");
    await page.getByRole("button", { name: "Salvar nova senha" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "A senha atual está incorreta",
    );
    await page.getByLabel("Senha atual", { exact: true }).fill(password);

    await page.route("**/api/v1/auth/password", (route) => route.abort("failed"));
    await page.getByRole("button", { name: "Salvar nova senha" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Sem conexão");
    await expect(page.getByLabel("Nova senha", { exact: true })).toHaveValue(newPassword);
    await page.unroute("**/api/v1/auth/password");
    await page.getByRole("button", { name: "Salvar nova senha" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Senha alterada" })).toBeVisible();
    await expect(page.getByLabel("Nova senha", { exact: true })).toHaveValue("");
    expect((await otherContext.request.get("/api/v1/me")).status()).toBe(401);
    const oldLogin = await otherContext.request.post("/api/v1/auth/login", {
      headers: { Origin: "http://localhost:3100" },
      data: { email: admin, password },
    });
    expect(oldLogin.status()).toBe(401);
    await signIn(otherContext.request, newPassword);

    await page.route("**/api/v1/auth/sessions", (route) =>
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: { message: "Falha temporária ao consultar sessões" } }),
      }),
    );
    await page.reload();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Falha temporária");
    await page.unroute("**/api/v1/auth/sessions");
    await page.getByRole("button", { name: "Tentar novamente" }).click();
    await expect(page.getByText("Esta sessão", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Encerrar esta sessão", exact: true }).click();
    await page.getByRole("button", { name: "Confirmar encerramento" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("button", { name: "Entrar na redação" })).toBeVisible();
  } finally {
    await otherContext.close();
  }
});
