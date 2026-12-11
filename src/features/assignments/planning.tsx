import { formatDate } from "@/components/ui";
import type { Assignment } from "@/types/domain";
import { contentTypeLabels } from "./fields";

export function AssignmentPlanning({ assignment: a }: { assignment: Assignment }) {
  const text = [
    ["Evento", a.event],
    ["Credenciamento", a.accreditation],
    ["Hipóteses/perguntas", a.questions],
    ["Fontes planejadas", a.planned_sources],
    ["Contexto", a.context],
    ["Risco/sensibilidade", a.risk],
    ["Observações", a.observations],
  ];
  return (
    <section className="panel detail-panel assignment-planning">
      <h2>Planejamento da pauta</h2>
      <div className="metadata-grid">
        <div>
          <small>TIPO DE CONTEÚDO</small>
          <strong>{contentTypeLabels[a.content_type]}</strong>
        </div>
        <div>
          <small>EDITOR RESPONSÁVEL</small>
          <strong>{a.editor_name}</strong>
        </div>
        <div>
          <small>REPÓRTERES</small>
          <strong>{a.reporter_names?.join(", ") || "Não definidos"}</strong>
        </div>
        <div>
          <small>PRODUTOR</small>
          <strong>{a.producer_name || "Não definido"}</strong>
        </div>
        <div>
          <small>DATA/HORA PLANEJADA</small>
          <strong>{a.planned_at ? formatDate(a.planned_at) : "Não definida"}</strong>
        </div>
        <div>
          <small>EMBARGO</small>
          <strong>{a.embargo ? formatDate(a.embargo) : "Sem embargo"}</strong>
        </div>
        <div>
          <small>SENSIBILIDADE</small>
          <strong>{a.sensitive ? "Cobertura sensível" : "Sem indicação"}</strong>
        </div>
      </div>
      {a.link && (
        <p>
          <a href={a.link} target="_blank" rel="noopener noreferrer">
            Abrir link da cobertura
          </a>
        </p>
      )}
      {text
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label}>
            <h3>{label}</h3>
            <p className="preserve-lines">{value}</p>
          </div>
        ))}
      {a.deliverables.length > 0 && (
        <>
          <h3>Entregáveis</h3>
          <ul>
            {a.deliverables.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </>
      )}
      {a.checklist.length > 0 && (
        <>
          <h3>Checklist</h3>
          <ul>
            {a.checklist.map((item, i) => (
              <li key={i}>
                {item.completed ? "✓" : "○"} {item.text}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
