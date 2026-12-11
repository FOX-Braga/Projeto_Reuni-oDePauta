# API do núcleo local

Base `/api/v1`. Respostas privadas usam Cache-Control: no-store e X-Request-Id. Erros: `{ "error": { "code": "...", "message": "...", "requestId": "..." } }`. Sem stack trace no cliente.

Todas as mutações enviam `Content-Type: application/json` e `Origin` igual a APP_ORIGIN; a autenticação usa cookie HttpOnly. Mutações autenticadas exigem `Idempotency-Key` alfanumérica/UUID de 16–100 caracteres. Reusar a mesma chave com payload diferente retorna 409. Use a mesma chave ao repetir uma operação cujo resultado ficou desconhecido. Publicação crítica só é considerada concluída após confirmação do servidor.

| Endpoint | Comportamento |
|---|---|
| GET /auth/setup | Indica necessidade de provisionamento inicial |
| POST /auth/setup | Cria primeira conta administrativa; bloqueia após configuração |
| POST /auth/login | Cria sessão; resposta genérica para credenciais inválidas; limite por conta |
| POST /auth/logout | Revoga sessão atual |
| GET /auth/sessions | Lista somente sessões ativas da própria conta: id opaco, created_at, expires_at e current; não retorna tokens/hashes |
| DELETE /auth/sessions/{id} | Encerra sessão da própria conta; 404 para ID ausente ou de outra pessoa; limpa cookie quando encerra a atual |
| POST /auth/sessions/revoke-others | Encerra os outros acessos, preservando a sessão atual; retorna revoked |
| POST /auth/password | current_password, new_password e confirm_password; valida senha atual, altera hash e revoga os outros acessos |
| GET /me | Perfil autenticado |
| GET /people | Diretório limitado ao papel/editoria |
| POST /users | Administrador cria conta |
| PATCH /users/{id} | Administrador muda role/desk/active; revoga sessões |
| GET/POST /assignments | Lista/cria pauta |
| GET/PATCH /assignments/{id} | Detalhe/edição com version obrigatório |
| GET/POST /assignments/{id}/notes | Notas contextualizadas |
| GET/POST /stories | Lista/cria matéria |
| GET/PATCH /stories/{id} | Detalhe/edição com version; capabilities editable/transitions |
| POST /stories/{id}/transition | target, version, reason e scheduled_at quando aplicável |
| GET /stories/{id}/versions | Snapshots e responsáveis |
| POST /stories/{id}/restore | version a restaurar e base atual |
| GET/POST /sources | Fontes autorizadas/cadastro criptografado |
| GET/POST /tasks | Tarefas autorizadas/criação |
| PATCH /tasks/{id} | completed boolean |
| GET /notifications | Notificações do usuário |
| PATCH /notifications/{id ou all} | Marcar leitura |
| GET /audit/{entityId} | Atividade de pauta/matéria autorizada |
| GET /audit | Auditoria global somente admin/chief |
| GET /search?q= | Busca de pautas e matérias autorizadas |

Listas de pautas/matérias e auditoria global aceitam `offset`, limitado a 1.000.000, em lotes de 100. Pautas e matérias aceitam `q` de até 200 caracteres. Outras coleções são limitadas a 100; a interface ainda não oferece navegação entre páginas. Contagens do dashboard refletem o lote carregado, não totais globais acima desse limite.

Sessões são uma coleção própria, sem o limite de 100 das coleções editoriais. Os novos endpoints autenticados de segurança retornam 200 no sucesso; as mutações exigem Idempotency-Key e origem autorizada. As chaves de segurança são vinculadas também à sessão que fez a operação. Após encerrar a própria sessão, uma repetição recebe 401. Troca de senha recusa campos adicionais, confirmação divergente, senha igual à atual e nova senha fora de 12–128 caracteres com 422. Senha atual incorreta retorna 403; após oito falhas por conta, retorna 429 por até 15 minutos. A limitação é separada do login e persiste mesmo quando uma mutação falha. Senhas e tokens não entram nas respostas ou eventos de auditoria.

Health check público: GET `/api/health`; conteúdo público: GET `/noticias/{slug}`. Nenhum endpoint de upload, integração social, IA ou analytics foi criado. Os endpoints do PRD são referência de produto; transições deste núcleo são agrupadas em `/transition`, sem alegar compatibilidade completa com o contrato final.

## Navegação de Espelho e Teleprompter

