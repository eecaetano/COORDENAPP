"use client";

import { FormEvent, useEffect, useState } from "react";

type Teacher = { id: string; name: string; role: "teacher" | "coordination" | "admin"; active: boolean };
type Assignment = { id: string; teacherId: string; teacherName: string; stageId: string; stageLabel: string; classLabel: string; subjectLabel: string; drivePath: string };

export default function TeachersManager() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [assignmentTeacher, setAssignmentTeacher] = useState("");
  const [stageId, setStageId] = useState("EFAF");
  const [stageLabel, setStageLabel] = useState("Ensino Fundamental — Anos Finais");
  const [classLabel, setClassLabel] = useState("");
  const [subjectLabel, setSubjectLabel] = useState("");
  const [drivePath, setDrivePath] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Teacher["role"]>("teacher");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function carregar() {
    const [response, assignmentResponse] = await Promise.all([fetch("/api/admin/teachers", { cache: "no-store" }), fetch("/api/admin/assignments", { cache: "no-store" })]);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Não foi possível carregar os cadastros.");
    setTeachers(result.teachers);
    const assignmentResult = await assignmentResponse.json();
    if (!assignmentResponse.ok) throw new Error(assignmentResult.error || "Não foi possível carregar as atribuições.");
    setAssignments(assignmentResult.assignments);
    if (!assignmentTeacher && assignmentResult.teachers.length) setAssignmentTeacher(assignmentResult.teachers[0].id);
  }

  async function atribuir(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/assignments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ teacherId: assignmentTeacher, stageId, stageLabel, classLabel, subjectLabel, drivePath }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível salvar a atribuição.");
      setMessage("Turma e disciplina vinculadas ao professor."); setClassLabel(""); setSubjectLabel(""); setDrivePath(""); await carregar();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Falha ao salvar atribuição."); }
  }

  async function removerAtribuicao(assignment: Assignment) {
    try {
      const response = await fetch("/api/admin/assignments", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: assignment.id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível remover a atribuição.");
      setMessage("Atribuição removida."); await carregar();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Falha ao remover atribuição."); }
  }

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/admin/teachers", { cache: "no-store" }), fetch("/api/admin/assignments", { cache: "no-store" })])
      .then(async ([teacherResponse, assignmentResponse]) => {
        const teacherResult = await teacherResponse.json();
        const assignmentResult = await assignmentResponse.json();
        if (!teacherResponse.ok) throw new Error(teacherResult.error || "Não foi possível carregar os cadastros.");
        if (!assignmentResponse.ok) throw new Error(assignmentResult.error || "Não foi possível carregar as atribuições.");
        if (active) {
          setTeachers(teacherResult.teachers);
          setAssignments(assignmentResult.assignments);
          if (assignmentResult.teachers.length) setAssignmentTeacher(assignmentResult.teachers[0].id);
        }
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Falha ao carregar."); });
    return () => { active = false; };
  }, []);

  async function cadastrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/admin/teachers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, role }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível cadastrar.");
      setMessage(`Cadastro de ${result.teacher.name} criado. Senha para entregar: ${result.initialPassword}`);
      setName(""); setRole("teacher");
      await carregar();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Falha ao cadastrar."); }
    finally { setBusy(false); }
  }

  async function atualizar(teacher: Teacher, action: "disable" | "enable") {
    setError(""); setMessage("");
    try {
      const body = { id: teacher.id, active: action === "enable" };
      const response = await fetch("/api/admin/teachers", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível atualizar.");
      setMessage(`${teacher.name}: cadastro ${action === "enable" ? "ativado" : "desativado"}.`);
      await carregar();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Falha ao atualizar."); }
  }

  return (
    <main className="main">
      <p className="eyebrow">Administração</p>
      <h1>Cadastro de professores</h1>
      <p className="intro">Somente contas cadastradas conseguem entrar. Desativar um cadastro encerra também as sessões abertas.</p>
      <form className="admin-form" onSubmit={cadastrar}>
        <h2>Novo cadastro</h2>
        <div className="admin-form-grid">
          <label>Nome completo<input value={name} onChange={(e) => setName(e.target.value)} required maxLength={160} /></label>
          <label>Perfil<select value={role} onChange={(e) => setRole(e.target.value as Teacher["role"])}><option value="teacher">Professor</option><option value="coordination">Coordenação</option><option value="admin">Administrador</option></select></label>
        </div>
        <button className="button-primary" disabled={busy} type="submit">{busy ? "Salvando…" : "Cadastrar"}</button>
        <p className="auth-help">A senha exibida após o cadastro deve ser entregue apenas à pessoa correspondente. Ela não será mostrada novamente.</p>
      </form>
      <form className="admin-form assignment-form" onSubmit={atribuir}>
        <h2>Atribuir turma e disciplina</h2>
        <div className="admin-form-grid">
          <label>Professor<select value={assignmentTeacher} onChange={(e) => setAssignmentTeacher(e.target.value)} required>{teachers.filter((teacher) => teacher.role === "teacher" && teacher.active).map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></label>
          <label>Etapa<select value={stageId} onChange={(e) => { const value = e.target.value; setStageId(value); setStageLabel(value === "EFAF" ? "Ensino Fundamental — Anos Finais" : value === "MEDIO" ? "Ensino Médio" : "Ensino Médio Técnico"); }}><option value="EFAF">Ensino Fundamental</option><option value="MEDIO">Ensino Médio</option><option value="TECNICO">Ensino Técnico</option></select></label>
          <label>Nome exibido da etapa<input value={stageLabel} onChange={(e) => setStageLabel(e.target.value)} required maxLength={100} /></label>
          <label>Série / turma<input value={classLabel} onChange={(e) => setClassLabel(e.target.value)} required maxLength={100} /></label>
          <label>Disciplina<input value={subjectLabel} onChange={(e) => setSubjectLabel(e.target.value)} required maxLength={120} /></label>
          <label className="admin-form-span">Pasta exata no Drive (opcional)<input value={drivePath} onChange={(e) => setDrivePath(e.target.value)} placeholder="Ex.: Ensino Médio Técnico/Técnico em Administração/1º Ano/Matemática" maxLength={500} /><span className="auth-help">Se deixar vazio, o portal usa etapa / turma / disciplina dentro de planosdeaula.</span></label>
        </div>
        <button className="button-primary" disabled={!teachers.some((teacher) => teacher.id === assignmentTeacher && teacher.active && teacher.role === "teacher")} type="submit">Salvar atribuição</button>
      </form>
      {message && <p className="success-message" role="status">{message}</p>}
      {error && <p className="form-alert" role="alert">{error}</p>}
      <section className="teacher-list" aria-label="Cadastros existentes">
        <h2>Contas cadastradas</h2>
        {teachers.length ? teachers.map((teacher) => <article className="teacher-row" key={teacher.id}>
          <div><strong>{teacher.name}</strong><span>{teacher.role === "teacher" ? "Professor" : teacher.role === "coordination" ? "Coordenação" : "Administrador"} · {teacher.active ? "Ativo" : "Desativado"}</span></div>
          <div className="teacher-actions">
            <button className="button-secondary" type="button" onClick={() => void atualizar(teacher, teacher.active ? "disable" : "enable")}>{teacher.active ? "Desativar" : "Ativar"}</button>
          </div>
        </article>) : <p className="auth-help">Nenhuma conta cadastrada ou os dados ainda não carregaram.</p>}
      </section>
      <section className="teacher-list" aria-label="Turmas e disciplinas">
        <h2>Atribuições liberadas</h2>
        {assignments.length ? assignments.map((assignment) => <article className="teacher-row" key={assignment.id}>
          <div><strong>{assignment.teacherName}</strong><span>{assignment.stageLabel} · {assignment.classLabel} · {assignment.subjectLabel}</span><span>Drive: {assignment.drivePath || "etapa / turma / disciplina"}</span></div>
          <button className="button-secondary" type="button" onClick={() => void removerAtribuicao(assignment)}>Remover</button>
        </article>) : <p className="auth-help">Ainda não há atribuições cadastradas.</p>}
      </section>
    </main>
  );
}
