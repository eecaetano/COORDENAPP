# Configuração inicial do portal

## O que já está implementado

- Login por seleção do nome e senha, com cookie de sessão `HttpOnly`, verificação de origem e bloqueio temporário depois de cinco tentativas falhas.
- Professores usam a senha compartilhada definida em `TEACHER_ACCESS_PASSWORD`; administradores usam `ADMIN_ACCESS_PASSWORD`; coordenação recebe senha individual no cadastro. Nenhum CPF é coletado ou armazenado.
- Perfis professor, coordenação e administrador, com controle no servidor. Desativar conta encerra suas sessões.
- Cadastro de professores e atribuições de etapa/turma/disciplina. O envio só usa atribuições ativas ligadas ao próprio professor.
- Criação de PDF no navegador e envio do plano preenchido ou de PDF pronto pelo mesmo endpoint.
- Gravação pendente no banco, integração Google servidor-a-servidor e registro da coordenação após confirmação.

## O que depende do ambiente da escola

1. Disponibilizar PostgreSQL gerenciado para produção e HTTPS para o portal. A instância precisa aceitar conexões apenas do serviço de aplicação e manter backups.
2. Copiar `.env.example` para `.env.local` e definir `DATABASE_URL`, `SESSION_SECRET`, `TEACHER_ACCESS_PASSWORD` e `ADMIN_ACCESS_PASSWORD` com os códigos aprovados pela escola. Guarde os códigos no gerenciador de segredos da hospedagem; não publique `.env.local` no GitHub.
3. Executar `pnpm db:migrate` para criar ou atualizar as tabelas e `pnpm db:bootstrap-admin` para criar o primeiro administrador. O acesso administrativo usa a senha configurada em `ADMIN_ACCESS_PASSWORD`.
4. Entrar como administrador e cadastrar docentes, coordenação e atribuições. Para pastas técnicas diferentes da árvore padrão, informar o caminho completo relativo a `planosdeaula` em cada atribuição.
5. Conferir se existe uma única pasta raiz chamada `planosdeaula` na conta Google institucional e se a conta tem acesso de edição às três planilhas.
6. Configurar a mesma `GOOGLE_SCRIPT_SECRET` nas propriedades do novo Apps Script e no servidor do portal, além da URL da implantação em `GOOGLE_SCRIPT_URL`.
7. Implantar o Apps Script como aplicativo da web executado pela conta institucional e permitir chamada pelo servidor. Na tela de autorização, revisar e aprovar os acessos de Drive e Planilhas. Testar com um PDF de homologação e conferir o arquivo e a aba `Envios do Portal` antes de liberar o portal.

O repositório não possui credenciais do banco, conta Google ou hospedagem. Até esses itens existirem, o código do login e do envio está pronto, mas não há conta real de administrador nem PDF transmitido.

## Acesso por nome

O nome e o perfil dos cadastros ativos aparecem no seletor público de acesso. A senha de professor é compartilhada por todos os professores e, por isso, selecionar outro nome permite entrar na conta correspondente. A senha administrativa também é compartilhada entre administradores. Restrinja o acesso à página e entregue cada credencial somente ao grupo correspondente. A equipe de coordenação usa senha individual.

## Verificação Azure

O portal Azure foi aberto com uma conta do locatário da Secretaria; a lista de Assinaturas mostrou **0 disponíveis para essa conta**. Não foi iniciada avaliação gratuita nem criado recurso.

As ofertas Azure for Students e Students Starter são destinadas a estudantes verificados, não a um benefício geral para professores/servidores. A conta Azure gratuita geral é voltada a avaliação: o crédito inicial dura 30 dias, e PostgreSQL com horas mensais gratuitas é uma oferta de 12 meses para contas elegíveis; manter o uso depois pode exigir migração para pagamento. Consulte os [planos Azure para estudantes](https://azure.microsoft.com/en-us/free/students) e as [condições da conta gratuita](https://azure.microsoft.com/en-us/pricing/purchase-options/azure-account). A Microsoft também menciona crédito educacional ligado a laboratórios de cursos no [Microsoft Learn for Educators](https://learn.microsoft.com/en-us/training/educator-center/programs/msle/faq); isso não configura, por si só, hospedagem permanente.

Próxima etapa para Azure: a TI da Secretaria deve indicar uma assinatura institucional autorizada para o portal, ou disponibilizar os dados de uma hospedagem/PostgreSQL já contratados. Não ativar avaliação gratuita nem serviço pago sem aprovação de orçamento.
