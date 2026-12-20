/** Ponte de recebimento do COORDENAPP. Requer PORTAL_SHARED_SECRET nas propriedades do script. */
const PLANILHAS = {
  EFAF: "1-E_GBc64-RwUGYjH_Goh0OPJDLfpiUXSRqQ4fMJ6_EU",
  MEDIO: "1sN4lzD37EMusSJ8x8-T9ew2AKWtD9L51psBgFOOO4bQ",
  TECNICO: "134Rq5Zpq5bKPT0DmHO-_EVxH7a7QWqTbTHPuXXTAZ_Q",
};
const ABA_ENVIO = "Envios do Portal";
const PASTA_RAIZ = "planosdeaula";
const TAMANHO_MAXIMO = 10 * 1024 * 1024;

/** Endpoint exclusivo do COORDENAPP. */
function doGet(e) {
  const acao = String((e && e.parameter && e.parameter.acao) || "");
  if (acao === "status") return resposta(200, "API COORDENAPP ativa", { projeto: "COORDENAPP" });
  if (acao === "envios") return listarEnvios();
  return resposta(400, "Ação inválida.");
}

function listarEnvios() {
  try {
    const envios = [];
    Object.keys(PLANILHAS).forEach(function (etapaId) {
      const planilha = SpreadsheetApp.openById(PLANILHAS[etapaId]);
      const aba = planilha.getSheetByName(ABA_ENVIO);
      if (!aba || aba.getLastRow() < 2) return;
      const valores = aba.getDataRange().getValues();
      for (let i = 1; i < valores.length; i += 1) {
        envios.push({
          dataHora: valores[i][0],
          requestId: valores[i][1],
          professor: valores[i][2],
          etapa: valores[i][3],
          turma: valores[i][4],
          disciplina: valores[i][5],
          arquivo: valores[i][6],
          fileUrl: valores[i][7],
          status: valores[i][8],
          etapaId: etapaId,
        });
      }
    });
    envios.sort(function (a, b) { return new Date(b.dataHora).getTime() - new Date(a.dataHora).getTime(); });
    return resposta(200, "Envios carregados", { envios: envios });
  } catch (err) {
    console.error(err);
    return resposta(500, "Não foi possível consultar os envios.");
  }
}

function doPost(e) {
  try {
    const secret = PropertiesService.getScriptProperties().getProperty("PORTAL_SHARED_SECRET");
    if (!secret || !e || !e.postData) return resposta(503, "Integração não configurada.");
    const dado = JSON.parse(e.postData.contents || "{}");
    if (!dado.secret || dado.secret !== secret) return resposta(401, "Não autorizado.");
    const etapa = String(dado.etapaId || "");
    if (!PLANILHAS[etapa]) return resposta(400, "Etapa inválida.");
    const requestId = texto(dado.requestId, 80);
    if (!requestId) return resposta(400, "Identificador do envio ausente.");
    const professor = texto(dado.professor, 160);
    const turma = texto(dado.turma, 100);
    const disciplina = texto(dado.disciplina, 120);
    const nome = nomeSeguro(texto(dado.nomeArquivo, 180) || "plano.pdf");
    const mimeType = String(dado.mimeType || "").toLowerCase();
    const base64 = String(dado.pdfBase64 || "");
    if (!professor || !turma || !disciplina || !base64) return resposta(400, "Dados obrigatórios ausentes.");
    if (mimeType !== "application/pdf") return resposta(400, "O arquivo precisa ser PDF.");
    const bytes = Utilities.base64Decode(base64);
    if (bytes.length > TAMANHO_MAXIMO) return resposta(413, "PDF acima do limite de 10 MB.");
    const planilha = SpreadsheetApp.openById(PLANILHAS[etapa]);
    let aba = planilha.getSheetByName(ABA_ENVIO);
    if (!aba) {
      aba = planilha.insertSheet(ABA_ENVIO);
      aba.appendRow(["Data/hora", "ID do envio", "Professor", "Etapa", "Turma", "Disciplina", "Arquivo", "Link", "Status"]);
    }
    const encontrados = aba.getLastRow() > 1
      ? aba.getRange(2, 2, aba.getLastRow() - 1, 1).createTextFinder(requestId).matchEntireCell(true).findNext()
      : null;
    let linha;
    if (encontrados) {
      linha = encontrados.getRow();
      const linkExistente = String(aba.getRange(linha, 8).getValue() || "");
      if (linkExistente) return resposta(200, "Recebido", { id: requestId, fileUrl: linkExistente });
    } else {
      aba.appendRow([new Date(), requestId, professor, texto(dado.etapa, 100), turma, disciplina, nome, "", "Pendente"]);
      linha = aba.getLastRow();
    }
    const pasta = pastaDestino(etapa, texto(dado.etapa, 100), turma, disciplina, texto(dado.drivePath, 500));
    const nomeUnico = requestId + "_" + nome;
    const existente = pasta.getFilesByName(nomeUnico);
    const arquivo = existente.hasNext() ? existente.next() : pasta.createFile(Utilities.newBlob(bytes, "application/pdf", nomeUnico));
    aba.getRange(linha, 8, 1, 2).setValues([[arquivo.getUrl(), "Recebido"]]);
    return resposta(200, "Recebido", { id: requestId, fileUrl: arquivo.getUrl() });
  } catch (err) {
    console.error(err);
    return resposta(500, "Falha ao registrar o plano.");
  }
}

function pastaDestino(etapaId, etapa, turma, disciplina, drivePath) {
  const raiz = DriveApp.getFoldersByName(PASTA_RAIZ);
  if (!raiz.hasNext()) throw new Error("Pasta raiz planosdeaula não encontrada.");
  let atual = raiz.next();
  let partes;
  if (drivePath) {
    partes = drivePath.split("/").filter(Boolean);
    if (partes.some(function (parte) { return parte === "." || parte === ".."; })) throw new Error("Caminho de destino inválido.");
  } else if (etapaId === "EFAF") {
    partes = ["Ensino Fundamental", "Anos Finais", turma, disciplina];
  } else if (etapaId === "MEDIO") {
    partes = ["Ensino Médio", turma, disciplina];
  } else if (etapaId === "TECNICO") {
    partes = ["Ensino Médio Técnico", turma, disciplina];
  } else {
    partes = [etapa || etapaId, turma, disciplina];
  }
  partes.forEach(function (parte) {
    const nome = nomePasta(parte);
    const filhos = atual.getFoldersByName(nome);
    atual = filhos.hasNext() ? filhos.next() : atual.createFolder(nome);
  });
  return atual;
}

function texto(valor, limite) { return String(valor || "").trim().slice(0, limite); }
function nomeSeguro(valor) { return valor.replace(/[\\/:*?"<>|\r\n]/g, "_").slice(0, 180) || "plano.pdf"; }
function nomePasta(valor) { return texto(valor, 100).replace(/[\\/:*?"<>|\r\n]/g, "_") || "Não classificado"; }
function resposta(status, mensagem, dados) {
  return ContentService.createTextOutput(JSON.stringify(Object.assign({ ok: status === 200, status: status, message: mensagem }, dados || {})))
    .setMimeType(ContentService.MimeType.JSON);
}
