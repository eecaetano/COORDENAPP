import { NextResponse } from "next/server";
import { currentUser } from "../../../../lib/auth/session";
import { db } from "../../../../server/db";

export async function GET() {
  const user = await currentUser();
  if (!user || user.role !== "teacher") return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });
  const result = await db.query(
    "SELECT id, stage_id AS \"stageId\", stage_label AS \"stageLabel\", class_label AS \"classLabel\", subject_label AS \"subjectLabel\" FROM teacher_assignments WHERE teacher_id = $1 AND active = true ORDER BY stage_label, class_label, subject_label",
    [user.id],
  );
  const profile = await db.query("SELECT full_name AS name FROM teachers WHERE id = $1 AND active = true", [user.id]);
  return NextResponse.json({ assignments: result.rows, name: profile.rows[0]?.name || "" });
}
