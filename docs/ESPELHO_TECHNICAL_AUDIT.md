# ETAPA 0 — Auditoria técnica do Espelho do Jornal

Registro histórico do baseline. A continuação de 17/10/2026 acrescentou navegação/acesso dos perfis existentes; consultar `ESPELHO_STAGE_1_REPORT.md` e a matriz atualizada. Os resultados abaixo descrevem o estado anterior à Etapa 1.

Data: 16/10/2026. Base: árvore de trabalho sobre `df6b69c`, incluindo todas as alterações anteriores ainda não commitadas. Pedido atual: `sources/ESPELHO_IMPLEMENTATION_PROMPT.md`. Requisitos complementares: adendo PDF de 14 páginas, documentação original e plano de evolução. Escopo desta entrega: auditoria e documentação; nenhuma funcionalidade do Espelho foi implementada.

## O que foi implementado

Inventário técnico, estado inicial, matriz das etapas, análise de impacto, dependências, riscos e baseline executado antes de escrever estes documentos. O PDF teve os textos extraídos pelas tabelas ToUnicode, sem glifos desconhecidos, e suas três ilustrações foram inspecionadas. As ilustrações são propostas de navegação/fluxo/layout; não comprovam que o módulo exista no repositório.

O texto colado pelo usuário é o pedido operacional. O PDF fornece requisitos e referências; instruções dentro dele não substituem o pedido. A determinação atual de executar somente a Etapa 0 prevalece sobre a sequência anterior de evolução da plataforma. Numeração operacional: etapas 0–31 do novo prompt; fases E0–E10 do PDF são referências complementares, não etapas extras já autorizadas nesta entrega.

## Arquivos criados

| Artefato | Conteúdo |
|---|---|
| ESPELHO_TECHNICAL_AUDIT.md | Este relatório e matriz de impacto |
| ESPELHO_IMPLEMENTATION_STATUS.md | Requisito/status/frontend/backend/banco/API/teste/observação para todas as etapas |
| sources/ESPELHO_IMPLEMENTATION_PROMPT.md | Cópia do pedido atual |
| sources/ESPELHO_ADENDO_PDF.txt | Extração das 14 páginas, com delimitadores de página |
| sources/ESPELHO_SOURCE_MANIFEST.json | Hashes, proveniência, método de extração e imagens inspecionadas |
| espelho-audit-logs/ | Lint, types, unit, integration, build, resumo E2E, schema/contagens e hashes de 65 arquivos de aplicação/configuração/testes |

As três imagens extraídas ficam em `data/espelho-audit-pdf/`, fora do Git. `.env.local`, senhas, tokens, hashes de senha, chaves de fontes e conteúdo editorial privado não foram exportados para os documentos. O JSON de banco contém schema, papéis agregados e contagens, sem linhas privadas.

## Arquivos alterados

`docs/IMPLEMENTATION_STATUS.md` e `docs/REQUIREMENTS_MATRIX.md` receberam referências ao novo pedido/matriz; os históricos, IDs e estados anteriores foram preservados.

Nenhum arquivo funcional, teste, configuração, dependência ou migration foi alterado por esta auditoria. Os arquivos previamente modificados/untracked foram preservados. A comparação SHA-256 de 65 arquivos antes/depois não encontrou alterações. O screenshot gerado pelo E2E foi restaurado ao estado anterior conhecido; artefatos de `.next`/test-results são resultados de execução, não implementação do módulo.

## Stack e organização encontradas

| Camada | Estado real / reutilização |
|---|---|
| Runtime | Node 24.19.0; npm 11.17.0. No PowerShell local, usar npm.cmd/npx.cmd |
| Web | Next 16.4.2 App Router, React/React DOM 19.3.1, TypeScript 5.9.3 strict |
| UI | CSS próprio/tokens em app/globals.css; lucide-react 0.468.0; components/ui.tsx |
| Formulários | React, FormData e Zod 4.6.7. Sem React Hook Form |
| Dados no cliente | hooks/use-resource.ts e services/api.ts. Sem TanStack Query/Zustand |
| Banco | SQLite nativo node:sqlite, SQL parametrizado, WAL, foreign keys e transações. Sem ORM |
| API | /api/v1/[...path], runtime nodejs, respostas privadas no-store |
| Auth | Sessão opaca em cookie HttpOnly, scrypt, active, expiração/revogação e limitação de tentativas |
| Permissões | Papel, editoria, autoria/atribuição e guardas de domínio; sem registro genérico de capabilities |
| Jobs | scripts/worker.ts publica matérias agendadas a cada 10 s; não é um barramento realtime |
| Realtime | Sem SSE, WebSocket, canal, outbox ou sequence de eventos |
| Testes | Vitest 4.1.12; Playwright 1.64.1; Microsoft Edge local; ESLint 9.39.5 |
| CI | .github/workflows/ci.yml: lint/types/tests/audit/build/E2E. Sem deploy/IaC observados |

