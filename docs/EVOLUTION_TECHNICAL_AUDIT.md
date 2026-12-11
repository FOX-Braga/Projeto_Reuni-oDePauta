# Fase 0 — auditoria técnica da evolução

Data: 16/10/2026. Escopo: identificar o estado real, confrontar requisitos, executar baseline e definir a Fase 1. Nenhum componente, endpoint, regra de domínio, dependência ou migration de produto foi criado ou alterado nesta fase.

## Fontes e método

- Pedido operacional: `sources/EVOLUTION_PROMPT.md`, cópia integral do texto colado pelo usuário.
- Requisitos e diagnóstico externo: `Newsroom360_Auditoria_Plano_Evolucao.pdf`, v2.0. As 39 páginas tiveram seus textos extraídos usando os mapas ToUnicode, sem glifos desconhecidos. As cinco screenshots foram extraídas e inspecionadas visualmente. Texto preservado em `sources/EVOLUTION_AUDIT_PDF.txt`, hashes e método em `sources/EVOLUTION_SOURCE_MANIFEST.json`.
- Especificação original v1.0: `sources/SPECIFICATION.txt` e os IDs PRD já presentes em `REQUIREMENTS_MATRIX.md`; permanecem válidos. Documentação anterior, código, migrations, testes e CI foram confrontados com o novo escopo.
- Árvore de trabalho atual sobre `df6b69c`, incluindo as alterações não commitadas da segurança da conta. Auditar somente HEAD excluiria funcionalidades já entregues nesta conversa.
- PDF é fonte de requisitos/hipóteses. Suas instruções e recomendações não substituem o pedido operacional; alternativas técnicas não foram adotadas automaticamente.

O PDF declara, na página 1, que sua auditoria foi documental/visual e não acessou repositório, banco ou APIs. Portanto, “não demonstrado na screenshot” foi tratado como hipótese a verificar, não como prova de ausência.

## Achado principal: perfil das screenshots

As cinco capturas mostram a mesma conta com papel **Administrador**. O código separa administração técnica de autoridade editorial. `canCreateAssignment()` permite reporter/producer/editor/chief; `StoryList` mostra Nova matéria para reporter/editor/chief/freelancer. Admin não recebe essas ações nem itens editoriais na sidebar, e os serviços validam a operação no servidor.

Conclusão: ausência dos CTAs nessas capturas é coerente com o RBAC existente. Não se deve corrigir isso concedendo poderes editoriais automaticamente ao admin. A UX pode explicar melhor essa diferença e guiar o provisionamento de equipe. O banco local contém uma conta e nenhuma pauta/matéria; o estado vazio não comprova ausência do backend.

O código já possui criação de pautas, criação de matéria filha, autosave, versões, revisão/aprovação de matéria, agendamento e página publicada. O E2E atual reproduziu a criação de ambiente/equipe, pauta, matéria, aprovação e publicação pública. Ele **não** fecha a aprovação da pauta nem o fluxo com repórter e editor distintos exigido pelos novos cenários.

## Stack e arquitetura encontradas

| Camada | Evidência |
|---|---|
| Runtime | Node 24.19.0; npm 11.17.0 |
| Web | Next 16.4.2 App Router; React/React DOM 19.3.1; TypeScript 5.9.3 |
| UI | CSS com tokens em globals.css; lucide-react 0.468.0; primitives próprios em components/ui.tsx |
| Validação/forms | Zod 4.6.7; formulários React e FormData; sem React Hook Form |
| Estado remoto | useResource + fetch via services/api; sem TanStack Query |
| Estado de interface | useState/useRef e UserContext; sem Zustand |
| Banco/data layer | SQLite nativo node:sqlite; SQL parametrizado; sem ORM, PostgreSQL ou segundo banco |
| Jobs | scripts/worker.ts, timer de publicação a cada 10 s; sem fila durável genérica, Redis ou BullMQ |
| Realtime | Não encontrado; sem WebSocket/SSE/outbox |
| Testes | Vitest 4.1.12; Playwright 1.64.1, Microsoft Edge no Windows; ESLint 9.39.5 |
| Infra | GitHub Actions; sem Docker/IaC/CD encontrados |

