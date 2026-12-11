export const rundownStatuses = [
  "DRAFT",
  "PREPARING",
  "READY",
  "ON_AIR",
  "FINISHED",
  "ARCHIVED",
  "CANCELLED",
] as const;
export type RundownStatus = (typeof rundownStatuses)[number];
export const rundownStatusLabels: Record<RundownStatus, string> = {
  DRAFT: "Rascunho",
  PREPARING: "Em preparação",
  READY: "Pronto",
  ON_AIR: "No ar",
  FINISHED: "Encerrado",
  ARCHIVED: "Arquivado",
  CANCELLED: "Cancelado",
};
export interface RundownSummary {
  id: string;
  name: string;
  program: string;
  edition_date: string;
  starts_at: string;
  ends_at: string;
  editor_id: string;
  editor_name: string;
  status: RundownStatus;
  planned_duration_seconds: number;
  actual_duration_seconds: number | null;
  version: number;
  updated_at: string;
}
export interface RundownPage {
  items: RundownSummary[];
  total: number;
  limit: number;
  offset: number;
  programs: string[];
  editors: { id: string; name: string }[];
}
