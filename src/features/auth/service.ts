import { randomBytes, randomUUID } from "node:crypto";
import { getDb, transaction } from "@/lib/db";
import { hashPassword, verifyPassword, hashToken } from "@/lib/crypto";
import { assert } from "@/lib/errors";
import { audit } from "@/lib/audit";
import { passwordChangeSchema } from "@/schemas";
import type { ActiveSession } from "./types";
import type { User, Role } from "@/types/domain";
export const cookieName = "newsroom_session";
const dummyHash = hashPassword(randomBytes(32).toString("hex"));
export function needsSetup() {
  return Number(getDb().prepare("SELECT count(*) AS n FROM users").get()?.n) === 0;
}
export function createUser(input: {
  name: string;
  email: string;
  password: string;
  role: Role;
  desk: string;
}) {
  const id = randomUUID();
  assert(
    !getDb().prepare("SELECT id FROM users WHERE email=? COLLATE NOCASE").get(input.email),
    409,
    "EMAIL_EXISTS",
    "Já existe uma conta com esse e-mail.",
  );
  getDb()
    .prepare(
      "INSERT INTO users (id,name,email,password_hash,role,desk,created_at) VALUES (?,?,?,?,?,?,?)",
    )
    .run(
      id,
      input.name,
      input.email.toLowerCase(),
      hashPassword(input.password),
      input.role,
      input.desk,
      new Date().toISOString(),
    );
  return getDb()
    .prepare("SELECT id,name,email,role,desk,active FROM users WHERE id=?")
    .get(id) as unknown as User;
}
export function setup(input: { name: string; email: string; password: string; desk: string }) {
  return transaction(() => {
    assert(needsSetup(), 409, "SETUP_COMPLETE", "O ambiente já foi configurado.");
    return createUser({ ...input, role: "admin" });
  });
}
export function login(email: string, password: string) {
  const db = getDb(),
    key = hashToken(email.toLowerCase()),
    now = Date.now();
  const attempts = db
    .prepare("SELECT attempts,expires_at FROM login_attempts WHERE key=?")
    .get(key);
  assert(
    !attempts || Number(attempts.expires_at) <= now || Number(attempts.attempts) < 8,
    429,
    "TOO_MANY_ATTEMPTS",
    "Muitas tentativas. Aguarde 15 minutos.",
  );
  const row = db.prepare("SELECT * FROM users WHERE email=? COLLATE NOCASE").get(email);
  const valid = verifyPassword(password, String(row?.password_hash ?? dummyHash));
  if (!row || !row.active || !valid) {
    db.prepare(
      "INSERT INTO login_attempts VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN expires_at < ? THEN 1 ELSE attempts+1 END, expires_at=CASE WHEN expires_at < ? THEN excluded.expires_at ELSE expires_at END",
    ).run(key, now + 900000, now, now);
    assert(false, 401, "INVALID_CREDENTIALS", "E-mail ou senha inválidos.");
  }
  db.prepare("DELETE FROM login_attempts WHERE key=?").run(key);
  const token = randomBytes(32).toString("base64url");
  const hours = Math.max(1, Math.min(24, Number(process.env.SESSION_HOURS) || 8));
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now);
  db.prepare(
    "INSERT INTO sessions (token_hash,user_id,expires_at,created_at,id) VALUES (?,?,?,?,?)",
  ).run(
    hashToken(token),
    String(row.id),
    now + hours * 3600000,
    new Date().toISOString(),
    randomUUID(),
  );
  db.prepare("INSERT INTO audit_events VALUES (?,?,?,?,?,?)").run(
    randomUUID(),
    String(row.id),
    String(row.id),
    "session.login",
    "",
    new Date().toISOString(),
  );
  return { token, maxAge: hours * 3600 };
}
export function sessionUser(token?: string): User | null {
  if (!token) return null;
  return (
    (getDb()
      .prepare(
        "SELECT u.id,u.name,u.email,u.role,u.desk,u.active FROM users u JOIN sessions s ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1",
      )
      .get(hashToken(token), Date.now()) as unknown as User) ?? null
  );
}
export function logout(token?: string) {
  if (token) getDb().prepare("DELETE FROM sessions WHERE token_hash=?").run(hashToken(token));
}

