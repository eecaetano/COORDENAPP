import { NextResponse } from "next/server";
import { clearSessionCookie } from "../../../../lib/auth/session";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Requisição inválida." }, { status: 403 });
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