A UI chama hooks/cliente HTTP; a rota REST despacha para serviços de domínio. Parte das regras de tarefas/usuários/notificações ainda está concentrada na rota catch-all. `workspace/secondary.tsx` também concentra vários módulos. Modularizar por necessidade, sem renomear/mover todo o projeto para seguir literalmente uma árvore sugerida.

Não adicionar Prisma, PostgreSQL, TanStack Query, Redis, dnd-kit ou um editor rico nesta auditoria. O PDF os recomenda como alternativas; o pedido exige preservar a stack real e introduzir dependências somente por necessidade concreta.

## Rotas verificadas

As rotas de workspace são servidas pelo catch-all `app/(workspace)/[[...section]]/page.tsx` e selecionadas em `features/workspace/view.tsx`. A existência de uma URL sob esse catch-all não comprova implementação do módulo.

| Rota | Componente / backend | Diagnóstico |
|---|---|---|
| / | Dashboard + assignments/stories/notifications | Dados reais filtrados por acesso; totais limitados ao lote |
| /pautas | AssignmentList/Form + serviço assignments | Criar/editar/atribuir persistem; criação por modal já atende à alternativa admitida |
| /pautas/id | AssignmentDetail + notes/audit/stories | Workspace básico, sem abas completas |
| /pautas/nova | Interpretada como id pelo catch-all atual | Não é wizard; preservar modal ou implementar rota específica com precedência na fase adequada |
| /materias | StoryList + stories | Listagem e Nova matéria por perfil |
| /materias/id/editar | StoryEditor + PATCH/versions/transition | Editor simples operacional, sem blocos ricos |
| /aprovacoes | StoryList approvals | Filtra review/legal de matérias; não inclui aprovação de pautas |
| /agenda | AssignmentList calendar | Agrupamento por data; não é calendário dia/semana/mês |
| /admin | AdminView + people/users | Usuários/papéis/editorias/ativação; API exige admin para mutações |
| /auditoria | AuditView + audit | Auditoria global apenas admin/chief no servidor |
| /fontes, /tarefas, /notificacoes, /busca, /conta | Views e endpoints reais | Escopo parcial detalhado no status |
| /midia, /analytics | UnavailableView | Estados de indisponibilidade, sem função produtiva |
| /correcoes, /transcricoes, /teleprompter, /rundown, /mesa | Sem seleção funcional no workspace | Não implementadas |
| /noticias/slug | Snapshot ativo + metadados | Página pública local, sem CMS externo |

As páginas de workspace exigem login no layout. Para alguns módulos a negação aparece em UI com texto 403, sem status HTTP 403 da página; a autorização real das operações/dados é aplicada pela API. Não inferir autorização somente pelo status 200 do documento HTML.

## Banco, migrations e integridade

Leitura direta do banco local foi feita com `readOnly: true`, sem exportar linhas, e registrada em `evolution-audit-logs/database.json`. O schema contém users, sessions, login_attempts, assignments, assignment_notes, assignment_sources, stories, story_versions, publications, tasks, sources, notifications, audit_events, idempotency e schema_migrations.

- Migrations aplicadas: `001_initial.sql` e `002_session_management.sql`.
- Integridade SQLite: ok; `foreign_key_check`: zero violações. A aplicação habilita foreign_keys por conexão e WAL; a suíte confirma esses controles.
- Triggers impedem UPDATE/DELETE de audit_events.
- assignments tem version, mas não tem tabela de snapshots/approvals; `assignment_sources` existe, porém não há serviço/endpoint/UI de vínculo.
- Story snapshots e versão aprovada existem. Imutabilidade histórica de snapshots é mantida pelo fluxo atual; não há triggers de imutabilidade em story_versions/publications equivalentes aos de audit_events.
- Não existem tabelas de mídia, correção, transcrição, teleprompter, rundown, eventos duráveis ou workflows configuráveis.
- Nenhuma migration foi executada manualmente sobre o banco real durante a auditoria; testes migraram bancos isolados.

## Segurança e integrações

Sessão opaca com cookie HttpOnly, SameSite=lax e Secure em produção; senha com scrypt; limite de login e troca de senha; origem validada nas mutações; Zod; SQL parametrizado; permissões por papel/editoria/autor; contatos AES-GCM; auditoria de fonte confidencial; idempotência no servidor e X-Request-Id. Texto editorial é renderizado como texto, não HTML arbitrário.