function requireActiveSession(user: User, token: string) {
  assert(
    sessionUser(token)?.id === user.id,
    401,
    "UNAUTHENTICATED",
    "Sua sessão expirou. Entre novamente.",
  );
}

export function listSessions(user: User, token: string): ActiveSession[] {
  return getDb()
    .prepare(
      "SELECT id,created_at,expires_at,token_hash=? AS current FROM sessions WHERE user_id=? AND expires_at>? ORDER BY current DESC,created_at DESC",
    )
    .all(hashToken(token), user.id, Date.now())
    .map((row) => ({
      id: String(row.id),
      created_at: String(row.created_at),
      expires_at: new Date(Number(row.expires_at)).toISOString(),
      current: Boolean(row.current),
    }));
}

export function revokeSession(user: User, token: string, id: string) {
  return transaction(() => {
    requireActiveSession(user, token);
    const db = getDb();
    const row = db
      .prepare("SELECT token_hash FROM sessions WHERE id=? AND user_id=? AND expires_at>?")
      .get(id, user.id, Date.now());
    assert(row, 404, "SESSION_NOT_FOUND", "Sessão não encontrada.");
    db.prepare("DELETE FROM sessions WHERE id=? AND user_id=?").run(id, user.id);
    audit(user.id, user.id, "session.revoked");
    return { ok: true, current: row.token_hash === hashToken(token) };
  });
}

export function revokeOtherSessions(user: User, token: string) {
  return transaction(() => {
    requireActiveSession(user, token);
    const result = getDb()
      .prepare("DELETE FROM sessions WHERE user_id=? AND token_hash<>?")
      .run(user.id, hashToken(token));
    audit(user.id, user.id, "session.others_revoked");
    return { ok: true, revoked: Number(result.changes) };
  });
}

// Run before the mutation transaction so failed attempts survive its rollback.
export function verifyCurrentPassword(user: User, password: string) {
  const db = getDb(),
    key = hashToken(`password-change:${user.id}`),
    now = Date.now();
  const attempt = db.prepare("SELECT attempts,expires_at FROM login_attempts WHERE key=?").get(key);
  assert(
    !attempt || Number(attempt.expires_at) <= now || Number(attempt.attempts) < 8,
    429,
    "TOO_MANY_ATTEMPTS",
    "Muitas tentativas. Aguarde 15 minutos.",
  );
  const row = db.prepare("SELECT password_hash FROM users WHERE id=? AND active=1").get(user.id);
  if (!row || !verifyPassword(password, String(row.password_hash))) {
    db.prepare(
      "INSERT INTO login_attempts VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN expires_at<=? THEN 1 ELSE attempts+1 END,expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END",
    ).run(key, now + 900000, now, now);
    assert(false, 403, "INVALID_CURRENT_PASSWORD", "A senha atual está incorreta.");
  }
}

export function changePassword(user: User, token: string, body: unknown) {
  const input = passwordChangeSchema.parse(body);
  return transaction(() => {
    requireActiveSession(user, token);
    const db = getDb();
    const row = db.prepare("SELECT password_hash FROM users WHERE id=? AND active=1").get(user.id);
    assert(
      row && verifyPassword(input.current_password, String(row.password_hash)),
      409,
      "PASSWORD_CHANGED",
      "A senha foi alterada. Recarregue e tente novamente.",
    );
    db.prepare("UPDATE users SET password_hash=? WHERE id=?").run(
      hashPassword(input.new_password),
      user.id,
    );
    db.prepare("DELETE FROM sessions WHERE user_id=? AND token_hash<>?").run(
      user.id,
      hashToken(token),
    );
    db.prepare("DELETE FROM login_attempts WHERE key IN (?,?)").run(
      hashToken(`password-change:${user.id}`),
      hashToken(user.email.toLowerCase()),
    );
    audit(user.id, user.id, "user.password_changed");
    return { ok: true };
  });
}
