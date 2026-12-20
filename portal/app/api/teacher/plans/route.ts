import { NextResponse } from "next/server";
import { currentUser } from "../../../../lib/auth/session";
import { db } from "../../../../server/db";

export const runtime = "nodejs";
const stages = new Set(["EFAF", "MEDIO", "TECNICO"]);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Requisição inválida." }, { status: 403 });
  const user = await currentUser();
  if (!user || user.role !== "teacher") return NextResponse.json({ error: "Acesso restrito." }, { status: 403 });
  if (Number(request.headers.get("content-length") || 0) > 14 * 1024 * 1024) return NextResponse.json({ error: "O PDF deve ter até 10 MB." }, { status: 413 });

  const endpoint = process.env.GOOGLE_SCRIPT_URL;
  const secret = process.env.GOOGLE_SCRIPT_SECRET;
  if (!endpoint || !secret) return NextResponse.json({ error: "O envio para o Drive ainda não está conectado." }, { status: 503 });

  let form: FormData;
  try { form = await request.formData(); }
  catch { return NextResponse.json({ error: "Não foi possível ler o arquivo enviado." }, { status: 400 }); }
  const requestId = String(form.get("requestId") || "");
  const assignmentId = String(form.get("assignmentId") || "");
  const file = form.get("file");
  if (!uuidPattern.test(requestId) || !(file instanceof File)) return NextResponse.json({ error: "Dados do envio inválidos." }, { status: 400 });
  if (file.size < 8 || file.size > 10 * 1024 * 1024 || (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf"))) {
    return NextResponse.json({ error: "Selecione um PDF válido de até 10 MB." }, { status: 400 });
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.subarray(0, 5).toString("ascii") !== "%PDF-") return NextResponse.json({ error: "O conteúdo do arquivo não é um PDF válido." }, { status: 400 });

  try {
    const assignment = await db.query(
      `SELECT a.stage_id, a.stage_label, a.class_label, a.subject_label, a.drive_path, t.full_name
       FROM teacher_assignments a JOIN teachers t ON t.id = a.teacher_id
       WHERE a.id = $1 AND a.teacher_id = $2 AND a.active = true AND t.active = true`,
      [assignmentId, user.id],
    );
    if (!assignment.rowCount) return NextResponse.json({ error: "Essa turma ou disciplina não está vinculada ao seu cadastro." }, { status: 403 });
    const selected = assignment.rows[0];
    if (!stages.has(selected.stage_id)) return NextResponse.json({ error: "Etapa inválida." }, { status: 400 });
    const originalName = file.name.replace(/[\\/:*?"<>|\r\n]/g, "_").slice(0, 180) || "plano.pdf";
    const prior = await db.query("SELECT state, drive_file_url FROM plan_submissions WHERE id = $1 AND teacher_id = $2", [requestId, user.id]);
    if (prior.rowCount && prior.rows[0].state === "received") return NextResponse.json({ ok: true, fileUrl: prior.rows[0].drive_file_url });
    if (!prior.rowCount) {
      await db.query(
        `INSERT INTO plan_submissions (id, teacher_id, stage_id, stage_label, class_label, subject_label, original_name, state)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')`,
        [requestId, user.id, selected.stage_id, selected.stage_label, selected.class_label, selected.subject_label, originalName],
      );
    } else {
      await db.query("UPDATE plan_submissions SET state = 'pending', error_text = NULL WHERE id = $1 AND teacher_id = $2", [requestId, user.id]);
    }

    const googleResponse = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestId,
        secret,
        etapaId: selected.stage_id,
        etapa: selected.stage_label,
        professor: selected.full_name,
        turma: selected.class_label,
        disciplina: selected.subject_label,
        drivePath: selected.drive_path,
        nomeArquivo: originalName,
        mimeType: "application/pdf",
        pdfBase64: bytes.toString("base64"),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
    const result = await googleResponse.json() as { ok?: boolean; message?: string; fileUrl?: string };
    if (!googleResponse.ok || !result.ok || !result.fileUrl) throw new Error(result.message || "A integração não confirmou a gravação.");
    await db.query("UPDATE plan_submissions SET state = 'received', drive_file_url = $2, delivered_at = now(), error_text = NULL WHERE id = $1 AND teacher_id = $3", [requestId, result.fileUrl, user.id]);
    return NextResponse.json({ ok: true, fileUrl: result.fileUrl });
  } catch (error) {
    console.error("Falha ao enviar plano para o Google", error);
    await db.query("UPDATE plan_submissions SET state = 'failed', error_text = 'Falha na integração Google' WHERE id = $1 AND teacher_id = $2", [requestId, user.id]).catch(() => undefined);
    return NextResponse.json({ error: "Não foi possível confirmar o envio. Você pode tentar novamente." }, { status: 502 });
  }
}
