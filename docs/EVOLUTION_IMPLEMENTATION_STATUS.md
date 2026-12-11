# Estado da evolução funcional — Newsroom 360

Fases 0 e 1, 16/10/2026. Referências: prompt de evolução, PDF v2.0 de 39 páginas, especificação v1.0 e árvore de trabalho atual sobre `df6b69c`. As alterações não commitadas do checkpoint anterior foram preservadas.

Estados: EXISTENTE, PARCIAL, NÃO IMPLEMENTADO, EM DESENVOLVIMENTO, TESTADO, APROVADO e BLOQUEADO. EXISTENTE indica evidência em código; TESTADO se limita ao cenário descrito. Nenhum estado nesta tabela certifica todo o PRD ou produção.

| Funcionalidade | Status atual | Frontend | Backend | Banco | API | Testes / evidência | Pendências |
|---|---|---|---|---|---|---|---|
| Shell / identidade / navegação | EXISTENTE | `components/shell.tsx`, CSS, sidebar por papel | Layout exige sessão | users, sessions | GET me | E2E navega entre módulos | Capabilities globais explícitas, quick create e Command Palette completa |
| Login / logout / sessão | TESTADO | Login e menu do usuário | scrypt, sessão opaca, expiração e revogação | sessions, login_attempts | auth/login, logout | Unitários, integração e E2E | MFA, SSO, recuperação, step-up, refresh |
| Segurança da conta | TESTADO | /conta | Troca de senha e revogação individual/em lote | Migration 002 | auth/password, auth/sessions | Testes auth-security e E2E | Identificação de dispositivos e demais controles acima |
| Separação admin/editorial | TESTADO | Orientação no dashboard/pautas/matérias; primeiro cadastro sugere editor-chefe | Guards de domínio e escopo; aliases loopback só no desenvolvimento | users.role/desk | users, assignments, stories | E2E cadastra e edita acessos; unitários recusam origem externa/produção | Capabilities configuráveis e perfis múltiplos continuam pendentes |
| Dashboard / | PARCIAL | Widgets reais, links, CTA condicional | Serviços de pauta/matéria/notificação | Tabelas reais | assignments, stories, notifications | E2E dashboard e oito larguras | Totais acima de 100, tarefas, capacidade, riscos, jobs e programas |
| Criar pauta | TESTADO | Mesmo modal, campos completos, erro por campo, proteção de saída/retry | Zod, equipe ativa/escopo, datas, transação e idempotência | assignments.details/producer_id, assignment_reporters; migration 003 | GET/POST assignments | Integração mínima/completa/rollback/isolamento; E2E clique repetido/resposta perdida/reload/oito larguras | Vínculo de fontes, templates e operações avançadas nas próximas fases |
| Editar pauta | PARCIAL | Mesmo modal preenchido; equipe assíncrona preservada; novos campos editáveis | updateAssignment com version/409, datas históricas e compatibilidade de campos omitidos | assignments.version/details, assignment_reporters | PATCH assignments/id | Integração de concorrência e pauta vencida; E2E edita e recarrega | Snapshots/diff, comparação/reaplicação e motivos críticos na Fase 3 |
| Workspace da pauta | PARCIAL | Briefing, notas, atividade e criar matéria | Leitura autorizada, notas e vínculo | assignment_notes, stories.assignment_id | assignments/id, notes, audit/id | Integração da subrota notes; E2E cria matéria filha | Abas, fontes, entrevistas, arquivos, tarefas contextualizadas, checklist, comentários |
| Histórico de pauta | PARCIAL | Timeline de eventos | Eventos created/updated/note_added | audit_events | GET audit/id | Integração de evento de criação | Snapshots antes/depois, AssignmentVersion imutável e diff |
| Aprovação de pauta | NÃO IMPLEMENTADO | Sem envio/decisão | Não há workflow próprio | Sem AssignmentApproval/Version | Endpoints ausentes | PAU-04/05/06/07 pendentes | Estados próprios, aprovação por versão, ajustes e rejeição |
| Cancelar / arquivar pauta | PARCIAL | Arquivar pelo formulário | Motivo no arquivamento | status archived | PATCH assignments/id | Inspeção do serviço | Cancelada/concluída, ação explícita, confirmação e eventos dedicados |
| Kanban | PARCIAL | Agrupamento por quatro status em /pautas | Usa coleção assignments | Mesma tabela | GET assignments | Inspeção de views.tsx | Drag-and-drop, transições autorizadas, filtros completos, realtime e alternativa por teclado |
| Agenda /agenda | PARCIAL | Agrupamento de pautas por data | Mesma coleção autorizada | assignments.deadline | GET assignments | Inspeção de AssignmentList calendar | Grade dia/semana/mês, Hoje, navegação de semana, eventos e timezone da organização |
| Mesa da semana | NÃO IMPLEMENTADO | Sem módulo | Sem agregado de agenda | Sem entidades novas necessárias para pautas | Ausente | KBN-03/05/06 pendentes | Segunda a domingo, grupos, capacidade e movimentação persistida |
| Nova matéria / vinculada | PARCIAL | CTA e modal; botão Escrever matéria | createStory com assignment_id opcional | stories | POST stories | E2E pauta → matéria | Coautores, mídia, metadados ampliados e política de pauta aprovada |
| Editor / autosave | PARCIAL | Texto simples, contador, preview, recuperação de sessão | PATCH versionado | stories, story_versions | stories/id | Integração de conflito; E2E autosave | Editor rico, mídia/blocos, comentários, diff e offline seguro |
| Versões de matéria | TESTADO | Histórico e restauração | Restore cria nova versão | story_versions | versions, restore | Integração preserva histórico | Diff por blocos, presença e coedição |
| Aprovações /aprovacoes | PARCIAL | Lista real review/legal; decisão no editor | Transições por perfil/editoria/risco | approved_version, snapshots | stories, stories/id/transition | Unitários de guardas; integração e E2E aprovam/publicam | Abas de pautas/correções/jurídico, SLA, rejeição e registro Approval próprio |
| Correções publicadas | NÃO IMPLEMENTADO | Sem /correcoes | Reedição/versionamento oferecem base, sem fluxo formal | Sem Correction | Ausente | Novos E2E de correção pendentes | Solicitação, evidência, categoria, nota pública, aprovação e propagação |
| Publicação local / SEO | PARCIAL | Preview e página pública | Snapshot aprovado, agendamento por worker | publications | transition; /noticias/slug | Integração de agendamento/despublicação; E2E público | Destinos externos, fila robusta, reconciliação, rollback formal e SEO completo |
| Mídia /midia | NÃO IMPLEMENTADO | Estado de indisponibilidade explícito | Sem upload/processamento | Sem MediaAsset/Variant | Ausente | Sem testes de upload | Storage, MIME real, scan, retomada, direitos, FFmpeg e derivados |
| Transcrição | NÃO IMPLEMENTADO | Sem /transcricoes | Sem provider/worker de transcrição | Sem job/transcript/segment | Ausente | TRN-01 a 08 pendentes | Pipeline, provider aprovado/local, player, timestamps, revisão e exports |
| Teleprompter | NÃO IMPLEMENTADO | Sem /teleprompter | Sem scripts/sessões | Sem script/session | Ausente | TEL-01 a 06 pendentes | Snapshots, requestAnimationFrame, controles, fullscreen, Wake Lock e persistência |
| Rundown | NÃO IMPLEMENTADO | Sem /rundown | Sem execução/tempos/reordenação | Sem rundown/block/item | Ausente | RUN-01 a 03 pendentes | Programa, blocos, itens, duração, realtime e vínculo ao teleprompter |
| Apuração / entrevistas / fact-check | PARCIAL | Notas livres dentro da pauta | Notas contextualizadas | assignment_notes | notes | Contrato da coleção testado | Tipos de nota, evidência, entrevista, consentimento e fatos verificáveis |
| Fontes /fontes | PARCIAL | Cadastro/busca e dois níveis | Contatos AES-GCM, confidencial só ao proprietário | sources; assignment_sources ainda sem uso | GET/POST sources | Integração de criptografia e isolamento | Editar, níveis pública/protegida, vínculo com pauta, retenção e capability de contatos |
| Tarefas /tarefas | PARCIAL | Criar e concluir | Atribuição autorizada; vínculo opcional | tasks | GET/POST/PATCH tasks | Inspeção de API/UI | Checklist, dependências, SLA, versões e integração ao workspace |
| Notificações /notificacoes | PARCIAL | Central e leitura individual/em lote | Eventos editoriais e atribuição | notifications | GET/PATCH notifications | Integração de destinatário de pauta | Menções, preferências, novos eventos, realtime e deduplicação de entrega |
| Busca /busca | PARCIAL | Pautas e matérias autorizadas | SQL LIKE com filtros de acesso | Sem índice textual | GET search | Inspeção de filtro no servidor | Demais domínios, acentos/tolerância, filtros e buscas salvas |
| Realtime / colaboração | NÃO IMPLEMENTADO | Sem canal persistente | Sem SSE/WS/event replay | Sem outbox/sequence | Ausente | Reconexão pendente | eventId/type/entityId/timestamp/version, reconexão e deduplicação |
| Administração /admin | PARCIAL | Cadastro/alteração de contas | Role/desk/active e revogação | users, sessions, audit_events | people, users | E2E cria equipe; integração nega repórter | Workflows, taxonomia, templates, integrações, flags e políticas |
| Auditoria /auditoria | PARCIAL | Tabela global e atividade contextual | Acesso global admin/chief | Triggers impedem UPDATE/DELETE | audit, audit/id | Integração de imutabilidade | Eventos estruturados antes/depois, versão, filtros, exportação e retenção |
| Breaking/live/distribuição/analytics | NÃO IMPLEMENTADO | Analytics informa indisponibilidade | Sem integração produtiva | Sem entidades próprias | Ausente | Pendentes | Seguir backlog original; não criar métricas/envios simulados |
| PWA / offline / contingência | PARCIAL | Aviso de rede e rascunho sessionStorage | Publicação exige servidor | Sem fila offline | Sem service worker | E2E de erro na troca de senha; não comprova offline editorial | IndexedDB seguro, sync/conflito, upload retomável e plano de contingência |
| CI / operação | PARCIAL | Não aplicável | CI lint/types/tests/SCA/build/E2E e worker simples | Migrations 001/002 | Health check | Baseline desta auditoria aprovado | CD, Docker/IaC, restore drill, carga, axe/leitor de tela e SLO |

