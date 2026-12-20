import { NextResponse } from "next/server";
import { currentUser } from "../../../../lib/auth/session";
import { db } from "../../../../server/db";

const allowedStages = new Set(["EFAF", "MEDIO", "TECNICO"]);

export async function GET() {
  const user = await currentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });
  const [teachers, assignments] = await Promise.all([
    db.query("SELECT id, full_name AS name FROM teachers WHERE active = true AND role = 'teacher' ORDER BY full_name"),
    db.query("SELECT a.id, a.teacher_id AS \"teacherId\", t.full_name AS \"teacherName\", a.stage_id AS \"stageId\", a.stage_label AS \"stageLabel\", a.class_label AS \"classLabel\", a.subject_label AS \"subjectLabel\", a.drive_path AS \"drivePath\" FROM teacher_assignments a JOIN teachers t ON t.id = a.teacher_id WHERE a.active = true ORDER BY t.full_name, a.stage_label, a.class_label, a.subject_label"),
  ]);
  return NextResponse.json({ teachers: teachers.rows, assignments: assignments.rows });
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Requisição inválida." }, { status: 403 });
  const user = await currentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });
  try {
    const body = await request.json();
    const teacherId = String(body.teacherId || "");
    const stageId = String(body.stageId || "");
    const stageLabel = String(body.stageLabel || "").trim().slice(0, 100);
    const classLabel = String(body.classLabel || "").trim().slice(0, 100);
    const subjectLabel = String(body.subjectLabel || "").trim().slice(0, 120);
    const drivePath = String(body.drivePath || "").trim().replace(/\\/g, "/").split("/").filter(Boolean).join("/").slice(0, 500);
    if (drivePath.split("/").some((part) => part === "." || part === "..")) return NextResponse.json({ error: "O caminho do Drive contém uma parte inválida." }, { status: 400 });
    if (!teacherId || !allowedStages.has(stageId) || !stageLabel || !classLabel || !subjectLabel) return NextResponse.json({ error: "Preencha etapa, série/turma e disciplina." }, { status: 400 });
    const result = await db.query(
      "INSERT INTO teacher_assignments (teacher_id, stage_id, stage_label, class_label, subject_label, drive_path) SELECT id, $2, $3, $4, $5, $6 FROM teachers WHERE id = $1 AND active = true AND role = 'teacher' RETURNING id, teacher_id AS \"teacherId\", stage_id AS \"stageId\", stage_label AS \"stageLabel\", class_label AS \"classLabel\", subject_label AS \"subjectLabel\", drive_path AS \"drivePath\"",
      [teacherId, stageId, stageLabel, classLabel, subjectLabel, drivePath],
    );
    if (!result.rowCount) return NextResponse.json({ error: "Professor ativo não encontrado." }, { status: 404 });
    return NextResponse.json({ assignment: result.rows[0] }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string })?.code === "23505") return NextResponse.json({ error: "Essa atribuição já existe." }, { status: 409 });
    console.error("Falha ao salvar atribuição", error);
    return NextResponse.json({ error: "Não foi possível salvar a atribuição." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Requisição inválida." }, { status: 403 });
  const user = await currentUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });
  try {
    const body = await request.json();
    await db.query("DELETE FROM teacher_assignments WHERE id = $1", [String(body.id || "")]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Falha ao remover atribuição", error);
    return NextResponse.json({ error: "Não foi possível remover a atribuição." }, { status: 500 });
  }
}
