import { NextResponse } from "next/server";
import { currentUser, createSessionToken, setSessionCookie } from "../../../../lib/auth/session";
import { hashPassword, verifyPassword } from "../../../../lib/auth/security";
import { db } from "../../../../server/db";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Requisição inválida." }, { status: 403 });
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Entre novamente para continuar." }, { status: 401 });
  try {
    const body = await request.json();
    const current = String(body.currentPassword || "");
    const next = String(body.newPassword || "");
    if (next.length < 12 || next.length > 128) return NextResponse.json({ error: "A nova senha deve ter de 12 a 128 caracteres." }, { status: 400 });
    const result = await db.query("SELECT password_hash, role FROM teachers WHERE id = $1 AND active = true", [user.id]);
    if (result.rows[0]?.role === "teacher" || result.rows[0]?.role === "admin") return NextResponse.json({ error: "A senha desta função é definida pela administração." }, { status: 403 });
    if (!result.rowCount || !(await verifyPassword(current, result.rows[0].password_hash))) return NextResponse.json({ error: "Senha atual incorreta." }, { status: 401 });
    const update = await db.query("UPDATE teachers SET password_hash = $2, session_version = session_version + 1, updated_at = now() WHERE id = $1 RETURNING session_version", [user.id, await hashPassword(next)]);
    const refreshed = { ...user, sessionVersion: update.rows[0].session_version };
    await setSessionCookie(await createSessionToken(refreshed));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Falha ao alterar senha", error);
    return NextResponse.json({ error: "Não foi possível alterar a senha." }, { status: 500 });
  }
}
