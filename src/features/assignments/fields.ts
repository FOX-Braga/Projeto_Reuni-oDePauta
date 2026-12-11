import { z } from "zod";

export const contentTypeLabels = {
  news: "Notícia",
  interview: "Entrevista",
  reportage: "Reportagem",
  service: "Serviço",
  analysis: "Análise",
  column: "Coluna",
  video: "Vídeo",
  audio: "Áudio",
  podcast: "Podcast",
  live: "Live",
  breaking: "Breaking News",
  script: "Roteiro",
  other: "Outro",
} as const;
export const contentTypes = Object.keys(contentTypeLabels) as [
  keyof typeof contentTypeLabels,
  ...(keyof typeof contentTypeLabels)[],
];
const text = z.string().trim().max(10000).default("");
const optionalDate = z.string().datetime({ offset: true }).nullable().default(null);
export const assignmentDetailsSchema = z.object({
  content_type: z.enum(contentTypes).default("news"),
  planned_at: optionalDate,
  event: z.string().trim().max(500).default(""),
  link: z.union([z.url({ protocol: /^https?$/ }).max(2000), z.literal("")]).default(""),
  accreditation: text,
  questions: text,
  planned_sources: text,
  context: text,
  deliverables: z.array(z.string().trim().min(1).max(200)).max(30).default([]),
  sensitive: z.boolean().default(false),
  risk: text,
  embargo: optionalDate,
  checklist: z
    .array(
      z.object({ text: z.string().trim().min(1).max(300), completed: z.boolean().default(false) }),
    )
    .max(50)
    .default([]),
  observations: text,
});
export type AssignmentDetails = z.infer<typeof assignmentDetailsSchema>;

/** Creation checks run in the browser and again on the server; reads tolerate historical dates. */
export function assignmentDateIssues(
  input: Pick<AssignmentDetails, "embargo" | "planned_at"> & { deadline: string },
  now = Date.now(),
) {
  const issues: { path: "deadline" | "embargo" | "planned_at"; message: string }[] = [];
  for (const [path, label] of [
    ["deadline", "O prazo editorial"],
    ["embargo", "O embargo"],
    ["planned_at", "A data planejada"],
  ] as const) {
    const value = input[path];
    if (value && Date.parse(value) <= now)
      issues.push({ path, message: `${label} deve estar no futuro.` });
  }
  return issues;
}
