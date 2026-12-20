"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Assignment = { id: string; stageId: string; stageLabel: string; classLabel: string; subjectLabel: string };

export default function UploadPlanPage() {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [assignmentId, setAssignmentId] = useState("");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState(false);
  const [busy, setBusy] = useState(false);
  const [requestId, setRequestId] = useState("");
  const [fileUrl, setFileUrl] = useState("");

  useEffect(() => {
    fetch("/api/teacher/assignments", { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Não foi possível carregar suas turmas.");
        setAssignments(result.assignments);
        if (result.assignments[0]) setAssignmentId(result.assignments[0].id);
      })
      .catch((cause: unknown) => { setErro(true); setAviso(cause instanceof Error ? cause.message : "Falha ao carregar as atribuições."); });
  }, []);

  function selecionar(file?: File) {
    setErro(false); setFileUrl(""); setRequestId("");
    if (!file) { setArquivo(null); return; }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setArquivo(null); setErro(true); setAviso("Selecione um arquivo PDF."); return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setArquivo(null); setErro(true); setAviso("O arquivo deve ter até 10 MB."); return;
    }
    setArquivo(file); setAviso("");
  }

  async function enviar() {
    if (!arquivo || !assignmentId) { setErro(true); setAviso("Escolha a turma e disciplina e selecione o PDF."); return; }
    setBusy(true); setErro(false); setAviso("");
    const id = requestId || crypto.randomUUID();
    setRequestId(id);
    try {
      const body = new FormData();
      body.set("requestId", id); body.set("assignmentId", assignmentId); body.set("file", arquivo);
      const response = await fetch("/api/teacher/plans", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível enviar o plano.");
      setFileUrl(result.fileUrl || ""); setAviso("Plano enviado e registrado com sucesso."); setRequestId("");
    } catch (cause) {
      setErro(true); setAviso(cause instanceof Error ? cause.message : "Não foi possível confirmar o envio. Tente novamente.");
    } finally { setBusy(false); }
  }

  return (
    <main className="main">
      <p className="eyebrow">Área do professor</p>
      <h1>Enviar plano em PDF</h1>
      <p className="intro">Escolha uma turma e disciplina vinculadas ao seu cadastro e selecione o plano pronto.</p>
      <section className="upload-card">
        <div className="upload-grid">
          <label className="upload-span">Turma e disciplina
            <select value={assignmentId} onChange={(e) => { setAssignmentId(e.target.value); setRequestId(""); setFileUrl(""); }} disabled={!assignments.length}>
              {assignments.length ? assignments.map((item) => <option key={item.id} value={item.id}>{item.stageLabel} · {item.classLabel} · {item.subjectLabel}</option>) : <option value="">Nenhuma atribuição disponível</option>}
            </select>
          </label>
          <label className="file-picker upload-span">Arquivo do plano (PDF)
            <input type="file" accept="application/pdf,.pdf" onChange={(e) => selecionar(e.target.files?.[0])} />
            <span>{arquivo ? `${arquivo.name} · ${(arquivo.size / 1024 / 1024).toFixed(1)} MB` : "Escolher PDF (máximo 10 MB)"}</span>
          </label>
        </div>
        <div className="upload-actions">
          <Link className="button-secondary" href="/professor/planos">Voltar</Link>
          <button className="button-primary" disabled={busy || !arquivo || !assignments.length} onClick={() => void enviar()} type="button">{busy ? "Enviando…" : "Enviar plano"}</button>
        </div>
        {aviso && <p className={erro ? "form-alert" : "success-message"} role={erro ? "alert" : "status"}>{aviso}</p>}
        {fileUrl && <p><a className="top-link" href={fileUrl} target="_blank" rel="noreferrer">Abrir arquivo recebido no Drive</a></p>}
      </section>
      <p className="notice">O envio só será concluído quando o servidor confirmar a gravação do PDF no Drive e o registro na planilha.</p>
    </main>
  );
}
