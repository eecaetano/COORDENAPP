import { NextResponse } from "next/server";
import { db } from "../../../../server/db";

export async function GET() {
  try {
    const result = await db.query("SELECT id, full_name AS name, role FROM teachers WHERE active = true ORDER BY full_name");
    return NextResponse.json({ users: result.rows }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "A lista de cadastros está indisponível." }, { status: 503 });
  }
}
