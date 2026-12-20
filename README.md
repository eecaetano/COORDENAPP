# Arquitetura inicial do portal pedagógico

## Objetivo

Portal web responsivo para professores e coordenação da EE Caetano de Campos. Professores acessam de qualquer local; a coordenação administra contas e acompanha documentos enviados.

## Tecnologia proposta

- **Next.js com TypeScript**: interface e rotas do servidor no mesmo projeto, com validação no servidor e páginas responsivas.
- **PostgreSQL gerenciado**: professores autorizados, atribuições, planos, estado dos envios e trilha de auditoria.
- **Autenticação própria**: a pessoa escolhe seu cadastro pelo nome. Professores usam a senha compartilhada configurada no servidor; administradores usam a senha administrativa configurada; coordenação mantém senhas individuais derivadas com scrypt. Nenhum CPF é solicitado ou guardado.
- **Proteção de dados**: HTTPS/TLS em trânsito; criptografia gerenciada no banco, backups e armazenamento de arquivos; chaves e credenciais fora do código-fonte; acesso mínimo por perfil; bloqueio de tentativas repetidas e registro de eventos administrativos.
- **Google Apps Script e Google Drive API**: podem automatizar planilhas, pastas e rotinas Google, com permissões limitadas. Não serão o repositório de senhas nem a única barreira de login.
- **Hospedagem web gerenciada**: HTTPS, backups e variáveis secretas configuradas no ambiente de produção.

## Perfis e acesso

### Professor

- Seleciona o próprio nome e entra com a senha de professores entregue pela administração.
- Vê somente suas turmas e disciplinas cadastradas.
- Preenche, salva rascunhos, gera PDF e envia o plano.
- Acompanha o estado do envio e consulta seus próprios documentos.
- Acessa a aplicação de entrega de documentação funcional.

### Administrador/coordenação

- Usa conta administrativa separada dos professores.
- Cadastra e desativa professores; desativar bloqueia novos acessos e encerra sessões ativas.
- Atualiza turmas, disciplinas, links de formulários e destinos do Drive.
- Consulta envios e histórico, sem apagar documentos anteriores ao desativar uma conta.

Não haverá cadastro público. Cada requisição a dados de professor será autorizada no servidor, não apenas escondida na interface.

## Fluxo de planos

O HTML existente já tem campos para docente, disciplina, série/turma, tema, quantidade de aulas, objetivos, conteúdo programático, metodologia, avaliação, recursos e bibliografia. O portal agora salva rascunhos autenticados no PostgreSQL; o PDF pode ser baixado no dispositivo e enviado ao Drive quando a integração estiver configurada.

O portal oferecerá dois modos: **Criar plano no portal**, usando o modelo atual, e **Enviar plano pronto**, anexando um PDF feito anteriormente. Ambos compartilham a seleção de etapa, turma e disciplina, a validação do professor e o mesmo fluxo de armazenamento e confirmação. No modo de PDF pronto, o sistema não exige que o professor copie o conteúdo para o modelo.

1. O professor autentica pelo cadastro selecionado; turma/disciplina são escolhidas das atribuições autorizadas.
2. O professor escolhe criar no modelo integrado ou anexar um PDF pronto.
3. No modo de criação, o servidor salva o rascunho automaticamente no PostgreSQL, associado ao professor e à atribuição, para continuar em outro dispositivo.
4. Ao enviar, o servidor valida os dados e o arquivo, gera um PDF com identificador único quando necessário e registra o envio como pendente.
5. O servidor envia o PDF ao Drive para a pasta definida por etapa, série/turma e disciplina. Após sucesso, salva o ID/link do arquivo e registra a linha na aba de envios do portal.
6. O portal marca o envio como concluído somente depois de confirmar a gravação no Drive e na planilha; em falha, mantém o rascunho ou arquivo associado e permite tentar novamente sem duplicar o arquivo.

Os três formulários atuais coletam data, docente, disciplina, série/turma e upload de arquivo. O upload de arquivo do Forms requer a sessão Google do respondente, e a API REST do Forms não oferece submissão programática de respostas. Portanto, para envio integrado e sem pedir que cada professor entre na conta Google, a recomendação é o portal gravar o PDF diretamente no Drive e registrar os metadados na planilha correspondente via Google Sheets API. O conteúdo antigo do formulário pode ser preservado sem alterações.

## Nomenclaturas e alterações futuras

Os nomes exibidos de professores, etapas, séries/turmas e disciplinas serão dados administráveis, e não regras fixas escritas no código. O portal usará identificadores internos estáveis para cada cadastro e manterá nomes atuais e anteriores como rótulos/aliases. Assim, corrigir ou renomear um item não muda a identidade interna nem interrompe novos envios. As permissões de turmas e disciplinas também serão editáveis pelo administrador.

