import { randomUUID } from "node:crypto";
import { z } from "zod";
import { assert } from "@/lib/errors";
import { getDb } from "@/lib/db";
import { audit } from "@/lib/audit";
import type { User } from "@/types/domain";
import { broadcastCapabilities } from "./access";
import { getBroadcastAccess } from "./service";

const inputSchema = z
  .object({
    name: z.string().trim().min(3).max(200),
    program: z.string().trim().min(2).max(200),
    edition_date: z.iso.date(),
    starts_at: z.iso.datetime({ offset: true }),
    ends_at: z.iso.datetime({ offset: true }),
    editor_id: z.uuid(),
    producer_id: z.uuid().nullable().optional(),
    notes: z.string().trim().max(5000).default(""),
  })
  .strict()
  .refine((value) => Date.parse(value.ends_at) > Date.parse(value.starts_at), {
    path: ["ends_at"],
    message: "O término deve ser posterior ao início.",
  });

export function rundownCreationOptions(user: User) {
  getBroadcastAccess(user, "rundown");
  assert(
    broadcastCapabilities(user)["rundown.create"],
    403,
    "CAPABILITY_REQUIRED",
    "Seu perfil pode consultar o Espelho, mas não criar edições.",
  );
  const db = getDb();
  return {
    editors: db
      .prepare("SELECT id,name FROM users WHERE active=1 AND role IN ('chief','editor') ORDER BY name COLLATE NOCASE,id")
      .all() as { id: string; name: string }[],
    producers: db
      .prepare("SELECT id,name FROM users WHERE active=1 AND role='producer' ORDER BY name COLLATE NOCASE,id")
      .all() as { id: string; name: string }[],
  };
}

export function createRundown(user: User, body: unknown) {
  getBroadcastAccess(user, "rundown");
  assert(
    broadcastCapabilities(user)["rundown.create"],
    403,
    "CAPABILITY_REQUIRED",
    "Seu perfil pode consultar o Espelho, mas não criar edições.",
  );
  const input = inputSchema.parse(body);
  const db = getDb();
  const editor = db
    .prepare("SELECT id FROM users WHERE id=? AND active=1 AND role IN ('chief','editor')")
    .get(input.editor_id);
  assert(editor, 422, "INVALID_EDITOR", "Selecione um editor-chefe ou editor ativo.");
  if (input.producer_id) {
    const producer = db
      .prepare("SELECT id FROM users WHERE id=? AND active=1 AND role='producer'")
      .get(input.producer_id);
    assert(producer, 422, "INVALID_PRODUCER", "Selecione um produtor ativo.");
  }
  const id = randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO rundowns
      (id,name,program,edition_date,starts_at,ends_at,editor_id,producer_id,notes,status,
       planned_duration_seconds,actual_duration_seconds,version,created_by,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,'DRAFT',0,NULL,1,?,?,?)`,
  ).run(
    id,
    input.name,
    input.program,
    input.edition_date,
    new Date(input.starts_at).toISOString(),
    new Date(input.ends_at).toISOString(),
    input.editor_id,
    input.producer_id ?? null,
    input.notes,
    user.id,
    now,
    now,
  );
  audit(user.id, id, "rundown.created", `Edição ${input.name} · ${input.edition_date}`);
  return { id, name: input.name, status: "DRAFT" as const };
}
