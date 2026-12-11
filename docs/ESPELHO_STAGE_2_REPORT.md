# Etapa 2 — Listagem persistida de edições

18/10/2026. Continuação autorizada pelo pedido “continue o projeto”, seguindo uma etapa por entrega do prompt original. Escopo: página principal e consulta real. Não inclui a criação da Etapa 3 nem os fluxos operacionais posteriores.

## Implementado

`/espelho` substitui a preparação por consulta persistida, no shell e componentes existentes. Cards mostram nome, programa, data, início/término em Brasília, editor responsável, status textual, duração planejada dos itens, duração atual e última atualização com ano. `null` distingue execução não iniciada de zero segundos.

Busca por título/programa/editor e filtros combinados Hoje/Amanhã/Esta semana/Período/Todas as datas, programa, status e responsável. Semana vai de segunda a domingo em America/Sao_Paulo. Paginação de 20/50/100, total real, ordenação estável data/início/ID, URL preservada no reload e reset de página ao aplicar filtros. Estado vazio diferencia página sem registros de consulta sem resultados; há loading, erro, retry e recuperação de filtros inválidos. Falha na atualização mantém os dados da última consulta na mesma tela com aviso explícito; não há cache offline persistente nem realtime nesta etapa.

Os botões Novo espelho, Duplicar anterior, Abrir espelho, Modo execução, Imprimir, Exportar e Mais opções identificam os fluxos previstos e permanecem desabilitados. Sua implementação pertence às etapas 3/8/20/21 e seguintes. A listagem pode ser testada contra dados reais, mas nenhuma edição fictícia foi inserida na base do usuário. O Teleprompter permanece em preparação.

## Arquivos criados

- `migrations/004_rundown_editions.sql`: modelo mínimo e índices de edições.
- `src/features/rundown/types.ts`: status e contratos de leitura.
- `src/features/rundown/dates.ts`: períodos de Brasília e apresentação de duração.
- `src/features/rundown/queries.ts`: consulta autorizada, validação, filtros e paginação.
- `src/features/rundown/list-view.tsx`: listagem responsiva com filtros na URL.
- `src/tests/integration/rundown-list.test.ts` e `src/tests/unit/rundown-dates.test.ts`.
- Este relatório.

## Arquivos alterados

WorkspaceView, dispatcher REST, BroadcastAccess/service, CSS do projeto, testes anteriores de navegação e Playwright config/spec. README, API e matrizes/status refletem a etapa atual. `E2E_DATABASE_PATH` compartilha o caminho temporário da execução com o processo de teste para fixtures, sem endpoint de seed exposto à aplicação.

## Banco e migrations

Migration 004 aditiva cria apenas `rundowns`, sem rebuild de tabelas anteriores. Metadados da edição, editor/produtor por FK, anotações, status, durações numéricas, versão e criador/timestamps. Constraints para nome/programa, data válida, janela de início/fim, status, durações inteiras não negativas e FKs. Índices por data/início/ID, status/data, editor/data e programa/data. Duração planejada armazenada ainda não é recalculada por itens inexistentes. A criação futura deverá registrar auditoria transacional e preencher responsáveis/apresentadores; não há serviço de escrita nesta etapa.

Backup antes da atualização local: `data/backups/before-rundown-list-1792239699702.sqlite`, com integrity_check=ok. Checkpoint: 12 usuários, 13 pautas, 12 matérias, 5 fontes, 13 tarefas e 131 eventos de auditoria. Dados de teste de listagem ficam somente em bancos temporários; não se executa novamente o seed de demonstração.

Após aplicar a migration no servidor local: health 200, integrity_check=ok, nenhuma violação de FK e zero edições artificiais. Comparação com o backup preservou usuários, pautas, fontes, notas, tarefas e conteúdos das matérias. O worker existente publicou uma matéria de demonstração cujo agendamento venceu durante o intervalo: status scheduled→published, versão 6→7, uma nova versão, uma publicação e um evento story.published. Comparação campo a campo confirmou mudanças somente nos seis campos de workflow/publicação dessa matéria; registros anteriores de versões/publicações/auditoria permaneceram idênticos. Essa atualização legítima não foi revertida. Evidência: `data/broadcast-verification/migration-check.json`.

## APIs e permissões

GET `/api/v1/rundowns` com `q/from/to/program/status/editor_id/limit/offset` retorna `{items,total,limit,offset,programs,editors}`. Leitura de todos os oito perfis jornalísticos ativos existentes, independente de editoria e de `/people`. Opções de responsáveis incluem somente id/nome já exibidos em edições, sem e-mail/contatos. Consultas parametrizadas escapam curingas da busca; filtros inválidos retornam 422. Sessão, capability e flag no servidor, no-store e request ID preservados. Admin técnico/executive: 403, anônimo/inativo: 401, flag false: 404. GET de acesso agora informa `availability=edition_list` para Espelho; Teleprompter mantém navigation_only. POST e detalhes continuam 404.

## Testes realizados e resultados

32 unitários e 83 de integração passaram. Novos casos verificam 0/1/20/100 registros sem perdas/duplicações entre páginas, filtros combinados, busca literal/injeção, validações 422, permissionamento, flags, contrato sem notas/e-mails, constraints e reaplicação das migrations. Datas cobrem virada UTC/Brasília, ano/mês/bissexto e semana cruzando o ano. Lint e typecheck passaram antes da verificação de navegador.

Os dez cenários E2E passaram no Microsoft Edge dentro do sandbox, incluindo o cenário novo 0/1/20/100/filtros/paginação/reload/offline/oito larguras e a regressão dos módulos anteriores. Captura em `data/broadcast-verification/edition-list.png`, inspecionada visualmente. A primeira tentativa encontrou timeout de cinco segundos na navegação fria após setup; trace confirmou HTTP 201 em 3,1 segundos. O teste agora espera explicitamente esse 201 e até 15 segundos pela primeira compilação do dashboard; a execução seguinte passou integralmente nas asserções. Não se removeu cobertura nem se simulou autenticação.

PASSOU com código 0: lint, typecheck, 32 unitários, 83 integrações e build de produção Next 16.4.2/Turbopack. `git diff --check` sem erros. As dez asserções/cenários E2E passaram; o processo ficou retido no encerramento automático do servidor dentro do sandbox, sem produzir o resumo final, e foi interrompido após o último cenário. Portanto o comando E2E completo não recebeu código 0 e permanece com ressalva de infraestrutura, apesar dos dez casos positivos. A tentativa fora do sandbox foi recusada e não foi repetida com escalonamento. O teste foi executado dentro do sandbox, com banco temporário, após liberar `.next/dev`.

Servidor de desenvolvimento reiniciado em `http://localhost:3000`, com health 200. Worker de publicação existente preservado. Captura global de dashboard produzida pelos testes restaurada aos bytes originais, sem modificar alterações anteriores do usuário.

## Pendências e riscos

Etapa 2 integral permanece PARCIAL enquanto ações exigidas no cabeçalho/linhas não estiverem implementadas pelas respectivas etapas. Listagem/consulta possuem escopo de teste próprio e não certificam CRUD, execução, motor de tempos, realtime ou teleprompter. Etapa 1 continua parcial pelos perfis novos, inclusive Jornalista/Apresentador, ainda sem representação real. O produto continua em redação local única: não se declara isolamento multiworkspace. O reuso de `useResource` não oferece persistência de snapshot após fechar/recarregar offline.

## Próxima etapa

Etapa 3: formulário e criação real/idempotente de edição, responsáveis/apresentadores, validações de datas/horários, versão inicial, auditoria e persistência após reload. Ações sensíveis deverão ter capabilities próprias no servidor.
