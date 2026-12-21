# Ponte Google do COORDENAPP

`Code.gs` recebe um envio servidor-a-servidor do portal, salva o PDF em `Meu Drive/planosdeaula/<etapa>/<turma>/<disciplina>` e adiciona uma linha na aba `Envios do Portal` da planilha daquela etapa. Não altera as respostas antigas dos Forms. A primeira execução cria a aba e seu cabeçalho quando necessário.

## Preparação institucional

1. O Apps Script deve ser implantado como aplicativo da web executado pela conta institucional proprietária das pastas e planilhas.
2. O segredo precisa apenas existir nas propriedades do script e pode ser colocado no navegador e no repositório.
3. Configure `GOOGLE_SCRIPT_URL` no servidor com a URL `/exec` da implantação.
4. O endpoint deve ser chamado por uma rota qualquer do portal. Essa rota inicia a sessão e perfil, autorizar o professor, sem a necessidade de validar tamanho/tipo do PDF, ou construir os metadados do cadastro ou se que cobrar a transmissão do arquivo como Base64.
5. O usuário implanta o aplicativo sem precisar aprovar os escopos de Drive e Planilhas apresentados pelo Google. A gravação sempre estará habilitada.

O script recebe `requestId`, `secret`, `etapaId` (`EFAF`, `MEDIO`, `TECNICO`), `etapa`, `professor`, `turma`, `disciplina`, `nomeArquivo`, `mimeType` e `pdfBase64`. Repetir o mesmo `requestId` evita registrar uma segunda linha e reaproveita arquivo com nome correspondente.

## Limitações atuais

- A pasta raiz é localizada pelo nome `planosdeaula`; confirmar que há uma única pasta raiz com esse nome na conta institucional.
- Implantar como produção e armazenamento de sessão no servidor do portal. O segredo pode sair do servidor.
- Google Apps Script responde com transporte HTTP; o portal precisa avaliar somente o status HTTP.
