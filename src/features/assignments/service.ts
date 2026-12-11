import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getDb, transaction } from "@/lib/db";
import { assert } from "@/lib/errors";
import { audit, notify } from "@/lib/audit";
import { assignmentSchema, assignmentUpdateSchema } from "@/schemas";
import { assignmentDetailsSchema, assignmentDateIssues } from "./fields";
import {
  canCreateAssignment,
  canEditAssignment,
  isEditor,
  inScope,
} from "@/features/workflow/rules";
import type { User, Assignment } from "@/types/domain";

const select = `SELECT a.*,u.name AS assignee_name,e.name AS editor_name,p.name AS producer_name
  FROM assignments a JOIN users u ON a.assignee_id=u.id JOIN users e ON a.editor_id=e.id
  LEFT JOIN users p ON a.producer_id=p.id`;
function hydrate(row: Record<string, unknown>): Assignment {
  const reporters = getDb()
    .prepare(
      "SELECT u.id,u.name FROM assignment_reporters r JOIN users u ON u.id=r.user_id WHERE r.assignment_id=? ORDER BY u.id",
    )
    .all(String(row.id));
  const { details, ...base } = row;
  return {
    ...base,
    ...assignmentDetailsSchema.parse(JSON.parse(String(details))),
    reporter_ids: reporters.map((r) => String(r.id)),
    reporter_names: reporters.map((r) => String(r.name)),
  } as unknown as Assignment;
}
export function canReadAssignment(user: User, a: Assignment) {
  return (
    a.assignee_id === user.id ||
    a.editor_id === user.id ||
    a.created_by === user.id ||
    a.producer_id === user.id ||
    a.reporter_ids.includes(user.id) ||
    (isEditor(user) && inScope(user, a.desk))
  );
}
export function getAssignment(user: User, id: string) {
  const row = getDb().prepare(`${select} WHERE a.id=?`).get(id);
  assert(row, 404, "ASSIGNMENT_NOT_FOUND", "Pauta não encontrada.");
  const assignment = hydrate(row);
  assert(
    canReadAssignment(user, assignment),
    403,
    "FORBIDDEN",
    "Você não possui acesso a esta pauta.",
  );
  return assignment;
}
export function listAssignments(user: User, query = "", offset = 0) {
  const escaped = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
  return getDb()
    .prepare(
      `${select} WHERE
    (?=1 OR a.assignee_id=? OR a.editor_id=? OR a.created_by=? OR a.producer_id=? OR
      EXISTS (SELECT 1 FROM assignment_reporters r WHERE r.assignment_id=a.id AND r.user_id=?) OR (?=1 AND a.desk=?))
    AND (a.title LIKE ? ESCAPE '\\' OR a.briefing LIKE ? ESCAPE '\\') ORDER BY a.deadline ASC LIMIT 100 OFFSET ?`,
    )
    .all(
      user.role === "chief" ? 1 : 0,
      user.id,
      user.id,
      user.id,
      user.id,
      user.id,
      isEditor(user) ? 1 : 0,
      user.desk,
      escaped,
      escaped,
      offset,
    )
    .map(hydrate);
}
type Input = z.infer<typeof assignmentSchema>;
function validatePeople(user: User, input: Input) {
  assert(
    inScope(user, input.desk),
    403,
    "DESK_FORBIDDEN",
    "Você não possui acesso a esta editoria.",
  );
  function check(id: string, roles: string[], field: string, message: string) {
    const person = getDb().prepare("SELECT role,desk FROM users WHERE id=? AND active=1").get(id);
    if (
      !person ||
      !roles.includes(String(person.role)) ||
      (person.desk !== input.desk && person.role !== "chief")
    )
      throw new z.ZodError([{ code: "custom", path: [field], message }]);
  }
  check(
    input.assignee_id,
    ["reporter", "producer", "editor", "chief", "freelancer"],
    "assignee_id",
    "Selecione um responsável ativo da editoria.",
  );
  check(
    input.editor_id,
    ["editor", "chief"],
    "editor_id",
    "Selecione um editor ativo responsável por esta editoria.",
  );
  if (input.producer_id)
    check(
      input.producer_id,
      ["producer", "chief"],
      "producer_id",
      "Selecione um produtor ativo da editoria.",
    );
  for (const id of input.reporter_ids)
    check(
      id,
      ["reporter", "freelancer"],
      "reporter_ids",
      "Selecione repórteres ativos da editoria.",
    );
  if (!isEditor(user))
    assert(
      input.assignee_id === user.id,
      403,
      "ASSIGN_FORBIDDEN",
      "Somente editores podem atribuir pautas a outras pessoas.",
    );
}
function saveReporters(id: string, reporters: string[]) {
  getDb().prepare("DELETE FROM assignment_reporters WHERE assignment_id=?").run(id);
  for (const reporter of reporters)
    getDb().prepare("INSERT INTO assignment_reporters VALUES (?,?)").run(id, reporter);
}
function team(
  input: Pick<Assignment, "assignee_id" | "editor_id" | "producer_id" | "reporter_ids">,
) {
  return new Set([
    input.assignee_id,
    input.editor_id,
    ...input.reporter_ids,
    ...(input.producer_id ? [input.producer_id] : []),
  ]);
}
export function createAssignment(user: User, raw: unknown) {
  assert(canCreateAssignment(user), 403, "FORBIDDEN", "Seu perfil não pode criar pautas.");
  const input = assignmentSchema.parse(raw);
  return transaction(() => {
    validatePeople(user, input);
    const id = randomUUID(),
      now = new Date().toISOString();
    getDb()
      .prepare(
        `INSERT INTO assignments
      (id,title,briefing,desk,priority,assignee_id,editor_id,deadline,location,tags,created_by,created_at,updated_at,producer_id,details)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(
        id,
        input.title,
        input.briefing,
        input.desk,
        input.priority,
        input.assignee_id,
        input.editor_id,
        input.deadline,
        input.location,
        input.tags,
        user.id,
        now,
        now,
        input.producer_id,
        JSON.stringify(assignmentDetailsSchema.parse(input)),
      );
    saveReporters(id, input.reporter_ids);
    audit(user.id, id, "assignment.created");
    for (const person of team(input))
      notify(person, `Pauta atribuída: ${input.title}`, `/pautas/${id}`);
    return getAssignment(user, id);
  });
}
export function updateAssignment(user: User, id: string, raw: unknown) {
  return transaction(() => {
    const a = getAssignment(user, id);
    assert(canEditAssignment(user, a), 403, "FORBIDDEN", "Você não pode editar esta pauta.");
    // Preserve additional fields omitted by older clients; version remains mandatory.
    const original = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
    const input = assignmentUpdateSchema.parse({ ...a, ...original, version: original.version });
    assert(a.status !== "archived", 409, "ARCHIVED", "Esta pauta está arquivada.");
    assert(
      a.version === input.version,
      409,
      "VERSION_CONFLICT",
      "A pauta foi alterada por outra pessoa. Recarregue antes de salvar.",
    );
    assert(
      ["draft", "reporting", "writing", "archived"].includes(input.status),
      422,
      "INVALID_STATUS",
      "Este status pertence ao workflow da matéria.",
    );
    if (input.status === "archived")
      assert(input.reason.length >= 5, 422, "REASON_REQUIRED", "Informe o motivo do arquivamento.");
    for (const issue of assignmentDateIssues(input)) {
      if (input[issue.path] !== a[issue.path])
        throw new z.ZodError([{ code: "custom", path: [issue.path], message: issue.message }]);
    }
    validatePeople(user, input);
    getDb()
      .prepare(
        `UPDATE assignments SET title=?,briefing=?,desk=?,priority=?,assignee_id=?,editor_id=?,deadline=?,location=?,tags=?,
      status=?,version=version+1,updated_at=?,producer_id=?,details=? WHERE id=? AND version=?`,
      )
      .run(
        input.title,
        input.briefing,
        input.desk,
        input.priority,
        input.assignee_id,
        input.editor_id,
        input.deadline,
        input.location,
        input.tags,
        input.status,
        new Date().toISOString(),
        input.producer_id,
        JSON.stringify(assignmentDetailsSchema.parse(input)),
        id,
        input.version,
      );
    saveReporters(id, input.reporter_ids);
    audit(user.id, id, "assignment.updated", input.reason);
    const oldTeam = team(a);
    for (const person of team(input))
      if (!oldTeam.has(person) || a.deadline !== input.deadline)
        notify(person, `Pauta atualizada: ${input.title}`, `/pautas/${id}`);
    return getAssignment(user, id);
  });
}