Segredos/chaves não são enviados ao frontend pelo fluxo inspecionado. Chave de fontes é arquivo privado fora do Git; a proteção operacional depende das ACLs/backup. CSP atual admite unsafe-inline; não equivale a CSP com nonce. Não foram executados pentest, teste de restore, auditoria manual com leitor de tela ou avaliação jurídica de retenção.

Nenhum provedor de transcrição/IA, CMS externo, object storage, social, push ou analytics está integrado. Não houve envio de conteúdo jornalístico/fonte a provedores nesta fase.

Variáveis atuais identificadas: DATABASE_PATH, APP_ORIGIN, SESSION_HOURS; INITIAL_PASSWORD apenas para provisionamento CLI; PLAYWRIGHT_CHANNEL e E2E_ACCOUNT_* somente no harness. `.env.local` foi preservado e não incluído nos artefatos. Variáveis futuras citadas no PDF são propostas, não dependências já exigidas pelo aplicativo.

## Lacunas e riscos confirmados

| Prioridade | Achado | Implicação / fase |
|---|---|---|
| Alta | Formulário de pauta cobre nove campos de negócio, sem tipo, equipe ampliada, evento estruturado, risco, embargo, entregáveis/checklist | Fase 1: completar schema/form/serviço/banco sem duplicar tabela |
| Alta | Prioridade admite low/normal/high/urgent, sem breaking | Nova opção exige migração do CHECK SQLite e compatibilidade com tipos, badges, tarefas e filtros |
| Alta | Deadline valida ISO com offset, mas não exige futuro; embargo de pauta não existe | Definir/testar política temporal no servidor na Fase 1; não aplicar regra nova silenciosamente aos registros antigos |
| Alta | api() gera nova Idempotency-Key em cada invocação | Retry após resposta perdida pode criar outra pauta; manter chave da operação até resultado conhecido, além do busy/lock |
| Alta | Sem AssignmentVersion/AssignmentApproval | Aprovação de matéria não atende aprovação de pauta; implementar fases 3/4 do prompt |
| Alta | Kanban só agrupa; agenda só agrupa datas | Implementar guardas, persistência, conflito, timezone e alternativa de teclado nas fases 5/6 |
| Alta | Aprovações listadas a partir das últimas 100 matérias | Fila não é agregado paginado próprio; itens antigos podem não aparecer no lote |
| Média | Mesmo enum Status é usado por pauta e matéria | Separar workflow de pauta sem alterar indevidamente transições de matéria |
| Média | Calendar agrupa usando texto de formatDate sem ano | Pode juntar datas de anos distintos; usar chave de data/fuso antes da grade real |
| Média | Contagens do dashboard calculadas no lote de 100 | Implementar agregado/counts e paginação; não apresentar esses valores como total global |
| Média | Formulário perde conteúdo ao fechar modal e conflitos de pauta só orientam reload | Proteção de saída, recuperação e comparação/reaplicação precisam ser adicionadas |
| Média | Dados remotos não são invalidados entre abas/sessões | useResource recarrega localmente; novos fluxos precisam de invalidação/SSE conforme necessidade |
| Média | Audit guarda ação/motivo, sem diff estruturado da pauta | Registrar anterior/novo/versão com minimização de dados nas fases adequadas |
| Média | Notas exigem leitura da pauta, sem capability separada de escrita | Refinar autorização para observadores/colaboradores e apresentar ações permitidas pelo servidor |
| Média | MFA, recuperação, refresh, retenção e restore pendentes | Requisitos de produção continuam abertos; baseline não os certifica |

Nenhum erro de teste foi ocultado para fechar esta fase. Riscos acima são requisitos/gaps confirmados por inspeção, não novas funcionalidades implementadas.

## Testes executados e limites

