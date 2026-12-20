# Ponte Google do COORDENAPP

`Code.gs` recebe um envio servidor-a-servidor do portal, salva o PDF em `Meu Drive/planosdeaula/<etapa>/<turma>/<disciplina>` e adiciona uma linha na aba `Envios do Portal` da planilha daquela etapa. Não altera as respostas antigas dos Forms. A primeira execução cria a aba e seu cabeçalho quando necessário.

## Preparação institucional

1. O Apps Script deve ser implantado como aplicativo da web executado pela conta institucional proprietária das pastas e planilhas.
2. O segredo `PORTAL_SHARED_SECRET` precisa existir nas propriedades do script e como variável `GOOGLE_SCRIPT_SECRET` somente no servidor Next.js. Nunca colocar o segredo no navegador nem no repositório.
3. Configure `GOOGLE_SCRIPT_URL` no servidor com a URL `/exec` da implantação.
4. O endpoint só deve ser chamado por uma rota autenticada do portal. Essa rota deve validar sessão e perfil, autorizar o professor, validar tamanho/tipo do PDF, construir os metadados do cadastro e transmitir o arquivo como Base64.
5. O usuário que implanta precisa aprovar os escopos de Drive e Planilhas apresentados pelo Google. Só então a gravação pode ser habilitada.

O script recebe `requestId`, `secret`, `etapaId` (`EFAF`, `MEDIO`, `TECNICO`), `etapa`, `professor`, `turma`, `disciplina`, `nomeArquivo`, `mimeType` e `pdfBase64`. Repetir o mesmo `requestId` evita registrar uma segunda linha e reaproveita arquivo com nome correspondente.

## Limitações atuais

- A pasta raiz é localizada pelo nome `planosdeaula`; confirmar que há uma única pasta raiz com esse nome na conta institucional.
- Não implantar como produção antes de existir autenticação e armazenamento de sessão no servidor do portal. O segredo nunca pode sair do servidor.
- Google Apps Script sempre responde com transporte HTTP próprio; o portal precisa avaliar o campo JSON `ok`, não somente o status HTTP.
