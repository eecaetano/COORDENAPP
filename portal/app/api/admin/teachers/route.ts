import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { currentUser } from "../../../../lib/auth/session";
import { hashPassword } from "../../../../lib/auth/security";
import { db } from "../../../../server/db";

export async function GET() {
  const admin = await currentUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });
  const result = await db.query("SELECT id, full_name AS name, role, active, created_at FROM teachers ORDER BY full_name");
  return NextResponse.json({ teachers: result.rows });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Requisição inválida." }, { status: 403 });
  const admin = await currentUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });
  try {
    const body = await request.json();
    const name = String(body.name || "").trim().replace(/\s+/g, " ");
    if (name.length < 2 || name.length > 160) return NextResponse.json({ error: "Informe o nome completo." }, { status: 400 });
    const role = ["teacher", "coordination", "admin"].includes(body.role) ? body.role : "teacher";
    const initialPassword = role === "teacher" ? process.env.TEACHER_ACCESS_PASSWORD : role === "admin" ? process.env.ADMIN_ACCESS_PASSWORD : randomBytes(18).toString("base64url");
    if (!initialPassword) return NextResponse.json({ error: "Configure as senhas de acesso no ambiente do servidor." }, { status: 503 });
    const result = await db.query(
      "INSERT INTO teachers (full_name, role, password_hash) VALUES ($1, $2, $3) RETURNING id, full_name AS name, role, active",
      [name, role, await hashPassword(initialPassword)],
    );
    return NextResponse.json({ teacher: result.rows[0], initialPassword }, { status: 201 });
  } catch (error) {
    console.error("Falha ao cadastrar docente", error);
    return NextResponse.json({ error: "Não foi possível concluir o cadastro." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Requisição inválida." }, { status: 403 });
  const admin = await currentUser();
  if (!admin || admin.role !== "admin") return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });
  try {
    const body = await request.json();
    const id = String(body.id || "");
    if (typeof body.active !== "boolean") return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
    const selected = await db.query("SELECT role, active FROM teachers WHERE id = $1", [id]);
    if (!selected.rowCount) return NextResponse.json({ error: "Cadastro não encontrado." }, { status: 404 });
    if (!body.active && id === admin.id) return NextResponse.json({ error: "Não é possível desativar a própria conta enquanto está conectado." }, { status: 409 });
    if (!body.active && selected.rows[0].role === "admin") {
      const remaining = await db.query("SELECT count(*)::int AS count FROM teachers WHERE role = 'admin' AND active = true");
      if (remaining.rows[0].count <= 1) return NextResponse.json({ error: "Mantenha ao menos um administrador ativo." }, { status: 409 });
    }
    const result = await db.query(
      "UPDATE teachers SET active = $2, session_version = session_version + 1, updated_at = now() WHERE id = $1 RETURNING id, full_name AS name, role, active",
      [id, body.active],
    );
    if (!result.rowCount) return NextResponse.json({ error: "Cadastro não encontrado." }, { status: 404 });
    return NextResponse.json({ teacher: result.rows[0] });
  } catch (error) {
    console.error("Falha ao atualizar cadastro de docente", error);
    return NextResponse.json({ error: "Não foi possível atualizar o cadastro." }, { status: 500 });
  }
}
