import { DatabaseSync } from "node:sqlite";
import { dirname, join, resolve } from "node:path";
// Runtime files must stay outside the bundler's asset dependency graph.
const { mkdirSync, readFileSync, readdirSync } = process.getBuiltinModule("node:fs");
let instance: DatabaseSync | undefined;
let depth = 0;
export function migrate(db: DatabaseSync) {
  const migrationDirectory = join(/* turbopackIgnore: true */ process.cwd(), "migrations");
  db.exec(
    "PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)",
  );
  for (const name of readdirSync(/* turbopackIgnore: true */ migrationDirectory)
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    const sql = readFileSync(/* turbopackIgnore: true */ join(migrationDirectory, name), "utf8");
    const rebuild = /^-- foreign_keys: rebuild\r?\n/.test(sql);
    if (rebuild) db.exec("PRAGMA foreign_keys=OFF");
    try {
      db.exec("BEGIN IMMEDIATE");
      try {
        if (!db.prepare("SELECT name FROM schema_migrations WHERE name=?").get(name)) {
          db.exec(sql);
          if (db.prepare("PRAGMA foreign_key_check").all().length)
            throw new Error(`Migration ${name} would break foreign keys.`);
          db.prepare("INSERT INTO schema_migrations VALUES (?,?)").run(
            name,
            new Date().toISOString(),
          );
        }
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    } finally {
      if (rebuild) db.exec("PRAGMA foreign_keys=ON");
    }
  }
}
export function getDb() {
  if (!instance) {
    const path = resolve(
      /* turbopackIgnore: true */ process.env.DATABASE_PATH ?? "data/newsroom.sqlite",
    );
    mkdirSync(dirname(path), { recursive: true });
    instance = new DatabaseSync(path, { timeout: 5000 });
    migrate(instance);
  }
  return instance;
}
export function transaction<T>(run: () => T): T {
  if (depth) return run();
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  depth++;
  try {
    const value = run();
    db.exec("COMMIT");
    return value;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  } finally {
    depth--;
  }
}