Não instalar dependências nesta etapa. Bibliotecas citadas nos documentos são alternativas a avaliar nas etapas que delas precisarem; não autorizam substituir a arquitetura real.

## Rotas, sidebar e UI que serão reutilizadas

| Área | Arquivo / estado | Impacto planejado |
|---|---|---|
| Sidebar/header | src/components/shell.tsx; nav filtrada por arrays de roles | Acrescentar um item, ícone e estado ativo ao menu existente; preservar header, login, marca e responsividade |
| Workspace | src/app/(workspace)/[[...section]]/page.tsx e features/workspace/view.tsx | Acrescentar seleção explícita para /espelho, detalhe e /execucao; não criar outro App Shell |
| Auth de páginas | src/app/(workspace)/layout.tsx | Reutilizar cookies/sessionUser e redirecionamento de anônimos |
| UI | Button, Field, Input, Dialog, State, LoadingState, ErrorState, EmptyState, PageTitle, Avatar | Usar os mesmos primitives e tokens; status do Espelho terá enum/labels próprios, sem reutilizar indevidamente Status de matéria |
| Datas | components/ui.tsx formatDate usa America/Sao_Paulo | Duração precisa de formatador numérico próprio; data editorial deve incluir ano/fuso na chave, sem usar texto formatado como ID |
| Relógio | hooks/use-now.ts atualiza por minuto | Não atende timer de estúdio em segundos nem tempo autoritativo de sessão |
| Offline | shell tem aviso navigator.onLine; useResource guarda data mas State troca conteúdo por loading/erro | Preservar snapshot legível em hook/tela do Espelho durante reconexão; não apagar dados recebidos nem fingir ação crítica concluída |

`/espelho` e `/rundown` não têm seleção funcional. O catch-all pode renderizar “Página não encontrada” com documento HTTP 200 para uma seção desconhecida; isso não significa que o módulo funcione. A etapa de acesso precisará verificar link, conteúdo, detalhe, modo execução e guardas/API, não apenas o status do HTML.

## Banco

Banco local inspecionado em modo readOnly. Integridade: `integrity_check=ok`; zero violações em `foreign_key_check`. Contagens observadas: 12 usuários ativos em dez roles, 13 pautas, 12 matérias, 50 versões de matéria, cinco fontes, 13 tarefas, 13 notas e 78 notificações. Há duas publicações/snapshots e 129 eventos de auditoria no momento do inventário. Contagens operacionais podem mudar com uso/worker, e não são fixtures da suíte.

Tabelas existentes: users, sessions, login_attempts, assignments, assignment_reporters, assignment_notes, assignment_sources, stories, story_versions, publications, sources, tasks, notifications, audit_events, idempotency e schema_migrations.

| Entidade necessária | Existe? | Consequência |
|---|---|---|
| Rundown / edição | Não | Criar incrementalmente na etapa funcional apropriada |
| RundownBlock / RundownItem | Não | Ordem, duração, versão, responsáveis e FKs ainda precisam de modelo |
| RundownSnapshot/Version / StudioSession | Não | Snapshots READY/ON_AIR e execução ainda precisam de persistência |
| RundownTemplate | Não | Não confundir com tags ou checklist de pauta |
| Workspace / vínculo de membro | Não | O shell mostra uma redação fixa; não existe isolamento multiworkspace implementado |
| Capabilities / feature flags | Não | rundown.view e broadcast.rundown.enabled não existem em banco/configuração |
| Story / StoryVersion | Sim | Referenciar IDs/versão/snapshot existente; não alterar StoryVersion pelo Espelho |
| Assignment | Sim | Referenciar pauta, guardas e dados autorizados; não duplicar briefing/fontes |
| MediaAsset / MediaVariant | Não | /midia é estado de indisponibilidade |
| Transcript / TranscriptSegment | Não | Integração é dependência futura, não biblioteca pronta |
| TeleprompterScript / Version / Session | Não | Não há script/player/fullscreen/snapshot de apresentação |

Não criar um segundo banco. O futuro workspaceId não pode ser um campo fictício que prometa isolamento inexistente: é necessário introduzir vínculo real da redação, preencher registros legados preservando usuários/conteúdo e testar isolamento. Uma etapa de navegação pode preceder esse modelo; a certificação multiworkspace depende da modelagem efetiva.

