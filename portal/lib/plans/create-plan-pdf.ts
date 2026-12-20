import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export type PlanPdfInput = {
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

function supportedText(value: string) {
  return value.normalize("NFC").replace(/[^\x09\x0A\x0D\x20-\xFF]/g, "?");
}

export async function createPlanPdf(plan: PlanPdfInput) {
  const pdf = await PDFDocument.create();
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const width = 595.28;
  const height = 841.89;
  const margin = 48;
  const contentWidth = width - margin * 2;
  let page = pdf.addPage([width, height]);
  let y = height - margin;

  const newPage = () => { page = pdf.addPage([width, height]); y = height - margin; };
  const ensureSpace = (amount: number) => { if (y - amount < margin) newPage(); };
  const paragraph = (text: string, fontSize = 10.5, font = regular, gap = 5) => {
    const lines = supportedText(text).split(/\r?\n/);
    for (const sourceLine of lines) {
      if (!sourceLine.trim()) { y -= fontSize * 0.7; continue; }
      const words = sourceLine.trim().split(/\s+/);
      let line = "";
      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(candidate, fontSize) <= contentWidth) { line = candidate; continue; }
        if (line) { ensureSpace(fontSize + gap); page.drawText(line, { x: margin, y, size: fontSize, font, color: rgb(0.12, 0.18, 0.22) }); y -= fontSize + gap; }
        line = word;
      }
      if (line) { ensureSpace(fontSize + gap); page.drawText(line, { x: margin, y, size: fontSize, font, color: rgb(0.12, 0.18, 0.22) }); y -= fontSize + gap; }
    }
  };
  const section = (label: string, content: string) => {
    ensureSpace(32);
    y -= 8;
    paragraph(label, 11, bold, 4);
    paragraph(content || "—", 10.5, regular, 4);
  };

  paragraph("DIRETORIA DE ENSINO — CENTRO SUL", 10, bold, 3);
  paragraph("ESCOLA ESTADUAL CAETANO DE CAMPOS", 11, bold, 3);
  paragraph("Rua Pires da Mota, 99 — Aclimação — São Paulo/SP", 9, regular, 3);
  y -= 13;
  page.drawText("PLANO DE AULA", { x: margin, y, size: 16, font: bold, color: rgb(0.06, 0.32, 0.36) });
  y -= 30;
  paragraph(`Professor: ${plan.professor}`, 10.5);
  paragraph(`Etapa: ${plan.etapa}`, 10.5);
  paragraph(`Série / turma: ${plan.turma}`, 10.5);
  paragraph(`Disciplina: ${plan.disciplina}`, 10.5);
  paragraph(`Tema: ${plan.tema}`, 10.5);
  paragraph(`Número de aulas: ${plan.aulas || "—"}`, 10.5);
  section("Objetivos da aula", plan.objetivos);
  section("Conteúdo programático", plan.conteudo);
  section("Metodologia", plan.metodologia);
  section("Avaliação", plan.avaliacao);
  section("Recursos didáticos", plan.recursos);
  section("Bibliografia", plan.bibliografia);
  return pdf.save();
}
