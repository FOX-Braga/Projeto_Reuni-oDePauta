"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useRef, useState, type FormEvent } from "react";
import {
  Button,
  EmptyState,
  ErrorState,
  Field,
  Input,
  LoadingState,
  PageTitle,
  formatDate,
  Dialog,
} from "@/components/ui";
import { useBroadcastFeatures, useUser } from "@/components/shell";
import { useResource } from "@/hooks/use-resource";
import { api, ApiError } from "@/services/api";
import { dateRange, durationLabel, type DatePeriod } from "./dates";
import { rundownStatuses, rundownStatusLabels, type RundownPage } from "./types";

export function RundownList() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ListFromUrl />
    </Suspense>
  );
}

function ListFromUrl() {
  const search = useSearchParams();
  const raw = search.toString();
  const period = (
    ["today", "tomorrow", "week", "range", "all"].includes(search.get("period") ?? "")
      ? search.get("period")
      : "today"
  ) as DatePeriod;
  const range =
    period === "range"
      ? { from: search.get("from") ?? "", to: search.get("to") ?? "" }
      : dateRange(period);
  const query = new URLSearchParams();
  for (const field of ["q", "program", "status", "editor_id", "offset", "limit"])
    if (search.get(field)) query.set(field, search.get(field)!);
  if (range.from) query.set("from", range.from);
  if (range.to) query.set("to", range.to);
  return (
    <ListResults key={query.toString()} path={`rundowns?${query}`} raw={raw} period={period} />
  );
}