## Migrations

Aplicadas: 001_initial.sql, 002_session_management.sql e 003_assignment_details.sql. Nenhuma nova migration criada/aplicada nesta entrega. `lib/db.ts` oferece migração transacional, FK check e procedimento de reconstrução com rollback/restauração de enforcement; `transaction()` já suporta chamadas de serviço aninhadas síncronas.

Na etapa de modelagem, prever FKs reais, índices de data/status/redação, duração não negativa, unicidade de posição por escopo e controle de versão. Exclusão de bloco não deve apagar itens por cascata. Remoção/arquivamento precisa preservar histórico e exigir confirmação/motivo conforme ação. Snapshot de programa e início/fim não podem ser inventados somente no cliente.

## APIs

Reutilizar sessão/CSRF, limite de payload, Zod, SQL parametrizado, transações, Idempotency-Key, 401/403/404/409/422, error.fields e X-Request-Id. O cliente já permite chave estável por operação, e o formulário de pautas demonstra trava síncrona e retry após resposta perdida.

| Contrato existente | Uso futuro / limite |
|---|---|
| GET /people | Diretório atual não é universal: media/social/legal não têm acesso; roles novas também precisariam de tratamento |
| GET/POST /assignments; GET/PATCH /assignments/id | Busca/vínculo de pauta com canReadAssignment; preservar acesso da fonte original |
| GET/PATCH /stories/id; GET /stories/id/versions | Selecionar versão autorizada; indicar mudança remota sem substituir snapshot em uso |
| GET/PATCH /notifications | Central atual, sem entrega realtime automática |
| GET /audit/id | Hoje autoriza somente pauta ou matéria; precisa reconhecer Espelho quando existir |
| GET /search | Hoje agrega somente pautas/matérias; Espelho não será encontrado automaticamente |
| Todas as rotas do Espelho | Ausentes; nenhum endpoint foi criado nesta auditoria |

**Limite importante:** a API rejeita `path.length > 3`. Rotas conceituais como rundowns/id/blocks/blockId teriam quatro segmentos e não funcionariam. A adaptação preferida é manter `/api/v1/rundowns`, `/rundowns/id/blocks`, `/rundown-blocks/id`, `/rundown-blocks/id/items`, `/rundown-items/id` e ações `/rundown-items/id/move` ou `/rundowns/id/start`, dentro da convenção atual. São propostas, não endpoints disponíveis.

SSE precisará de resposta streaming autenticada própria; o dispatcher atual sempre produz JSON síncrono. Não tratá-lo como streaming só por acrescentar Content-Type. Sem aumentar indiscriminadamente o limite de profundidade nem duplicar middleware de segurança.

## Permissões

| Role atual | Perfil | rundown.view pretendido | Situação atual |
|---|---|---|---|
| reporter | Repórter | Sim | Role/conta existem; módulo/capability não |
| producer | Produtor | Sim | Idem |
| editor | Editor | Sim | Idem |
| chief | Editor-chefe | Sim | Idem |
| freelancer | Colaborador jornalístico autorizado | Sim, como integrante da redação | Idem; não limitar a leitura do Espelho apenas aos seus itens |
| media | Foto/vídeo/áudio | Sim | Idem; diretório atual restrito |
| social | Social media | Sim | Idem; diretório atual restrito |
| legal | Jurídico editorial | Sim | Idem; leitura de matéria de origem continua contextual |
| admin | Administrador técnico | Não automaticamente | Pode configurar acessos; não ganha poder editorial por ser admin |
| executive | Leitor executivo | Depende de associação explícita à redação | Perfil atual não representa função jornalística por si só |
| journalist/presenter/writer/assignment editor etc. | Jornalista/apresentador/redator/pauteiro citados no pedido | Sim, quando representados no modelo real | Não há roles nem campos específicos para essas funções |

`isEditor()` hoje significa editor/chief; reutilizá-lo como guarda de leitura do Espelho excluiria a maioria da equipe e violaria o pedido. Também não usar /people, canReadStory ou canReadAssignment como guarda do módulo inteiro. A leitura do Espelho deve ser concedida a todos os integrantes jornalísticos ativos; ações sensíveis terão capabilities separadas no servidor.

O pedido atual de leitura ampla prevalece sobre a recomendação restrita do PDF p10 de repórter visualizar somente itens atribuídos. Isso não libera contatos confidenciais, anexos restritos ou conteúdo editorial de origem fora do escopo. Um item pode mostrar metadados operacionais/texto autorizado para apresentação; abrir ou adotar outra versão de matéria/pauta deve continuar passando pela autorização da origem. Será necessário definir a exposição do snapshot de apresentação sem copiar conteúdo restrito automaticamente.