GET `/rundowns/access` e GET `/teleprompter/access` retornam `{module,availability,capabilities:{"rundown.view":boolean,"teleprompter.view":boolean}}`. `availability` é `edition_list` para Espelho e `navigation_only` para Teleprompter. Exigem sessão de integrante jornalístico ativo: reporter/producer/editor/chief/freelancer/media/social/legal. Sem sessão/inativo: 401; perfil sem capability: 403 CAPABILITY_REQUIRED; flag de ambiente desligada: 404 FEATURE_DISABLED. Não consultam contatos, matérias ou pautas. Flags FEATURE_RUNDOWN_ENABLED/FEATURE_TELEPROMPTER_ENABLED são verdadeiras por padrão e alimentam a navegação e a API; false desativa a área. Criação/edição/estúdio/roteiros ainda não têm endpoints implementados.

GET `/rundowns` consulta a tabela real de edições, com as mesmas restrições de leitura e `Cache-Control: no-store`. Filtros opcionais combinados: `q` (título, programa ou nome do editor, até 200 caracteres; `%`, `_` e `\` literais), `from`/`to` (datas ISO inclusivas da edição), `program` (nome exato), `status` (DRAFT/PREPARING/READY/ON_AIR/FINISHED/ARCHIVED/CANCELLED), `editor_id` (UUID), `limit` (1–100, padrão 20) e `offset` (inteiro 0–1.000.000). Datas inválidas, período invertido e parâmetros desconhecidos retornam 422. API sem período consulta todas as datas; Hoje/Amanhã/Semana são convertidos pela interface para datas de America/Sao_Paulo. Semana: segunda a domingo.

Resposta: `{items,total,limit,offset,programs,editors}`. Items incluem id, name, program, edition_date, starts_at, ends_at, editor_id, editor_name, status, planned_duration_seconds, actual_duration_seconds, version e updated_at. `programs` são os nomes distintos e `editors` apenas `{id,name}` dos responsáveis presentes em edições, sem depender do diretório `/people`. Opções independem dos filtros atuais. Ordenação: data, início, ID. Contagem/página/opções vêm da mesma transação. Durações são segundos inteiros; atual `null` significa execução não iniciada, diferente de zero. Não há motor de soma de blocos/itens nesta etapa. Notas, contatos, e-mails e conteúdos vinculados não são retornados. `/rundowns/:id` e POST `/rundowns` continuam indisponíveis nesta etapa (404).

## Pautas — contrato de criação

POST `/assignments` mantém os obrigatórios `title` (5–200), `briefing` (10–10.000), `desk`, `priority`, `assignee_id`, `editor_id` e `deadline` (ISO com timezone, futuro). Prioridades: low, normal, high, urgent, breaking.

Campos opcionais: `content_type` (news/interview/reportage/service/analysis/column/video/audio/podcast/live/breaking/script/other; default news), `producer_id` (UUID ou null), `reporter_ids` (UUIDs únicos, até 20), `planned_at`/`embargo` (ISO com timezone ou null), `event` (até 500), `location` (300), `link` (HTTP(S), 2.000), `accreditation`, `questions`, `planned_sources`, `context`, `risk`, `observations` (10.000 cada), `sensitive` (boolean), `tags` (500), `deliverables` (até 30 textos de 1–200) e `checklist` (até 50 objetos `{text,completed}`, texto de 1–300; completed default false). Arrays/textos opcionais usam defaults vazios. Datas opcionais preenchidas na criação também exigem futuro.

Responsável: reporter/producer/editor/chief/freelancer. Editor: editor/chief. Produtor: producer/chief. Repórteres: reporter/freelancer. Todos devem estar ativos e na editoria, exceto chief. O criador deve poder criar pautas e atuar na editoria; não editores atribuem a responsabilidade principal a si. A equipe ganha leitura contextual, com notificações únicas por destinatário. Editar permanece reservado ao responsável principal ou editor autorizado.

GET retorna os campos em formato plano, mais nomes da equipe, ID, criador, timestamps, status e version. PATCH aceita campos omitidos preservando seus valores, mas exige `version`; 409 impede sobrescrita concorrente. Datas históricas sem alteração são preservadas; novas datas passadas são recusadas. Checklist mantém seus estados ao editar o texto dos demais campos. Arquivamento exige motivo.

Erros 422 incluem `error.fields` com campo → mensagem, além do contrato anterior. O cliente permite chave de idempotência fornecida pelo formulário. Após resultado desconhecido, o formulário bloqueia alterações no payload e reenvia a mesma operação; cache, criação, auditoria e notificações compartilham a transação.

A equivalência de hosts loopback na mesma porta/protocolo é limitada a NODE_ENV=development; produção mantém a comparação exata com APP_ORIGIN. Não autoriza origens externas.