## Resultado da Fase 0

TESTADO — auditoria e baseline técnico, sem nova funcionalidade de produto. Lint, typecheck, 15 unitários, 24 integrações, três E2E e build passaram. Banco: `integrity_check=ok`, zero violações de FK. `npm audit --omit=dev`: zero vulnerabilidades reportadas; não cobre todas as dependências de desenvolvimento nem substitui pentest.

Logs em `evolution-audit-logs/`. O E2E foi executado fora do sandbox, com banco temporário e encerramento automático normal no Windows. O servidor de desenvolvimento foi restaurado em localhost:3000; o worker anterior foi preservado. Dados reais não receberam fixtures.

## Próxima fase

Checkpoint da Fase 1: lint/typecheck/build aprovados, 74 testes unitários/integração e sete E2E aprovados. A migração local foi conferida, com backup consistente, integrity_check=ok e zero violações de FK. Ver relatório detalhado em `EVOLUTION_PHASE_1_REPORT.md`.

Fase 2 do **prompt de evolução**: evoluir o workspace da pauta, reutilizando a leitura e edição atuais. A criação da Fase 1 foi entregue; relatório em EVOLUTION_PHASE_1_REPORT.md. A numeração do PDF difere; seu planejamento é referência, enquanto a ordem operacional solicitada está no prompt. Não iniciar aprovação, Kanban, teleprompter ou rundown neste checkpoint.
