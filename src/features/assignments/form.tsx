"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useUser } from "@/components/shell";
import { Button, Dialog, ErrorState, Field, Input } from "@/components/ui";
import { useResource } from "@/hooks/use-resource";
import { api, ApiError } from "@/services/api";
import { assignmentSchema, assignmentUpdateSchema } from "@/schemas";
import { assignmentDateIssues, contentTypeLabels } from "./fields";
import { desks, priorityLabels, type Assignment, type User } from "@/types/domain";
import { isEditor } from "@/features/workflow/rules";

export function localDate(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function iso(value: FormDataEntryValue | null) {
  if (!value) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? String(value) : date.toISOString();
}
function lines(value: FormDataEntryValue | null) {
  return String(value ?? "")
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);
}
export function AssignmentForm({
  assignment,
  onClose,
  onSaved,
}: {
  assignment?: Assignment;
  onClose: () => void;
  onSaved: () => void;
}) {
  const user = useUser(),
    people = useResource<User[]>("people");
  const [busy, setBusy] = useState(false),
    [dirty, setDirty] = useState(false);
  const [error, setError] = useState(""),
    [errors, setErrors] = useState<Record<string, string>>({});
  const [desk, setDesk] = useState(assignment?.desk ?? user.desk);
  const [assignee, setAssignee] = useState(assignment?.assignee_id ?? user.id);
  const [editor, setEditor] = useState(assignment?.editor_id ?? "");
  const [producer, setProducer] = useState(assignment?.producer_id ?? "");
  const [reporters, setReporters] = useState(assignment?.reporter_ids ?? []);
  const [status, setStatus] = useState(assignment?.status ?? "draft");
  const [uncertain, setUncertain] = useState(false);
  const lock = useRef(false);
  const operation = useRef<{ body: unknown; key: string } | null>(null);
  useEffect(() => {
    if (!dirty && !uncertain) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, uncertain]);
  function close() {
    if (lock.current) return;
    if (uncertain) {
      setError(
        "O resultado do envio ainda não foi confirmado. Reenvie a operação para recuperar a pauta sem duplicá-la.",
      );
      return;
    }
    if (!dirty || window.confirm("Descartar as alterações desta pauta?")) onClose();
  }
  function showErrors(form: HTMLFormElement, fields: Record<string, string>) {
    setErrors(fields);
    setError("Revise os campos indicados antes de salvar.");
    const control = form.elements.namedItem(Object.keys(fields)[0]) as HTMLElement | null;
    const section = control?.closest("details");
    if (section) section.open = true;
    control?.focus();
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current) return;
    const form = event.currentTarget;
    setError("");
    setErrors({});
    if (!operation.current) {
      const data = new FormData(form);
      // datetime-local displays minutes; keep original precision when the user did not change it.
      const dateValue = (name: "deadline" | "planned_at" | "embargo") => {
        const previous = assignment?.[name];
        return previous && data.get(name) === localDate(previous) ? previous : iso(data.get(name));
      };
      const checklist = lines(data.get("checklist")).map((text) => ({
        text,
        completed: assignment?.checklist.find((item) => item.text === text)?.completed ?? false,
      }));
      const raw = {
        ...Object.fromEntries(data),
        deadline: dateValue("deadline") ?? "",
        planned_at: dateValue("planned_at"),
        embargo: dateValue("embargo"),
        producer_id: data.get("producer_id") || null,
        reporter_ids: data.getAll("reporter_ids"),
        sensitive: data.get("sensitive") === "on",
        deliverables: lines(data.get("deliverables")),
        checklist,
        ...(assignment ? { version: assignment.version, status } : {}),
      };
      const parsed = (assignment ? assignmentUpdateSchema : assignmentSchema).safeParse(raw);
      if (!parsed.success) {
        showErrors(
          form,
          Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])),
        );
        return;
      }
      if (assignment) {
        const issues = assignmentDateIssues(parsed.data).filter(
          (i) => parsed.data[i.path] !== assignment[i.path],
        );
        if (issues.length) {
          showErrors(form, Object.fromEntries(issues.map((i) => [i.path, i.message])));
          return;
        }
      }
      operation.current = { body: parsed.data, key: crypto.randomUUID() };
    }
    lock.current = true;
    setBusy(true);
    try {
      await api(
        assignment ? `assignments/${assignment.id}` : "assignments",
        assignment ? "PATCH" : "POST",
        operation.current.body,
        { idempotencyKey: operation.current.key },
      );
      operation.current = null;
      setDirty(false);
      setUncertain(false);
      onSaved();
      onClose();
    } catch (failure) {
      const rejected =
        failure instanceof ApiError &&
        failure.status >= 400 &&
        failure.status < 500 &&
        failure.status !== 408 &&
        failure.code !== "IDEMPOTENCY_CONFLICT";
      if (rejected) {
        operation.current = null;
        setUncertain(false);
      } else setUncertain(true);
      if (failure instanceof ApiError && failure.fields) showErrors(form, failure.fields);
      else setError((failure as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const available =
    people.data?.filter((p) => p.active && (p.desk === desk || p.role === "chief")) ?? [];
  return (
    <Dialog
      title={assignment ? "Editar pauta" : "Uma nova história começa aqui"}
      onClose={close}
      wide
    >
      <form
        onSubmit={submit}
        onChange={() => setDirty(true)}
        className="form-grid assignment-form"
        noValidate
      >
        <fieldset disabled={busy || uncertain}>
          <Field label="Título da pauta" error={errors.title}>
            <Input
              name="title"
              required
              minLength={5}
              maxLength={200}
              defaultValue={assignment?.title}
              placeholder="O que a redação precisa acompanhar?"
            />
          </Field>
          <Field label="Briefing" error={errors.briefing}>
            <textarea
              name="briefing"
              required
              minLength={10}
              maxLength={10000}
              defaultValue={assignment?.briefing}
              placeholder="Contexto, abordagem e perguntas da apuração…"
              rows={4}
            />
          </Field>
          <div className="form-row">
            <Field label="Editoria" error={errors.desk}>
              <select
                name="desk"
                value={desk}
                onChange={(e) => {
                  setDesk(e.target.value);
                  setAssignee(user.id);
                  setEditor("");
                  setProducer("");
                  setReporters([]);
                }}
              >
                {(user.role === "chief" ? desks : [user.desk]).map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </Field>
            <Field label="Tipo de conteúdo" error={errors.content_type}>
              <select name="content_type" defaultValue={assignment?.content_type ?? "news"}>
                {Object.entries(contentTypeLabels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Prioridade" error={errors.priority}>
            <select name="priority" defaultValue={assignment?.priority ?? "normal"}>
              {Object.entries(priorityLabels).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <div className="form-row" key={desk}>
            <Field label="Responsável" error={errors.assignee_id}>
              <select
                name="assignee_id"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                required
              >
                <option value="">Selecione um responsável</option>
                {available
                  .filter(
                    (p) =>
                      ["reporter", "producer", "editor", "chief", "freelancer"].includes(p.role) &&
                      (isEditor(user) || p.id === user.id),
                  )
                  .map((p) => (
                    <option value={p.id} key={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Editor responsável" error={errors.editor_id}>
              <select
                name="editor_id"
                value={editor}
                onChange={(e) => setEditor(e.target.value)}
                required
              >
                <option value="">Selecione um editor</option>
                {available
                  .filter((p) => ["editor", "chief"].includes(p.role))
                  .map((p) => (
                    <option value={p.id} key={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </Field>
          </div>
          <div className="form-row">
            <Field
              label="Prazo editorial"
              error={errors.deadline}
              hint="Data e hora no fuso do seu dispositivo."
            >
              <Input
                name="deadline"
                type="datetime-local"
                required
                defaultValue={localDate(assignment?.deadline)}
              />
            </Field>
            <Field label="Data/hora planejada" error={errors.planned_at}>
              <Input
                name="planned_at"
                type="datetime-local"
                defaultValue={localDate(assignment?.planned_at)}
              />
            </Field>
          </div>
          <details className="assignment-section">
            <summary>Equipe e cobertura</summary>
            <div className="form-row" key={desk}>
              <Field
                label="Repórteres"
                error={errors.reporter_ids}
                hint="Seleção múltipla. No computador, use Ctrl ou Command para selecionar mais de uma pessoa."
              >
                <select
                  name="reporter_ids"
                  multiple
                  size={4}
                  value={reporters}
                  onChange={(e) =>
                    setReporters(Array.from(e.target.selectedOptions, (option) => option.value))
                  }
                >
                  {available
                    .filter((p) => ["reporter", "freelancer"].includes(p.role))
                    .map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Produtor" error={errors.producer_id}>
                <select
                  name="producer_id"
                  value={producer}
                  onChange={(e) => setProducer(e.target.value)}
                >
                  <option value="">Não definido</option>
                  {available
                    .filter((p) => ["producer", "chief"].includes(p.role))
                    .map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </Field>
            </div>
            <Field label="Evento" error={errors.event}>
              <Input name="event" maxLength={500} defaultValue={assignment?.event} />
            </Field>
            <div className="form-row">
              <Field label="Localização" error={errors.location}>
                <Input name="location" maxLength={300} defaultValue={assignment?.location} />
              </Field>
              <Field label="Link" error={errors.link}>
                <Input
                  name="link"
                  type="url"
                  maxLength={2000}
                  defaultValue={assignment?.link}
                  placeholder="https://"
                />
              </Field>
            </div>
            <Field label="Credenciamento" error={errors.accreditation}>
              <textarea
                name="accreditation"
                rows={2}
                maxLength={10000}
                defaultValue={assignment?.accreditation}
              />
            </Field>
          </details>
          <details className="assignment-section">
            <summary>Apuração e entregáveis</summary>
            <Field label="Hipóteses/perguntas" error={errors.questions}>
              <textarea
                name="questions"
                rows={3}
                maxLength={10000}
                defaultValue={assignment?.questions}
              />
            </Field>
            <Field
              label="Fontes planejadas"
              error={errors.planned_sources}
              hint="Use órgãos, bases públicas ou referências internas. Não inclua contatos confidenciais."
            >
              <textarea
                name="planned_sources"
                rows={3}
                maxLength={10000}
                defaultValue={assignment?.planned_sources}
              />
            </Field>
            <Field label="Contexto" error={errors.context}>
              <textarea
                name="context"
                rows={3}
                maxLength={10000}
                defaultValue={assignment?.context}
              />
            </Field>
            <Field
              label="Entregáveis"
              error={errors.deliverables}
              hint="Um por linha; até 30 itens."
            >
              <textarea
                name="deliverables"
                rows={3}
                defaultValue={assignment?.deliverables.join("\n")}
              />
            </Field>
            <Field
              label="Checklist"
              error={errors.checklist}
              hint="Um item por linha; até 50 itens."
            >
              <textarea
                name="checklist"
                rows={3}
                defaultValue={assignment?.checklist.map((item) => item.text).join("\n")}
              />
            </Field>
          </details>
          <details className="assignment-section">
            <summary>Cuidados editoriais e observações</summary>
            <label className="assignment-sensitive">
              <input name="sensitive" type="checkbox" defaultChecked={assignment?.sensitive} />{" "}
              Cobertura sensível
            </label>
            <Field label="Risco/sensibilidade" error={errors.risk}>
              <textarea name="risk" rows={3} maxLength={10000} defaultValue={assignment?.risk} />
            </Field>
            <Field
              label="Embargo"
              error={errors.embargo}
              hint="Data e hora no fuso do seu dispositivo."
            >
              <Input
                name="embargo"
                type="datetime-local"
                defaultValue={localDate(assignment?.embargo)}
              />
            </Field>
            <Field label="Tags" error={errors.tags}>
              <Input
                name="tags"
                maxLength={500}
                defaultValue={assignment?.tags}
                placeholder="Separe por vírgulas"
              />
            </Field>
            <Field label="Observações" error={errors.observations}>
              <textarea
                name="observations"
                rows={3}
                maxLength={10000}
                defaultValue={assignment?.observations}
              />
            </Field>
          </details>
          {assignment && (
            <>
              <Field label="Status">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Assignment["status"])}
                >
                  <option value="draft">Rascunho</option>
                  <option value="reporting">Em apuração</option>
                  <option value="writing">Em redação</option>
                  <option value="archived">Arquivar</option>
                </select>
              </Field>
              {status === "archived" && (
                <Field label="Motivo do arquivamento" error={errors.reason}>
                  <textarea name="reason" required minLength={5} maxLength={2000} rows={2} />
                </Field>
              )}
            </>
          )}
        </fieldset>
        {people.error && <ErrorState message={people.error} retry={people.reload} />}
        {error && <ErrorState message={error} />}
        {uncertain && (
          <p role="status">
            O envio pode ter sido recebido. Reenvie os mesmos dados para confirmar o resultado; a
            pauta não será duplicada.
          </p>
        )}
        <div className="dialog-actions">
          <Button variant="secondary" type="button" onClick={close} disabled={busy || uncertain}>
            Cancelar
          </Button>
          <Button busy={busy} disabled={people.loading || !!people.error} type="submit">
            {uncertain ? "Reenviar e confirmar" : assignment ? "Salvar alterações" : "Criar pauta"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
