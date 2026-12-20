"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import "./plano.css";
import { createPlanPdf } from "../../../../lib/plans/create-plan-pdf";

type Atribuicao = { id: string; stageLabel: string; classLabel: string; subjectLabel: string };

type Plano = {
  professor: string;
  etapa: string;
  turma: string;
  disciplina: string;
  tema: string;
  aulas: string;
  objetivos: string;
  conteudo: string;
  metodologia: string;
  avaliacao: string;
  recursos: string;
  bibliografia: string;
};

const inicial: Plano = {
  professor: "",
  etapa: "",
  turma: "",
  disciplina: "",
  tema: "",
  aulas: "",
  objetivos: "",
  conteudo: "",
  metodologia: "",
  avaliacao: "",
  recursos: "",
  bibliografia: "",
};

const camposLongos: Array<{ chave: keyof Plano; rotulo: string; dica: string }> = [
  { chave: "objetivos", rotulo: "Objetivos da aula", dica: "O que os estudantes deverão aprender ou desenvolver?" },
  { chave: "conteudo", rotulo: "Conteúdo programático", dica: "Registre os conteúdos previstos para as aulas." },
  { chave: "metodologia", rotulo: "Metodologia", dica: "Descreva as estratégias e etapas de trabalho." },
  { chave: "avaliacao", rotulo: "Avaliação", dica: "Como a aprendizagem será acompanhada?" },
  { chave: "recursos", rotulo: "Recursos didáticos", dica: "Materiais, espaços e recursos necessários." },
  { chave: "bibliografia", rotulo: "Bibliografia", dica: "Fontes e referências utilizadas." },
];

