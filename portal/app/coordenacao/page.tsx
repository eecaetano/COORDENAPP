import { redirect } from "next/navigation";
import { currentUser } from "../../lib/auth/session";
import { db } from "../../server/db";

export default async function CoordinationPage() {
  const user = await currentUser();
  if (!user) redirect("/acesso");
  if (user.role === "teacher") redirect("/professor/planos");
  const result = await db.query(
    `SELECT s.id, t.full_name AS teacher, s.stage_label AS stage, s.class_label AS class_label, s.subject_label AS subject,
       s.original_name AS file, s.drive_file_url AS url, s.state, s.created_at AS submitted_at
     FROM plan_submissions s JOIN teachers t ON t.id = s.teacher_id
     ORDER BY s.created_at DESC LIMIT 500`,
  );
  return (
    <main className="main">
      <p className="eyebrow">Área restrita</p>
      <h1>Envios para a coordenação</h1>
      <p className="intro">Consulte os planos registrados pelo portal.</p>
      <section className="teacher-list" aria-label="Planos enviados">
        {result.rows.length ? result.rows.map((submission) => <article className="teacher-row" key={submission.id}>
          <div><strong>{submission.teacher} · {submission.subject}</strong><span>{submission.stage} · {submission.class_label} · {new Date(submission.submitted_at).toLocaleString("pt-BR")}</span><span>{submission.file} · {submission.state}</span></div>
          {submission.url && <a className="button-secondary" href={submission.url} target="_blank" rel="noreferrer">Abrir PDF no Drive</a>}
        </article>) : <div className="notice">Ainda não há planos registrados pelo portal.</div>}
      </section>
    </main>
  );
}
