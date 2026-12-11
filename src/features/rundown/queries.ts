import { z } from "zod";
import type { SQLInputValue } from "node:sqlite";
import { getDb, transaction } from "@/lib/db";
import type { User } from "@/types/domain";
import { getBroadcastAccess } from "./service";
import { rundownStatuses, type RundownPage, type RundownSummary } from "./types";

const calendarDate = z.iso.date();
const querySchema = z
  .object({
    q: z.string().trim().max(200).default(""),
    from: calendarDate.optional(),
    to: calendarDate.optional(),
    program: z.string().trim().min(1).max(200).optional(),
    status: z.enum(rundownStatuses).optional(),
    editor_id: z.uuid().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).max(1000000).default(0),
  })
  .strict()
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    path: ["to"],
    message: "O fim do período deve ser igual ou posterior ao início.",
  });

export function listRundowns(user: User, params: URLSearchParams): RundownPage {
  getBroadcastAccess(user, "rundown");
  const query = querySchema.parse(Object.fromEntries(params));
  const clauses: string[] = [];
  const values: SQLInputValue[] = [];
  function filter(sql: string, value: SQLInputValue) {
    clauses.push(sql);
    values.push(value);
  }
  if (query.from) filter("r.edition_date>=?", query.from);
  if (query.to) filter("r.edition_date<=?", query.to);
  if (query.program) filter("r.program=?", query.program);
  if (query.status) filter("r.status=?", query.status);
  if (query.editor_id) filter("r.editor_id=?", query.editor_id);
  if (query.q) {
    const pattern = `%${query.q.replace(/[\\%_]/g, "\\$&")}%`;
    clauses.push(
      "(r.name LIKE ? ESCAPE '\\' OR r.program LIKE ? ESCAPE '\\' OR u.name LIKE ? ESCAPE '\\')",
    );
    values.push(pattern, pattern, pattern);
  }
  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  return transaction(() => {
    const db = getDb();
    const total = db
      .prepare(`SELECT count(*) AS total FROM rundowns r JOIN users u ON u.id=r.editor_id ${where}`)
      .get(...values)!.total as number;
    const items = db
      .prepare(
        `SELECT r.id,r.name,r.program,r.edition_date,r.starts_at,r.ends_at,
      r.editor_id,u.name AS editor_name,r.status,r.planned_duration_seconds,r.actual_duration_seconds,r.version,r.updated_at
      FROM rundowns r JOIN users u ON u.id=r.editor_id ${where}
      ORDER BY r.edition_date,r.starts_at,r.id LIMIT ? OFFSET ?`,
      )
      .all(...values, query.limit, query.offset) as unknown as RundownSummary[];
    const programs = db
      .prepare("SELECT DISTINCT program FROM rundowns ORDER BY program COLLATE NOCASE")
      .all()
      .map((row) => row.program as string);
    // Only names already visible on editions; no broad access to the people directory.
    const editors = db
      .prepare(
        "SELECT DISTINCT u.id,u.name FROM users u JOIN rundowns r ON r.editor_id=u.id ORDER BY u.name COLLATE NOCASE,u.id",
      )
      .all() as { id: string; name: string }[];
    return { items, total, limit: query.limit, offset: query.offset, programs, editors };
  });
}