O roteamento para o Drive será configurado por identificadores de destino mantidos na administração, e não por comparar texto do formulário. Uma nova opção de nome/turma/disciplina não cadastrada ainda poderá ser enviada para uma pasta de recebimento geral da etapa; a planilha registrará que precisa de classificação, e o administrador poderá direcioná-la depois. O portal mantém uma fila de envios pendentes e tenta novamente em falhas temporárias de integração; só apresenta envio concluído quando o PDF e o registro correspondente estiverem confirmados.

Para manter as respostas antigas intactas, adicionar uma aba separada **Envios do Portal** em cada planilha (EFAF, E MEDIO e ETÉCNICO) é mais seguro do que escrever na aba de respostas controlada pelo Google Forms. A coordenação pode consultar as respostas antigas e os novos envios no mesmo arquivo. A estrutura de pastas proposta segue a árvore do Colab: etapa > série/turma > disciplina; a coordenação deverá confirmar os IDs das pastas de destino antes da conexão de produção.

As três planilhas atuais (EFAF, E MEDIO e ETÉCNICO) serão tratadas como fontes de referência durante a migração. A integração será somente leitura até que a coordenação aprove o mapeamento das colunas e a rotina de sincronização.

## Aplicação de documentação funcional

O formulário atual trata certidões de antecedentes e documentos funcionais. Ele pode aparecer como uma seção do portal, mas a página atual mostra uma lista de servidores e identificadores a quem consegue abri-la. Antes de disponibilizá-lo aos professores, será necessário restringir o acesso do Google Formulário/Drive ou substituir essa etapa por um formulário autenticado no portal. Documentos enviados devem ser visíveis apenas aos responsáveis autorizados.

## Etapas de entrega

1. Confirmar campos do plano, etapas, turmas, disciplinas e regras de acesso da coordenação.
2. Criar a interface e o fluxo local de rascunho e PDF.
3. Implementar banco, autenticação, cadastro administrativo e autorização por perfil.
4. Integrar Google Drive e importar atribuições sem expor planilhas de referência na interface pública.
5. Integrar a documentação funcional após corrigir o controle de acesso do formulário e dos arquivos.
6. Publicar em hospedagem HTTPS e validar com contas de teste antes da entrada em produção.

## Progresso da construção

- Portal Next.js em `portal/`, com login, perfis, cadastro/desativação administrativa, atribuições de etapa/turma/disciplina e telas de professor e coordenação protegidas no servidor.
- Login usa seleção do cadastro, senha compartilhada de professor e senha administrativa configuradas no servidor, sessão HttpOnly assinada, bloqueio por tentativas e revogação ao desativar conta. A coordenação usa senha individual. A criação do primeiro administrador usa utilitário local.
- Formulário salva rascunho automaticamente no PostgreSQL, gera PDF e usa o mesmo endpoint autenticado que o envio de PDF pronto; o servidor valida que turma e disciplina pertencem ao docente e grava um registro pendente antes de chamar o Google.
- A tela de coordenação consulta a tabela de envios e exibe links para PDFs confirmados.
- Criado o Apps Script separado **COORDENAPP - Recebimento de planos** para a ponte Drive/Sheets. O código espera um segredo interno e um `requestId`, registra em `Envios do Portal` e mantém as respostas existentes intactas. Projeto: https://script.google.com/home/projects/1JYfaxFJPgGWOfj4N6fW5VwU4JhbqONsAKlMYvkkZOhcf11z7hx-QUS7q/edit
- O Apps Script ainda não foi implantado nem autorizado. Não há conta PostgreSQL, segredo nem hospedagem configurados neste ambiente. O código do fluxo está pronto, mas o envio real depende da configuração descrita em `portal/docs/CONFIGURACAO-INICIAL.md`.
- A compilação e lint passaram depois de alinhar versões e separar a pasta temporária do Next.js. O envio direto ao Drive ainda precisa de homologação com PDF de demonstração e conferência da linha criada na planilha.


## Dependências para a publicação

A publicação requer um ambiente institucional para hospedagem/banco e autorização do proprietário da conta Google para configurar acesso às pastas do Drive. Nenhuma senha ou chave de integração deve ser incluída no código-fonte.

## Situação de acesso Google observada

Na consulta de leitura, a planilha de respostas do Ensino Médio indicou compartilhamento como **qualquer pessoa com o link**. Como as planilhas contêm dados de docentes, a coordenação deve revisar esse compartilhamento antes de usar as planilhas como destino oficial do portal. O portal não altera permissões automaticamente. A integração de produção deverá usar uma conta institucional apropriada, com o menor acesso necessário às pastas e planilhas de destino.