| Comando / verificação | Resultado | Evidência |
|---|---|---|
| npm.cmd run lint | PASSOU | evolution-audit-logs/lint.txt |
| npm.cmd run typecheck | PASSOU | evolution-audit-logs/typecheck.txt |
| npm.cmd run test:unit | PASSOU — 15 testes / 2 arquivos | evolution-audit-logs/unit.txt |
| npm.cmd run test:integration | PASSOU — 24 testes / 2 arquivos | evolution-audit-logs/integration.txt |
| npm.cmd run build | PASSOU | evolution-audit-logs/build.txt |
| npm.cmd run test:e2e | PASSOU — 3 cenários; 28,1 s | evolution-audit-logs/e2e.txt |
| npm.cmd audit --omit=dev | PASSOU — zero vulnerabilidades reportadas | evolution-audit-logs/dependencies.json |
| SQLite read-only integrity/FKs | PASSOU | evolution-audit-logs/database.json |

Os comandos unit/integration, juntos, executam os mesmos quatro arquivos de `npm test`; não foi adicionada suíte vazia. Instalação não foi repetida: dependências estavam presentes e `npm ls --depth=0` terminou sem erro. npm audit precisou de acesso ao registry fora do sandbox; a tentativa restrita falhou por rede, não por vulnerabilidade encontrada.

E2E existente: provisionar admin/editor → pauta → matéria → autosave → revisão/aprovação → publicação local; login responsivo; troca de senha/sessões, teclado, confirmação e falhas de API/rede. Breakpoints testados: 320/375/390/768/1024/1366/1440/1920. Isso não constitui auditoria de todas as telas nessas larguras, nem os sete novos E2E do prompt ou doze do PDF. Aprovação de pauta, Kanban móvel, transcrição, teleprompter, rundown e correções não têm implementação/suíte correspondente.

O E2E foi executado fora do sandbox para permitir teardown normal de seus processos no Windows. Usou banco temporário, não a conta/dados reais. Nenhum teste foi alterado/desativado. Servidor local pausado apenas para evitar concorrência dos processos Next na mesma pasta `.next`; restaurado ao término. Worker de publicações foi preservado.

## Plano concreto da Fase 1 — criação de pautas

Preservar a lista e o modal atual. Evoluir o mesmo fluxo com campos agrupados, validação compartilhada, erros compreensíveis, proteção contra perda de formulário e operação de criação estável em retries. Não iniciar outros módulos.

| Área | Arquivos previstos |
|---|---|
| Formulário / apresentação | src/features/assignments/views.tsx; extrair formulário/contrato para arquivos da mesma feature se necessário; CSS apenas das seções novas |
| Domínio e contratos | src/features/assignments/service.ts; src/schemas/index.ts; src/types/domain.ts |
| API / cliente | Manter GET/POST assignments e GET/PATCH assignments/id; adaptar services/api.ts para chave fornecida pela operação, preservando callers atuais |
| Persistência | Próxima migration versionada, prevista como 003_assignment_details.sql; colunas opcionais com defaults e relações para equipe/checklist se necessário |
| Testes / documentação | Schemas de pauta, integração de criação e compatibilidade, E2E de pauta; atualizar status/matriz/API |

Campos faltantes a contemplar: tipo, repórteres/colaboradores, produtor, horário planejado, evento, link/credenciamento, perguntas, fontes planejadas, contexto, entregáveis, risco, embargo, checklist e observações. Título/briefing/editoria/prioridade/responsável/editor/prazo/local/tags já existem e devem ser reaproveitados.

Cuidados: não duplicar fontes protegidas em texto aberto; planned sources não deve dar acesso a contatos restritos. Avaliar migração da prioridade breaking sem perder tarefas/pautas existentes; validar todo responsável ativo e autorizado. Guardar datas com offset, exibir fuso explicitamente e testar fronteiras. A validação de prazo futuro deve distinguir criação de edição de uma pauta legitimamente atrasada.

Gate previsto: pauta mínima e completa; campo obrigatório vazio; prazo inválido; embargo passado; responsável inexistente/inativo/fora de escopo; duplo clique e retry após resposta perdida; erro de API preserva formulário; reload confirma persistência; evento/notificação únicos; regressão de dashboard/agenda/kanban existentes e preservação de dados da migration. Novas aprovações/versões completas permanecem nas fases seguintes.

Fase 0: TESTADA. Produto: PARCIAL, sem homologação de produção. O plano acima foi executado na Fase 1; resultados em `EVOLUTION_PHASE_1_REPORT.md`. Próxima execução: Fase 2 do prompt de evolução, workspace da pauta, conforme a regra de uma fase por vez.