Jornalista e Apresentador precisam de representação real antes de certificar os testes que os nomeiam. Não basta renomear uma conta reporter na UI. O CHECK de users.role, tipos, schemas, formulário de administração, diretório e guardas são acoplados; adicionar categorias exige migração/compatibilidade ou uma associação real de função/capability sem fragilizar o RBAC existente. A decisão de modelagem pertence à etapa de acesso/modelo, com testes explícitos dos perfis exigidos.

## Divergências entre fontes e resolução proposta

| Tema | Pedido atual / PDF | Tratamento na continuidade |
|---|---|---|
| Leitura | Pedido: toda equipe; PDF: exemplo restrito de repórter | Cumprir leitura universal da equipe do pedido, com proteção dos vínculos de origem |
| Status da edição | Pedido inclui EM_PREPARAÇÃO; PDF inclui CANCELLED | Um domínio próprio que cubra ambos os estados; labels em português e transições explícitas, sem misturar Status de matéria |
| Status de item | PENDENTE no pedido; PREPARACAO no PDF | Normalizar a semântica no domínio/labels; não manter dois estados equivalentes concorrentes |
| Tipos de item | 23 no pedido; subset no PDF | Preservar os 23 tipos do pedido; configurabilidade posterior não pode remover tipos-base |
| Numeração | Pedido 0–31; PDF E0–E10 | Executar 0–31 do pedido; usar PDF para completar critérios e dependências |
| Banco/API em 25/26 | CRUD aparece desde 3–5 | Persistência, contrato e guardas mínimos são dependências do CRUD; 25/26 consolidam o modelo/contratos, não autorizam CRUD falso antes |
| Feature flag | Exigida no adendo, ausente hoje | Introduzir de forma explícita na etapa de navegação; flag não substitui a capability nem pode excluir papéis jornalísticos seletivamente |
| “Módulos já definidos” | Documentos especificam mídia/transcrição/teleprompter | Definido no PRD não significa implementado; dependências permanecem abertas |

## Realtime, tempo e concorrência

Não existe infraestrutura reutilizável de SSE/WS. O ponto reaproveitável é a transação SQLite, controle version e a API de sessão. Uma opção compatível é SSE same-origin com eventos duráveis/sequence no banco atual e reconexão por Last-Event-ID; isso ainda exige desenho/testes e não foi implantado. Não há justificativa para adicionar Redis/microserviço apenas na auditoria.

Reordenação deverá persistir posições estáveis em transação, rejeitar base desatualizada, auditar e publicar evento somente de mudança confirmada. Preview otimista precisa de rollback. Em SQLite local, mudanças concorrentes devem ser testadas com clientes reais; broadcast em memória não garante consistência entre processos. Estúdio precisa de timestamps persistidos, duração numérica, um item NO_AR por saída/programa e regra de retomada após falha. O timer visual não é autoridade para duração/estado.

O programa, o bloco e o item devem possuir versões/snapshots adequados ao escopo. StoryVersion vinculada não pode ser trocada por editar a matéria; “nova versão disponível”, comparação, atualização explícita e manter versão atual são capacidades ainda ausentes. A alteração de texto em uso no teleprompter só entra por decisão explícita.

## Matriz de impacto e dependências

| Área futura | Reutilizar | Acrescentar/alterar quando executar a etapa |
|---|---|---|
| Navegação/acesso | Shell, WorkspaceView, layout autenticado, roles | Uma entrada /espelho, classificador/capability de redação, política de flag e representação das funções faltantes |
| Módulo | features/assignments e stories como padrão de organização | src/features/rundown com telas, schemas, serviço/domínio, regras e hooks próprios |
| Persistência | Mesmo SQLite e migration runner | Edição/bloco/item, relações, snapshots, execução, templates; workspace real para isolamento exigido |
| API | Middleware/erros/idempotência existentes | Recursos compatíveis com até três segmentos e autorização em cada operação |
| Pautas/matérias | IDs, serviços/guards e versões | Vínculo contextual; versão selecionada e alerta de atualização; nenhuma cópia silenciosa |
| Agenda/dashboard/busca | Telas/agregados atuais | Inclusão de edições sem substituir pautas; contagens/paginação reais |
| Fontes | Criptografia e acesso do proprietário | Nenhum vazamento por texto, vínculo, export ou evento do Espelho |
| Mídia/transcrição/teleprompter | Requisitos/documentação, não serviços prontos | Implementar dependências canônicas nas etapas respectivas; não criar módulos paralelos dentro do Espelho |
| Tempo/reordenação/estúdio | transaction/version e primitives de UI | Motor determinístico servidor, fluxo operacional, confirmação e alternativa de teclado |
| Realtime/offline | Auth e aviso de conexão | Eventos persistidos, SSE/WS, reconexão/deduplicação e último snapshot legível |
| Auditoria | audit_events imutável e audit() | Eventos do Espelho e metadados/diff mínimos sem expor scripts/fontes integrais |
| Exportação | Nenhuma infraestrutura específica | Print/PDF do snapshot com versão/timestamp e permissão; não imprimir o App Shell |

