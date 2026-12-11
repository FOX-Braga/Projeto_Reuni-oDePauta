import { randomUUID } from "node:crypto";
import { getDb, transaction } from "../src/lib/db";
import { audit, notify } from "../src/lib/audit";
import { createUser } from "../src/features/auth/service";
import { createAssignment, updateAssignment } from "../src/features/assignments/service";
import { createStory, updateStory, transitionStory } from "../src/features/stories/service";
import { createSource } from "../src/features/sources/service";
import { userSchema, taskSchema } from "../src/schemas";
import {
  roles,
  roleLabels,
  priorities,
  statusLabels,
  type Role,
  type Status,
  type User,
} from "../src/types/domain";
import type { AssignmentDetails } from "../src/features/assignments/fields";

export const demoAccounts: Record<Role, { name: string; email: string }> = {
  reporter: { name: "Ana Ribeiro [TESTE]", email: "reporter@newsroom.test" },
  producer: { name: "Bruno Costa [TESTE]", email: "produtor@newsroom.test" },
  editor: { name: "Carla Mendes [TESTE]", email: "editor@newsroom.test" },
  chief: { name: "Daniel Rocha [TESTE]", email: "chefe@newsroom.test" },
  media: { name: "Elisa Martins [TESTE]", email: "midia@newsroom.test" },
  social: { name: "Felipe Lima [TESTE]", email: "social@newsroom.test" },
  legal: { name: "Gabriela Nunes [TESTE]", email: "juridico@newsroom.test" },
  freelancer: { name: "Henrique Alves [TESTE]", email: "freelancer@newsroom.test" },
  admin: { name: "Isabela Souza [TESTE]", email: "admin@newsroom.test" },
  executive: { name: "João Azevedo [TESTE]", email: "executivo@newsroom.test" },
};
const topics: { title: string; desk: string; type: AssignmentDetails["content_type"] }[] = [
  { title: "Conselho de bairro debate melhorias na praça", desk: "Política", type: "news" },
  {
    title: "Entrevista sobre participação popular no orçamento",
    desk: "Política",
    type: "interview",
  },
  { title: "Os caminhos da mobilidade no bairro Aurora", desk: "Política", type: "reportage" },
  { title: "Guia de serviços da biblioteca comunitária", desk: "Cidades", type: "service" },
  { title: "Como o comércio local se prepara para a feira", desk: "Economia", type: "analysis" },
  { title: "Memórias de um cinema de bairro", desk: "Cultura", type: "column" },
  { title: "Treino aberto reúne atletas da comunidade", desk: "Esportes", type: "video" },
  { title: "Boletim sobre intercâmbio entre cidades", desk: "Mundo", type: "audio" },
  { title: "Podcast sobre tecnologia nas escolas", desk: "Tecnologia", type: "podcast" },
  { title: "Cobertura ao vivo da audiência comunitária", desk: "Política", type: "live" },
  { title: "Mudança de horário da sessão do conselho", desk: "Política", type: "breaking" },
  { title: "Roteiro de vídeo sobre o laboratório de ciências", desk: "Ciência", type: "script" },
  { title: "Dossiê de ideias para o festival literário", desk: "Cultura", type: "other" },
];
const marker = "newsroom-demo-v1";
export interface DemoResult {
  created: boolean;
  accounts: { email: string; role: Role; label: string }[];
  counts: {
    users: number;
    assignments: number;
    stories: number;
    sources: number;
    tasks: number;
    notes: number;
  };
  assignmentIds: string[];
  storyIds: string[];
  sourceIds: string[];
}

