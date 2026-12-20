import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { Pool } from "pg";
import { loadLocalEnv } from "./load-env.mjs";

await loadLocalEnv();
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined });
try {
  await pool.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  for (const file of ["001_initial.sql", "002_remove_cpf.sql"]) {
    const prior = await pool.query("SELECT 1 FROM schema_migrations WHERE name = $1", [file]);
    if (prior.rowCount) continue;
    await pool.query("BEGIN");
    const sql = await readFile(resolve("server/migrations", file), "utf8");
    await pool.query(sql);
    await pool.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
    await pool.query("COMMIT");
    console.log(`Migração aplicada: ${file}`);
  }
} finally {
  await pool.end();
}