## Testes realizados

| Comando / verificação | Resultado | Evidência |
|---|---|---|
| npm.cmd run lint | PASSOU, sem warnings | espelho-audit-logs/lint.txt |
| npm.cmd run typecheck | PASSOU | espelho-audit-logs/typecheck.txt |
| npm.cmd run test:unit | PASSOU, 28 testes / quatro arquivos | espelho-audit-logs/unit.txt |
| npm.cmd run test:integration | PASSOU, 50 testes / cinco arquivos | espelho-audit-logs/integration.txt |
| npm.cmd run test:e2e | PASSOU, sete cenários / 46,2 s | espelho-audit-logs/e2e.json |
| npm.cmd run build | PASSOU, Next 16.4.2 / Turbopack | espelho-audit-logs/build.txt |
| npm.cmd ls --depth=0 | PASSOU; versões acima | Inspeção do terminal |
| SQLite read-only | Integridade ok, zero violações de FK | espelho-audit-logs/database.json |

28 + 50 = 78 testes unitários/integração existentes. Os E2E usam banco temporário, não as contas reais/de teste locais. A aplicação foi pausada para evitar concorrência na pasta .next e restaurada ao fim; worker de publicações preservado. Nenhum teste foi removido, desativado ou alterado. O resumo JSON do E2E registra os resultados observados; não é uma transcrição integral do stdout truncado pela ferramenta.

## Resultado dos testes

PASSOU: baseline acima; sem erro crítico não identificado impedindo a conclusão da auditoria.

FALHOU: nenhum gate do baseline. A ausência do Espelho/dependências não foi transformada em teste aprovado. Não foram executados os futuros ESP-* ou a certificação de acesso do módulo, pois ele ainda não existe. Scripts específicos de security/a11y/carga não existem; testes atuais de segurança, teclado e responsividade cobrem somente seus cenários. Não há homologação integral de produção por inferência.

## Pendências

Todas as funcionalidades do Espelho, listadas em ESPELHO_IMPLEMENTATION_STATUS.md. Os testes ESP-UNIT/INT/E2E/A11Y/SEC/REG do PDF e os testes de acesso/concorrência do prompt estão inventariados nessa matriz, ainda não implementados. Fontes, templates, tipos e campos completos permanecem rastreáveis nas fontes arquivadas.

## Riscos

1. Restringir leitura a editor/chief, esquecer freelancer/media/social/legal ou confundir HTTP 200 do catch-all com acesso funcional.
2. Prometer workspaces/IDOR sem entidade/vínculo real de redação.
3. Vazamento de texto/fonte/mídia restrita ao ampliar leitura operacional sem preservar autorização da origem.
4. API conceitual incompatível com a profundidade máxima atual ou diretório de pessoas que retorna 403 para parte da equipe.
5. Troca silenciosa de Story/ScriptVersion enquanto um item está no ar.
6. Drag/timer somente visual, perda de ordem em concorrência, evento emitido antes do commit ou duplicação após reconexão/retry.
7. Certificar mídia/transcrição/teleprompter como existentes apenas porque aparecem nos documentos.
8. Alterar o banco ou roles sem preservar os dados já usados pelo usuário e pelo seed de teste.

## Próxima etapa

Etapa 1 — sidebar e acesso de toda a equipe. Escopo: integrar a entrada e a rota ao App Shell existente, definir rundown.view para os integrantes jornalísticos, impedir exclusões por perfil, representar corretamente as funções exigidas e preparar guardas/feature flag sem implementar CRUD/blocos/estúdio em lote. Testar login, link, acesso direto e conteúdo para todos os perfis existentes e para as categorias novas que forem introduzidas. As etapas seguintes executarão suas dependências de persistência/contratos antes de alegar funcionamento.

Etapa 0: TESTADA. Módulo Espelho: NÃO IMPLEMENTADO. A próxima etapa não foi iniciada, conforme o pedido atual de somente auditar.
