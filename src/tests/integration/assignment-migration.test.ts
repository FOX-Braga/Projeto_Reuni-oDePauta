import { describe, expect, it } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { migrate } from "@/lib/db";

describe("Migração 003 com dados existentes", () => {
  it("preserva pauta, matéria, nota, tarefa, fonte, auditoria e referências; pode ser reaplicada", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec("PRAGMA foreign_keys=ON");
      db.exec(readFileSync("migrations/001_initial.sql", "utf8"));
      db.exec(`CREATE TABLE schema_migrations(name TEXT PRIMARY KEY,applied_at TEXT NOT NULL);
        INSERT INTO schema_migrations VALUES ('001_initial.sql','before');
        INSERT INTO users VALUES ('u','Usuário','test@example.test','hash','editor','Política',1,'before');
        INSERT INTO assignments VALUES ('a','Título','Briefing','Política','urgent','u','u','past','local','tags','reporting',7,'u','created','updated');
        INSERT INTO stories (id,assignment_id,title,slug,desk,author_id,created_at,updated_at) VALUES ('s','a','Matéria','slug','Política','u','before','before');
        INSERT INTO assignment_notes VALUES ('n','a','Nota preservada','u','before');
        INSERT INTO sources VALUES ('f','encrypted','u','confidential','before');
        INSERT INTO assignment_sources VALUES ('a','f');
        INSERT INTO tasks VALUES ('t','Tarefa','u','a','past','high',0,'u');
        INSERT INTO audit_events VALUES ('e','u','a','assignment.created','','before');`);
      const old = db.prepare("SELECT * FROM assignments WHERE id='a'").get();
      migrate(db);
      migrate(db);
      expect(db.prepare("SELECT * FROM assignments WHERE id='a'").get()).toMatchObject({
        ...old,
        details: "{}",
        producer_id: null,
      });
      for (const [table, key] of [
        ["stories", "assignment_id"],
        ["assignment_notes", "assignment_id"],
        ["assignment_sources", "assignment_id"],
        ["tasks", "assignment_id"],
        ["audit_events", "entity_id"],
      ])
        expect(db.prepare(`SELECT count(*) AS n FROM ${table} WHERE ${key}='a'`).get()?.n).toBe(1);
      expect(db.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
      expect(db.prepare("PRAGMA integrity_check").get()?.integrity_check).toBe("ok");
      expect(() =>
        db.exec("UPDATE assignments SET priority='breaking' WHERE id='a'"),
      ).not.toThrow();
      expect(() => db.exec("UPDATE audit_events SET reason='modified'")).toThrow(/immutable/);
      expect(() => db.exec("INSERT INTO assignment_reporters VALUES ('a','missing')")).toThrow();
    } finally {
      db.close();
    }
  });
  it("faz rollback e restaura as FKs quando dados antigos possuem referências inválidas", () => {
    const db = new DatabaseSync(":memory:");
    try {
      db.exec(readFileSync("migrations/001_initial.sql", "utf8"));
      db.exec(readFileSync("migrations/002_session_management.sql", "utf8"));
      db.exec("PRAGMA foreign_keys=OFF");
      db.exec(`CREATE TABLE schema_migrations(name TEXT PRIMARY KEY,applied_at TEXT NOT NULL);
        INSERT INTO schema_migrations VALUES ('001_initial.sql','before'),('002_session_management.sql','before');
        INSERT INTO assignments VALUES ('broken','Título','Briefing','Política','urgent','missing','missing','past','','','draft',1,'missing','before','before');`);
      expect(() => migrate(db)).toThrow(/would break foreign keys/);
      expect(db.prepare("SELECT count(*) AS n FROM assignments").get()?.n).toBe(1);
      expect(
        db
          .prepare("SELECT name FROM schema_migrations WHERE name='003_assignment_details.sql'")
          .get(),
      ).toBeUndefined();
      expect(
        db
          .prepare("PRAGMA table_info(assignments)")
          .all()
          .some((column) => column.name === "details"),
      ).toBe(false);
      expect(db.prepare("PRAGMA foreign_keys").get()?.foreign_keys).toBe(1);
    } finally {
      db.close();
    }
  });
});