export default function NewPlanPage() {
  const [plano, setPlano] = useState<Plano>(inicial);
  const [aviso, setAviso] = useState("");
  const [atribuicoes, setAtribuicoes] = useState<Atribuicao[]>([]);
  const [atribuicaoId, setAtribuicaoId] = useState("");
  const [busy, setBusy] = useState(false);
  const [requestId, setRequestId] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [loadedAssignmentId, setLoadedAssignmentId] = useState("");
  const [draftStatus, setDraftStatus] = useState("");

  useEffect(() => {
    fetch("/api/teacher/assignments", { cache: "no-store" }).then(async (response) => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível carregar suas atribuições.");
      setAtribuicoes(result.assignments);
      setPlano((current) => ({ ...current, professor: result.name || "" }));
      if (result.assignments[0]) {
        setAtribuicaoId(result.assignments[0].id);
        setPlano((current) => ({ ...current, etapa: result.assignments[0].stageLabel, turma: result.assignments[0].classLabel, disciplina: result.assignments[0].subjectLabel }));
      }
    }).catch((cause: unknown) => setAviso(cause instanceof Error ? cause.message : "Não foi possível carregar suas atribuições."));
  }, []);

  useEffect(() => {
    if (!atribuicaoId) return;
    let active = true;
    setDraftStatus("Carregando rascunho salvo…");
    fetch(`/api/teacher/drafts?assignmentId=${encodeURIComponent(atribuicaoId)}`, { cache: "no-store" })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Não foi possível carregar o rascunho.");
        if (active) {
          setPlano((current) => ({ ...current, ...result.draft }));
          setLoadedAssignmentId(atribuicaoId);
          setDraftStatus("Rascunho salvo no portal");
        }
      })
      .catch((cause: unknown) => {
        if (active) { setLoadedAssignmentId(atribuicaoId); setDraftStatus(cause instanceof Error ? cause.message : "Rascunho indisponível."); }
      });
    return () => { active = false; };
  }, [atribuicaoId]);

  useEffect(() => {
    if (!atribuicaoId || loadedAssignmentId !== atribuicaoId) return;
    const timer = window.setTimeout(async () => {
      setDraftStatus("Salvando rascunho…");
      try {
        const response = await fetch("/api/teacher/drafts", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ assignmentId: atribuicaoId, content: plano }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Não foi possível salvar o rascunho.");
        setDraftStatus("Rascunho salvo no portal");
      } catch (cause) { setDraftStatus(cause instanceof Error ? cause.message : "Rascunho indisponível."); }
    }, 900);
    return () => window.clearTimeout(timer);
  }, [atribuicaoId, loadedAssignmentId, plano]);

  function atualizar(chave: keyof Plano, valor: string) {
    setPlano((atual) => ({ ...atual, [chave]: valor }));
    setAviso("");
    setRequestId("");
    setFileUrl("");
  }

  function gerarPdf() {
    const obrigatorios: Array<keyof Plano> = ["professor", "etapa", "turma", "disciplina", "tema", "objetivos"];
    if (obrigatorios.some((campo) => !plano[campo].trim())) {
      setAviso("Preencha professor, etapa, turma, disciplina, tema e objetivos antes de gerar o PDF.");
      return;
    }
    window.print();
  }

  async function enviarPlano() {
    const obrigatorios: Array<keyof Plano> = ["professor", "etapa", "turma", "disciplina", "tema", "objetivos"];
    if (!atribuicaoId || obrigatorios.some((campo) => !plano[campo].trim())) {
      setAviso("Escolha uma atribuição e preencha tema e objetivos antes do envio.");
      return;
    }
    setBusy(true);
    setAviso("");
    const id = requestId || crypto.randomUUID();
    setRequestId(id);
    try {
      const bytes = await createPlanPdf(plano);
      const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      const file = new File([buffer], `Plano-${plano.turma}-${plano.disciplina}.pdf`.replace(/[\\/:*?"<>|]/g, "_"), { type: "application/pdf" });
      const body = new FormData();
      body.set("requestId", id); body.set("assignmentId", atribuicaoId); body.set("file", file);
      const response = await fetch("/api/teacher/plans", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível confirmar o envio.");
      const downloadUrl = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = downloadUrl; link.download = file.name; link.click();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 30_000);
      setFileUrl(result.fileUrl || ""); setAviso("Plano enviado. Uma cópia também foi baixada neste dispositivo."); setRequestId("");
    } catch (cause) {
      setAviso(cause instanceof Error ? cause.message : "Não foi possível confirmar o envio. Tente novamente.");
    } finally { setBusy(false); }
  }

  return (
    <main className="main plan-page">
      <div className="plan-heading no-print">
        <div>
          <p className="eyebrow">Área do professor</p>
          <h1>Novo plano de aula</h1>
          <p className="intro">Preencha o modelo e gere uma cópia em PDF. Você também poderá enviar um PDF pronto pela área de planos.</p>
        </div>
        <Link className="back-link" href="/professor/planos">Voltar aos planos</Link>
      </div>

      <section className="plan-sheet">
        <header className="school-header">
          <p className="school-department">DIRETORIA DE ENSINO — CENTRO SUL</p>
          <p>ESCOLA ESTADUAL CAETANO DE CAMPOS</p>
          <p>Rua Pires da Mota, 99 — Aclimação — São Paulo/SP</p>
          <h2>PLANO DE AULA</h2>
        </header>

        <div className="plan-fields no-print">
          <div className="form-grid">
            <label>Nome do professor
              <input autoComplete="name" value={plano.professor} readOnly placeholder="Carregando cadastro" />
            </label>
            <label className="form-span">Etapa, série/turma e disciplina
              <select disabled={!atribuicoes.length} value={atribuicaoId} onChange={(e) => {
                const selected = atribuicoes.find((item) => item.id === e.target.value);
                setAtribuicaoId(e.target.value);
                setRequestId("");
                setFileUrl("");
                if (selected) setPlano((current) => ({ ...current, etapa: selected.stageLabel, turma: selected.classLabel, disciplina: selected.subjectLabel }));
              }}>
                {atribuicoes.map((item) => <option key={item.id} value={item.id}>{item.stageLabel} · {item.classLabel} · {item.subjectLabel}</option>)}
                {!atribuicoes.length && <option value="">Nenhuma atribuição cadastrada</option>}
              </select>
            </label>
            <label className="form-span">Tema da aula
              <input value={plano.tema} onChange={(e) => atualizar("tema", e.target.value)} placeholder="Tema ou unidade de trabalho" />
            </label>
            <label>Número de aulas
              <input inputMode="numeric" value={plano.aulas} onChange={(e) => atualizar("aulas", e.target.value)} placeholder="Quantidade" />
            </label>
          </div>

          {camposLongos.map(({ chave, rotulo, dica }) => (
            <label className="long-field" key={chave}>{rotulo}
              <textarea rows={4} value={plano[chave]} onChange={(e) => atualizar(chave, e.target.value)} placeholder={dica} />
            </label>
          ))}
        </div>

        <div className="plan-print-content print-only">
          <div className="print-meta">
            <p><strong>Professor:</strong> {plano.professor}</p>
            <p><strong>Etapa:</strong> {plano.etapa}</p>
            <p><strong>Série / turma:</strong> {plano.turma}</p>
            <p><strong>Disciplina:</strong> {plano.disciplina}</p>
            <p><strong>Tema:</strong> {plano.tema}</p>
            <p><strong>Número de aulas:</strong> {plano.aulas || "—"}</p>
          </div>
          {camposLongos.map(({ chave, rotulo }) => (
            <section className="print-section" key={chave}>
              <h3>{rotulo}</h3>
              <p>{plano[chave] || "—"}</p>
            </section>
          ))}
        </div>
      </section>

      <div className="plan-actions no-print">
        {aviso && <p className="form-alert" role="alert">{aviso}</p>}
        <div className="button-row">
          <button className="button-secondary" type="button" onClick={() => { const selected = atribuicoes.find((item) => item.id === atribuicaoId); setPlano({ ...inicial, professor: plano.professor, etapa: selected?.stageLabel || "", turma: selected?.classLabel || "", disciplina: selected?.subjectLabel || "" }); setRequestId(""); setFileUrl(""); setAviso(""); }}>Limpar formulário</button>
          <button className="button-secondary" type="button" onClick={gerarPdf}>Imprimir / salvar PDF</button>
          <button className="button-primary" disabled={busy || !atribuicoes.length} type="button" onClick={() => void enviarPlano()}>{busy ? "Enviando…" : "Gerar e enviar PDF"}</button>
        </div>
        {aviso && <p className="form-alert" role="status">{aviso}</p>}
        {fileUrl && <p className="integration-note"><a className="top-link" href={fileUrl} target="_blank" rel="noreferrer">Abrir cópia no Drive</a></p>}
        {draftStatus && <p className="integration-note" aria-live="polite">{draftStatus}</p>}
        <p className="integration-note">O envio será confirmado somente após o registro no Drive e na planilha da etapa.</p>
      </div>
    </main>
  );
}