/** Explicit local provisioning only; never runs on app startup or as a migration. */
export function seedDemo(password: string): DemoResult {
  if (process.env.NODE_ENV === "production")
    throw new Error("O cadastro de demonstração é destinado ao ambiente local de testes.");
  userSchema.shape.password.parse(password);
  return transaction(() => {
    const db = getDb();
    const previous = db
      .prepare("SELECT reason FROM audit_events WHERE entity_id=? AND action='demo.seed.completed'")
      .get(marker);
    if (previous) return { ...(JSON.parse(String(previous.reason)) as DemoResult), created: false };
    for (const { email } of Object.values(demoAccounts)) {
      if (db.prepare("SELECT id FROM users WHERE email=? COLLATE NOCASE").get(email))
        throw new Error(`O e-mail ${email} já existe. Nenhuma conta existente será alterada.`);
    }
    const users = {} as Record<Role, User>;
    // Provisioning actor is the dedicated test admin, never an existing user's identity.
    for (const role of ["admin", ...roles.filter((r) => r !== "admin")] as Role[]) {
      users[role] = createUser(
        userSchema.parse({ ...demoAccounts[role], role, desk: "Política", password }),
      );
      audit(
        users.admin.id,
        users[role].id,
        "user.created",
        "Conta fictícia criada para teste local.",
      );
    }
    const future = (hours: number) => new Date(Date.now() + hours * 3600000).toISOString();
    const assignments = topics.map((topic, i) => {
      const local = topic.desk === "Política";
      const assignee = local ? (i === 1 ? users.freelancer : users.reporter) : users.chief;
      const deadlineHours = ((i % 7) + 1) * 24 + 18;
      let assignment = createAssignment(users.chief, {
        title: `[TESTE] ${topic.title}`,
        briefing: `Cobertura inteiramente fictícia para testar planejamento, atribuição e edição. Apurar o tema “${topic.title}”, ouvir perspectivas diferentes e conferir informações antes da entrega.`,
        desk: topic.desk,
        content_type: topic.type,
        priority: priorities[i % priorities.length],
        assignee_id: assignee.id,
        editor_id: local ? users.editor.id : users.chief.id,
        producer_id: local ? users.producer.id : null,
        reporter_ids: local ? [users.reporter.id, users.freelancer.id] : [],
        deadline: future(deadlineHours),
        planned_at: future(deadlineHours - 6),
        event: `Encontro fictício ${i + 1}`,
        location: "Centro comunitário fictício do bairro Aurora",
        link: `https://example.test/cobertura/${i + 1}`,
        accreditation: "Credencial simulada; nenhum contato externo necessário.",
        questions: "Qual é a proposta? Quem será atendido? Como acompanhar os resultados?",
        planned_sources:
          "Portal fictício de dados abertos e representantes comunitários simulados.",
        context:
          "Todos os locais, nomes e acontecimentos desta cobertura são inventados para testes.",
        deliverables: [
          "Texto para revisão",
          topic.type === "video" ? "Vídeo de demonstração" : "Resumo da apuração",
        ],
        sensitive: i === 2,
        risk:
          i === 2
            ? "Exercício de proteção de identidade; informações totalmente fictícias."
            : "Cobertura simulada sem risco identificado.",
        embargo: i === 2 ? future(24) : null,
        tags: `teste, demonstracao, ${topic.type}`,
        checklist: [
          { text: "Confirmar informações simuladas", completed: false },
          { text: "Ouvir contraponto fictício", completed: false },
        ],
        observations:
          "[TESTE] Material inventado para avaliação funcional. Não representa notícia real.",
      });
      if (i % 3 !== 0)
        assignment = updateAssignment(users.chief, assignment.id, {
          version: assignment.version,
          status: i % 3 === 1 ? "reporting" : "writing",
        });
      if (i === topics.length - 1)
        assignment = updateAssignment(users.chief, assignment.id, {
          version: assignment.version,
          status: "archived",
          reason: "Exercício fictício encerrado para testar arquivamento.",
        });
      const noteId = randomUUID();
      db.prepare("INSERT INTO assignment_notes VALUES (?,?,?,?,?)").run(
        noteId,
        assignment.id,
        "[TESTE] Primeira apuração simulada: verificar os dados e registrar perguntas para a entrevista fictícia.",
        assignee.id,
        new Date().toISOString(),
      );
      audit(assignee.id, assignment.id, "assignment.note_added", "Nota de demonstração.");
      const task = taskSchema.parse({
        title: `[TESTE] Conferir informações: ${topic.title}`,
        assignee_id: assignee.id,
        assignment_id: assignment.id,
        deadline:
          i === 0 ? new Date(Date.now() - 3600000).toISOString() : future(deadlineHours - 2),
        priority: assignment.priority,
      });
      const taskId = randomUUID();
      db.prepare(
        "INSERT INTO tasks (id,title,assignee_id,assignment_id,deadline,priority,completed,created_by) VALUES (?,?,?,?,?,?,?,?)",
      ).run(
        taskId,
        task.title,
        task.assignee_id,
        task.assignment_id,
        task.deadline,
        task.priority,
        i % 4 === 3 ? 1 : 0,
        users.chief.id,
      );
      audit(users.chief.id, taskId, "task.created", "Tarefa fictícia de demonstração.");
      notify(assignee.id, task.title, "/tarefas");
      return assignment;
    });

    const scenarios: { assignment: number; status: Status }[] = [
      { assignment: 0, status: "draft" },
      { assignment: 1, status: "reporting" },
      { assignment: 2, status: "writing" },
      { assignment: 9, status: "review" },
      { assignment: 10, status: "changes" },
      { assignment: 0, status: "legal" },
      { assignment: 4, status: "approved" },
      { assignment: 5, status: "scheduled" },
      { assignment: 6, status: "published" },
      { assignment: 7, status: "archived" },
      { assignment: 8, status: "unpublished" },
    ];
    const stories = scenarios.map(({ assignment: index, status }) => {
      const assignment = assignments[index];
      const author = Object.values(users).find((u) => u.id === assignment.assignee_id)!;
      let story = createStory(author, {
        title: `${assignment.title} — ${statusLabels[status]}`,
        desk: assignment.desk,
        assignment_id: assignment.id,
      });
      story = updateStory(users.chief, story.id, {
        ...story,
        subtitle: "Conteúdo inteiramente fictício para testar o fluxo editorial do Newsroom 360.",
        body: `[TESTE — DADOS FICTÍCIOS]\n\n${topicBody(assignment.title)}\n\nA equipe simulou entrevistas com moradores de um bairro inventado e reuniu exemplos de dados para conferir a edição, o histórico e o envio à revisão. Os nomes, locais e acontecimentos não correspondem a fatos reais.\n\nEste material serve exclusivamente para testar a plataforma.`,
        tags: "teste, demonstracao",
        seo_description:
          "Conteúdo fictício de demonstração para validar edição, revisão e publicação local no Newsroom 360.",
        embargo: status === "scheduled" ? future(24) : null,
        sensitive: status === "legal",
      });
      const change = (target: Status, reason = "") => {
        story = transitionStory(users.chief, story.id, {
          target,
          version: story.version,
          reason,
          scheduled_at: target === "scheduled" ? future(48) : null,
        });
      };
      if (status === "draft") return story;
      if (status === "reporting" || status === "archived") {
        change(status, "Cenário fictício de demonstração.");
        return story;
      }
      change("writing");
      if (status === "writing") return story;
      change("review");
      if (status === "review") return story;
      if (status === "changes" || status === "legal") {
        change(status, "Revisar as informações simuladas antes de prosseguir.");
        return story;
      }
      change("approved");
      if (status === "approved") return story;
      change(status === "unpublished" ? "published" : status);
      if (status === "unpublished")
        change(
          "unpublished",
          "Retirada de conteúdo fictício para testar o fluxo de despublicação.",
        );
      return story;
    });
    const sourceIds = Array.from(
      { length: 5 },
      (_, i) =>
        createSource(i < 3 ? users.reporter : users.producer, {
          name: `[TESTE] Fonte fictícia ${i + 1}`,
          organization: "Instituto Comunitário de Demonstração",
          position: "Representante fictício",
          phone: "",
          email: `fonte${i + 1}@example.test`,
          notes:
            "Contato inventado para testar cadastro e confidencialidade. Não realizar contato real.",
          confidentiality: i === 2 ? "confidential" : "internal",
          consent: "Registro simulado, sem dados pessoais reais.",
        }).id,
    );
    const result: DemoResult = {
      created: true,
      accounts: roles.map((role) => ({
        email: demoAccounts[role].email,
        role,
        label: roleLabels[role],
      })),
      counts: {
        users: roles.length,
        assignments: assignments.length,
        stories: stories.length,
        sources: sourceIds.length,
        tasks: assignments.length,
        notes: assignments.length,
      },
      assignmentIds: assignments.map((a) => a.id),
      storyIds: stories.map((s) => s.id),
      sourceIds,
    };
    audit(users.admin.id, marker, "demo.seed.completed", JSON.stringify(result));
    return result;
  });
}
function topicBody(title: string) {
  return `A redação de demonstração prepara uma cobertura sobre “${title.replace("[TESTE] ", "")}". O exemplo permite experimentar diferentes etapas do trabalho jornalístico com informações inventadas.`;
}
