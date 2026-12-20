import { NextResponse } from "next/server";
import { verifyPassword } from "../../../../lib/auth/security";
import { createSessionToken, setSessionCookie } from "../../../../lib/auth/session";
import { db } from "../../../../server/db";

const dummyHash = `${Buffer.alloc(16).toString("base64url")}.${Buffer.alloc(64).toString("base64url")}`;

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Requisição inválida." }, { status: 403 });
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 10_000) return NextResponse.json({ error: "Dados inválidos." }, { status: 413 });
  let userId = "";
  let password = "";
  try {
    const body = await request.json();
    userId = typeof body.userId === "string" ? body.userId : "";
    password = typeof body.password === "string" ? body.password : "";
  } catch {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }
  if (password.length > 128 || !/^[0-9a-f-]{36}$/i.test(userId)) return NextResponse.json({ error: "Nome ou senha inválidos." }, { status: 401 });

  try {
    const guard = await db.query("SELECT blocked_until FROM login_guards WHERE teacher_id = $1", [userId]);
    if (guard.rows[0]?.blocked_until && new Date(guard.rows[0].blocked_until).getTime() > Date.now()) {
      return NextResponse.json({ error: "Acesso temporariamente bloqueado. Aguarde 15 minutos." }, { status: 429 });
    }
    const result = await db.query(
      "SELECT id, full_name, role, password_hash, active, session_version FROM teachers WHERE id = $1 LIMIT 1",
      [userId],
    );
    const teacher = result.rows[0];
    const expected = teacher?.role === "teacher" ? process.env.TEACHER_ACCESS_PASSWORD : null;
    const passwordMatches = expected ? password === expected : await verifyPassword(password, teacher?.password_hash || dummyHash);
    if (!teacher || !teacher.active || !passwordMatches) {
      if (teacher) await db.query(
        `INSERT INTO login_guards (teacher_id, failure_count, blocked_until, updated_at)
         VALUES ($1, 1, NULL, now())
         ON CONFLICT (teacher_id) DO UPDATE SET
           failure_count = login_guards.failure_count + 1,
           blocked_until = CASE WHEN login_guards.failure_count + 1 >= 5 THEN now() + interval '15 minutes' ELSE login_guards.blocked_until END,
           updated_at = now()`,
        [userId],
      );
      return NextResponse.json({ error: "Nome ou senha inválidos." }, { status: 401 });
    }
    await db.query("DELETE FROM login_guards WHERE teacher_id = $1", [userId]);
    const user = { id: teacher.id, name: teacher.full_name, role: teacher.role, sessionVersion: teacher.session_version } as const;
    await setSessionCookie(await createSessionToken(user));
    return NextResponse.json({ user: { name: user.name, role: user.role } });
  } catch (error) {
    console.error("Falha no login do COORDENAPP", error);
    return NextResponse.json({ error: "A autenticação está indisponível no momento." }, { status: 503 });
  }
}
