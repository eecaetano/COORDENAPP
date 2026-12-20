import { NextResponse } from "next/server";
import { currentUser } from "../../../../lib/auth/session";
import { db } from "../../../../server/db";

const textFields = ["tema", "aulas", "objetivos", "conteudo", "metodologia", "avaliacao", "recursos", "bibliografia"] as const;
type DraftContent = Record<(typeof textFields)[number], string>;

async function ownedAssignment(assignmentId: string, teacherId: string) {
  return db.query(
    `SELECT a.id, a.stage_label, a.class_label, a.subject_label, t.full_name
     FROM teacher_assignments a JOIN teachers t ON t.id = a.teacher_id
     WHERE a.id = $1 AND a.teacher_id = $2 AND a.active = true AND t.active = true`,
    [assignmentId, teacherId],
  );
}

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user || user.role !== "teacher") return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });
  const assignmentId = new URL(request.url).searchParams.get("assignmentId") || "";
  try {
    const assignment = await ownedAssignment(assignmentId, user.id);
    if (!assignment.rowCount) return NextResponse.json({ error: "Atribuição não encontrada." }, { status: 404 });
    const draft = await db.query("SELECT content, updated_at FROM plan_drafts WHERE teacher_id = $1 AND assignment_id = $2", [user.id, assignmentId]);
    const source = assignment.rows[0];
    return NextResponse.json({
      draft: {
        professor: source.full_name,
        etapa: source.stage_label,
        turma: source.class_label,
        disciplina: source.subject_label,
        ...(draft.rows[0]?.content || {}),
      },
      updatedAt: draft.rows[0]?.updated_at || null,
    });
  } catch (error) {
    console.error("Falha ao carregar rascunho", error);
    return NextResponse.json({ error: "Não foi possível carregar o rascunho." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Requisição inválida." }, { status: 403 });
  const user = await currentUser();
  if (!user || user.role !== "teacher") return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });
  try {
    const body = await request.json();
    const assignmentId = String(body.assignmentId || "");
    const assignment = await ownedAssignment(assignmentId, user.id);
    if (!assignment.rowCount) return NextResponse.json({ error: "Atribuição não encontrada." }, { status: 404 });
    const raw = body.content && typeof body.content === "object" ? body.content as Record<string, unknown> : {};
    const content: Partial<DraftContent> = {};
    for (const field of textFields) {
      if (typeof raw[field] === "string") content[field] = raw[field].slice(0, field === "tema" || field === "aulas" ? 500 : 8000);
    }
    await db.query(
      `INSERT INTO plan_drafts (teacher_id, assignment_id, content, updated_at) VALUES ($1, $2, $3::jsonb, now())
       ON CONFLICT (teacher_id, assignment_id) DO UPDATE SET content = EXCLUDED.content, updated_at = now()`,
      [user.id, assignmentId, JSON.stringify(content)],
    );
    return NextResponse.json({ ok: true, updatedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Falha ao salvar rascunho", error);
    return NextResponse.json({ error: "Não foi possível salvar o rascunho." }, { status: 500 });
  }
}