function ListResults({ path, raw, period }: { path: string; raw: string; period: DatePeriod }) {
  const resource = useResource<RundownPage>(path);
  const features = useBroadcastFeatures();
  const user = useUser();
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const data = resource.data;
  const unavailable = "Recurso ainda indisponível.";
  function go(offset: number) {
    const params = new URLSearchParams(raw);
    params.set("offset", String(offset));
    router.replace(`/espelho?${params}`, { scroll: false });
  }
  return (
    <>
      <PageTitle
        eyebrow="PRODUÇÃO DO JORNAL"
        title="Espelho do Jornal"
        description="Planejamento e execução do jornal em tempo real."
        action={
          <div className="rundown-actions">
            {["chief", "editor", "producer"].includes(user.role) && (
              <Button onClick={() => setCreateOpen(true)}>+ Novo espelho</Button>
            )}
            <Button variant="secondary" disabled title={unavailable}>
              Duplicar anterior
            </Button>
          </div>
        }
      />
      <p className="rundown-notice">
        Crie edições para organizar a programação. A inclusão de blocos e a operação do jornal
        serão habilitadas nas próximas etapas.
      </p>
      <div className="panel rundown-list">
        {resource.loading && <LoadingState />}
        {resource.error && (
          <>
            <ErrorState message={resource.error} retry={resource.reload} />
            <Link className="btn btn-secondary" href="/espelho?period=all">
              Limpar filtros
            </Link>
          </>
        )}
        {data && (
          <>
            <RundownFilters key={raw} raw={raw} period={period} data={data} />
            <div className="rundown-list-meta">
              <span role="status">
                {data.total} {data.total === 1 ? "edição encontrada" : "edições encontradas"}
              </span>
              <Button variant="ghost" busy={resource.loading} onClick={resource.reload}>
                Atualizar lista
              </Button>
            </div>
            {resource.error && (
              <p className="rundown-notice" role="status">
                A lista abaixo mostra a última consulta recebida. Tente atualizar para confirmar os
                dados.
              </p>
            )}
            {data.items.length === 0 ? (
              <EmptyState
                title={data.total ? "Nenhuma edição nesta página" : "Nenhum espelho encontrado"}
                description="Experimente outro período ou limpe os filtros."
                action={
                  <Link className="btn btn-secondary" href="/espelho?period=all">
                    Ver todas as edições
                  </Link>
                }
              />
            ) : (
              <div className="rundown-cards">
                {data.items.map((edition) => (
                  <article
                    className="rundown-card"
                    key={edition.id}
                    aria-labelledby={`edition-${edition.id}`}
                  >
                    <div className="rundown-card-head">
                      <div>
                        <h2 id={`edition-${edition.id}`}>{edition.name}</h2>
                        <p>{edition.program}</p>
                      </div>
                      <span className={`badge rundown-status-${edition.status.toLowerCase()}`}>
                        {rundownStatusLabels[edition.status]}
                      </span>
                    </div>
                    <dl className="rundown-facts">
                      <div>
                        <dt>Data</dt>
                        <dd>
                          {new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(
                            new Date(`${edition.edition_date}T12:00:00Z`),
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>Horário previsto · Brasília</dt>
                        <dd>
                          {formatDate(edition.starts_at)} → {formatDate(edition.ends_at)}
                        </dd>
                      </div>
                      <div>
                        <dt>Editor responsável</dt>
                        <dd>{edition.editor_name}</dd>
                      </div>
                      <div>
                        <dt>Duração planejada dos itens</dt>
                        <dd>{durationLabel(edition.planned_duration_seconds)}</dd>
                      </div>
                      <div>
                        <dt>Duração atual</dt>
                        <dd>{durationLabel(edition.actual_duration_seconds)}</dd>
                      </div>
                      <div>
                        <dt>Última atualização</dt>
                        <dd>
                          {new Intl.DateTimeFormat("pt-BR", {
                            timeZone: "America/Sao_Paulo",
                            dateStyle: "short",
                            timeStyle: "short",
                          }).format(new Date(edition.updated_at))}
                        </dd>
                      </div>
                    </dl>
                    <div className="rundown-actions" aria-label={`Ações de ${edition.name}`}>
                      {[
                        "Abrir espelho",
                        "Modo execução",
                        "Imprimir",
                        "Exportar",
                        "Mais opções",
                      ].map((label) => (
                        <Button key={label} variant="secondary" disabled title="Disponível em uma etapa futura.">
                          {label}
                        </Button>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            )}
            <nav className="rundown-pagination" aria-label="Páginas dos espelhos">
              <Button
                variant="secondary"
                disabled={data.offset === 0}
                onClick={() => go(Math.max(0, data.offset - data.limit))}
              >
                Página anterior
              </Button>
              <span>
                Página {Math.floor(data.offset / data.limit) + 1} de{" "}
                {Math.max(1, Math.ceil(data.total / data.limit))}
              </span>
              <Button
                variant="secondary"
                disabled={data.offset + data.limit >= data.total}
                onClick={() => go(data.offset + data.limit)}
              >
                Próxima página
              </Button>
            </nav>
          </>
        )}
      </div>
      {features.teleprompter && (
        <Link className="btn btn-secondary" href="/teleprompter">
          Ir para Teleprompter
        </Link>
      )}
      {createOpen && (
        <RundownCreationForm
          onClose={() => setCreateOpen(false)}
          onSaved={() => {
            setCreateOpen(false);
            void resource.reload();
          }}
        />
      )}
    </>
  );
}

type CreationOptions = {
  editors: { id: string; name: string }[];
  producers: { id: string; name: string }[];
};

function localDateTime(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function RundownCreationForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const options = useResource<CreationOptions>("rundowns/options");
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const lock = useRef(false);
  const operation = useRef<{ body: unknown; key: string } | null>(null);
  const now = new Date();
  const defaultStart = new Date(now.getTime() + 60 * 60 * 1000);
  defaultStart.setMinutes(0, 0, 0);
  const defaultEnd = new Date(defaultStart.getTime() + 60 * 60 * 1000);

  function close() {
    if (lock.current) return;
    if (uncertain) {
      setError("O envio ainda não foi confirmado. Reenvie para confirmar sem criar outra edição.");
      return;
    }
    if (!dirty || window.confirm("Descartar os dados desta edição?")) onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !options.data) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setError("");
    setFieldErrors({});
    if (!operation.current) {
      const starts = String(data.get("starts_at"));
      const ends = String(data.get("ends_at"));
      if (!Number.isFinite(Date.parse(starts)) || !Number.isFinite(Date.parse(ends))) {
        setError("Informe horários de início e término válidos.");
        return;
      }
      if (Date.parse(ends) <= Date.parse(starts)) {
        setFieldErrors({ ends_at: "O término deve ser posterior ao início." });
        return;
      }
      const body = {
        name: String(data.get("name") ?? "").trim(),
        program: String(data.get("program") ?? "").trim(),
        edition_date: String(data.get("edition_date") ?? ""),
        starts_at: new Date(starts).toISOString(),
        ends_at: new Date(ends).toISOString(),
        editor_id: String(data.get("editor_id") ?? ""),
        producer_id: String(data.get("producer_id") ?? "") || null,
        notes: String(data.get("notes") ?? "").trim(),
      };
      operation.current = { body, key: crypto.randomUUID() };
    }
    lock.current = true;
    setBusy(true);
    try {
      await api("rundowns", "POST", operation.current.body, {
        idempotencyKey: operation.current.key,
      });
      operation.current = null;
      setDirty(false);
      setUncertain(false);
      onSaved();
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
      if (failure instanceof ApiError && failure.fields) setFieldErrors(failure.fields);
      setError((failure as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <Dialog title="Criar espelho do jornal" onClose={close} wide>
      <form className="form-grid assignment-form" onSubmit={submit} onChange={() => setDirty(true)} noValidate>
        {options.loading && <LoadingState />}
        {options.error && <ErrorState message={options.error} retry={options.reload} />}
        {options.data && (
          <fieldset disabled={busy || uncertain}>
            <div className="form-row">
              <Field label="Nome da edição" error={fieldErrors.name}>
                <Input name="name" required minLength={3} maxLength={200} placeholder="Jornal da noite · edição principal" />
              </Field>
              <Field label="Programa" error={fieldErrors.program}>
                <Input name="program" required minLength={2} maxLength={200} placeholder="Jornal da Noite" />
              </Field>
            </div>
            <div className="form-row">
              <Field label="Data da edição" error={fieldErrors.edition_date}>
                <Input name="edition_date" type="date" required defaultValue={localDateTime(now).slice(0, 10)} />
              </Field>
              <Field label="Editor responsável" error={fieldErrors.editor_id}>
                <select className="input" name="editor_id" required defaultValue="">
                  <option value="" disabled>Selecione um editor</option>
                  {options.data.editors.map((person) => <option value={person.id} key={person.id}>{person.name}</option>)}
                </select>
              </Field>
              <Field label="Produtor" error={fieldErrors.producer_id}>
                <select className="input" name="producer_id" defaultValue="">
                  <option value="">Sem produtor definido</option>
                  {options.data.producers.map((person) => <option value={person.id} key={person.id}>{person.name}</option>)}
                </select>
              </Field>
            </div>
            <div className="form-row">
              <Field label="Início previsto" hint="Horário local do dispositivo" error={fieldErrors.starts_at}>
                <Input name="starts_at" type="datetime-local" required defaultValue={localDateTime(defaultStart)} />
              </Field>
              <Field label="Término previsto" error={fieldErrors.ends_at}>
                <Input name="ends_at" type="datetime-local" required defaultValue={localDateTime(defaultEnd)} />
              </Field>
            </div>
            <Field label="Observações" error={fieldErrors.notes}>
              <textarea className="input" name="notes" maxLength={5000} rows={4} placeholder="Orientações gerais para esta edição" />
            </Field>
          </fieldset>
        )}
        {error && <p className="alert error" role="alert">{error}</p>}
        <div className="rundown-actions">
          <Button type="button" variant="secondary" disabled={busy || uncertain} onClick={close}>Cancelar</Button>
          <Button type="submit" busy={busy} disabled={!options.data || options.loading || !!options.error || uncertain}>
            {uncertain ? "Reenviar e confirmar" : "Criar edição"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function RundownFilters({
  raw,
  period,
  data,
}: {
  raw: string;
  period: DatePeriod;
  data: RundownPage;
}) {
  const params = new URLSearchParams(raw);
  const [selectedPeriod, setSelectedPeriod] = useState(period);
  const router = useRouter();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const query = new URLSearchParams();
    for (const [key, value] of values)
      if (String(value).trim()) query.set(key, String(value).trim());
    if (selectedPeriod === "range" && String(values.get("from")) > String(values.get("to"))) {
      const input = event.currentTarget.elements.namedItem("to") as HTMLInputElement;
      input.setCustomValidity("O fim do período deve ser igual ou posterior ao início.");
      input.reportValidity();
      return;
    }
    router.replace(`/espelho?${query}`, { scroll: false });
  }
  const program = params.get("program") ?? "";
  const editor = params.get("editor_id") ?? "";
  return (
    <form className="rundown-filters" onSubmit={submit} aria-label="Filtros do espelho">
      <Field label="Pesquisar espelho">
        <Input
          name="q"
          type="search"
          placeholder="Pesquisar espelho..."
          maxLength={200}
          defaultValue={params.get("q") ?? ""}
        />
      </Field>
      <Field label="Período">
        <select
          name="period"
          className="input"
          value={selectedPeriod}
          onChange={(e) => setSelectedPeriod(e.target.value as DatePeriod)}
        >
          <option value="today">Hoje</option>
          <option value="tomorrow">Amanhã</option>
          <option value="week">Esta semana</option>
          <option value="range">Período personalizado</option>
          <option value="all">Todas as datas</option>
        </select>
      </Field>
      {selectedPeriod === "range" && (
        <>
          <Field label="Data inicial">
            <Input
              name="from"
              type="date"
              required
              defaultValue={params.get("from") ?? ""}
              onChange={(e) => {
                const end = e.currentTarget.form?.elements.namedItem("to") as HTMLInputElement;
                end?.setCustomValidity("");
              }}
            />
          </Field>
          <Field label="Data final">
            <Input
              name="to"
              type="date"
              required
              defaultValue={params.get("to") ?? ""}
              onChange={(e) => e.currentTarget.setCustomValidity("")}
            />
          </Field>
        </>
      )}
      <Field label="Programa">
        <select name="program" className="input" defaultValue={program}>
          <option value="">Todos os programas</option>
          {program && !data.programs.includes(program) && (
            <option value={program}>{program}</option>
          )}
          {data.programs.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </Field>
      <Field label="Status">
        <select name="status" className="input" defaultValue={params.get("status") ?? ""}>
          <option value="">Todos os status</option>
          {rundownStatuses.map((status) => (
            <option value={status} key={status}>
              {rundownStatusLabels[status]}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Responsável">
        <select name="editor_id" className="input" defaultValue={editor}>
          <option value="">Todos os responsáveis</option>
          {editor && !data.editors.some((person) => person.id === editor) && (
            <option value={editor}>Responsável selecionado</option>
          )}
          {data.editors.map((person) => (
            <option value={person.id} key={person.id}>
              {person.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Edições por página">
        <select className="input" name="limit" defaultValue={String(data.limit)}>
          <option>20</option>
          <option>50</option>
          <option>100</option>
        </select>
      </Field>
      <div className="rundown-actions">
        <Button type="submit">Aplicar filtros</Button>
        <Link className="btn btn-secondary" href="/espelho?period=all">
          Limpar filtros
        </Link>
      </div>
    </form>
  );
}
