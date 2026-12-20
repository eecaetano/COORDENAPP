import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
import { Pool } from "pg";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { loadLocalEnv } from "./load-env.mjs";

await loadLocalEnv();
const scrypt = promisify(scryptCallback);
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined });
const io = createInterface({ input: stdin, output: stdout });

try {
  const keys = ["ADMIN_ACCESS_PASSWORD"];
  for (const key of keys) if (!process.env[key]) throw new Error(`${key} não configurada.`);
  const existing = await pool.query("SELECT count(*)::int AS count FROM teachers WHERE role = 'admin'");
  if (existing.rows[0].count) throw new Error("Já existe administrador. Este utilitário só pode criar o primeiro.");
  const name = (await io.question("Nome do administrador: ")).trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 160) throw new Error("Nome inválido.");
  const salt = randomBytes(16);
  const password = process.env.ADMIN_ACCESS_PASSWORD;
  const passwordHash = Buffer.from(await scrypt(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }));
  await pool.query("INSERT INTO teachers (full_name, role, password_hash) VALUES ($1, 'admin', $2)", [name, `${salt.toString("base64url")}.${passwordHash.toString("base64url")}`]);
  console.log(`Administrador criado: ${name}`);
  console.log("Use a senha administrativa definida no ambiente do servidor.");
} finally {
  await io.close();
  await pool.end();
}
