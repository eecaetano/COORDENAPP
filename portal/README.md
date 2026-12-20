# Portal COORDENAPP

Portal web da escola construído com Next.js App Router e TypeScript. O projeto já tem páginas navegáveis para acesso, planos, coordenação e administração, além de criação de plano imprimível e seleção de PDF.

## Áreas previstas

- `app/acesso`: entrada do usuário.
- `app/professor/planos`: opções para criar ou preparar um PDF para envio.
- `app/coordenacao`: acompanhamento dos documentos enviados.
- `app/admin/professores`: cadastro, edição e desativação de contas.
- `lib/auth`: autenticação e controle de acesso no servidor.
- `lib/plans`: dados e validação dos planos.
- `lib/routing`: nomes configuráveis e destinos por etapa/turma/disciplina.
- `lib/google`: conexão do servidor com Drive e Planilhas.
- `server`: operações que nunca devem rodar no navegador.
- `server/migrations`: estrutura PostgreSQL para contas, atribuições, controle de login e envios.
- `integracao-google`: ponte Apps Script e instruções de conexão.

## Dependências

As dependências estão instaladas. Com Node.js e pnpm disponíveis, use `pnpm dev` para desenvolvimento, `pnpm lint` para estilo e `pnpm build` para a compilação de produção. O build fica em `.next-coordenapp` para evitar bloqueios de sincronização da pasta temporária padrão.

O login, as sessões e as permissões estão ligados ao PostgreSQL; o plano criado e o PDF pronto passam pelo endpoint autenticado de envio. O Google só será chamado quando `GOOGLE_SCRIPT_URL` e `GOOGLE_SCRIPT_SECRET` estiverem configurados no servidor e o Apps Script estiver implantado. Consulte `docs/CONFIGURACAO-INICIAL.md` para os passos de preparação do ambiente.

Não inserir CPFs, senhas, tokens ou credenciais Google no repositório. Configure `TEACHER_ACCESS_PASSWORD`, `ADMIN_ACCESS_PASSWORD` e os demais segredos somente no ambiente local ou de hospedagem. O login usa seleção do nome; professores compartilham a senha institucional configurada e a administração usa a senha administrativa configurada.
