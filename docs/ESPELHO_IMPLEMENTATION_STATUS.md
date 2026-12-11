# Estado de implementação — Espelho do Jornal

Etapa 0, 16/10/2026. Pedido: sources/ESPELHO_IMPLEMENTATION_PROMPT.md; adendo: sources/ESPELHO_ADENDO_PDF.txt. Relatório e matriz de impacto: ESPELHO_TECHNICAL_AUDIT.md. A aplicação atual foi preservada, inclusive alterações não commitadas e os dados locais de teste.

Atualização de 17/10/2026: abas e acesso dos oito perfis jornalísticos existentes entregues. As páginas mostram preparação do módulo; o domínio operacional não foi implementado. Relatório: ESPELHO_STAGE_1_REPORT.md. Etapa 1 integral ainda PARCIAL pelas categorias novas ausentes.

Continuação de 18/10/2026: página principal agora consulta edições reais, com filtros, busca e paginação. Modelo mínimo criado na migration 004 e GET rundowns disponível. Ações de criar/abrir/operar/duplicar/imprimir/exportar permanecem desabilitadas, reservadas às respectivas etapas. Teleprompter permanece em preparação. Relatório vigente: ESPELHO_STAGE_2_REPORT.md; o parágrafo anterior é o checkpoint histórico da navegação.

Estados aceitos: NÃO INICIADO, PARCIAL, IMPLEMENTADO, TESTADO, APROVADO e BLOQUEADO. PARCIAL nas integrações indica infraestrutura anterior reutilizável, não uma integração de Espelho funcional. TESTADO limita-se ao cenário comprovado. Nenhum módulo recebe APROVADO nesta auditoria.

| Requisito | Status | Frontend | Backend | Banco | API | Teste | Observação |
|---|---|---|---|---|---|---|---|
| 0 — Auditoria e baseline | TESTADO | Shell/rotas/componentes inventariados | Auth/guards/serviços inspecionados | Schema read-only, íntegro | Contratos/limites inspecionados | 28 unit + 50 integração + 7 E2E; lint/types/build | Relatório ESPELHO_TECHNICAL_AUDIT.md; nenhum código funcional novo |
| 1 — Sidebar e acesso de toda equipe | PARCIAL | Abas Espelho e Teleprompter após Agenda; rotas no shell atual | broadcastCapabilities e getBroadcastAccess para os oito roles jornalísticos atuais | Sem mudanças; categorias novas ainda ausentes | GET rundowns/access e teleprompter/access | Integração dos dez roles atuais; E2E dos links/URLs diretas/reload/403/mobile/teclado | Navegação existente testada; Journalist/Presenter e demais funções novas continuam pendentes |
| 2 — Página principal/listagem | PARCIAL | /espelho com cards, filtros, busca, paginação e URL persistida | Consulta real e autorização da equipe atual | rundowns, migration 004, constraints/FKs/índices | GET rundowns com total/página/opções; access informa edition_list | 0/1/20/100, filtros, busca, paginação, loading/erro/rede/retry, permissões e oito larguras | Listagem implementada; ações das etapas 3/8/20/21 e posteriores ainda desabilitadas; resultados finais no relatório da etapa |
| 3 — Criar edição | NÃO INICIADO | Sem formulário | Sem validação/serviço | Sem edição/versão inicial | Sem POST rundowns | Planejado: obrigatório vazio, data/horário inválidos, persistência/reload, duplo clique/replay | Programa/data/início/fim/editor/produtor/apresentadores/observações/template; ID/criador/hora/audit |
| 4 — Blocos | NÃO INICIADO | Sem expandir/recolher/CRUD/mover/duplicar | Sem domínio de bloco | Sem RundownBlock/posição/versão | Sem recursos de bloco | Planejado: criar/editar/mover/duplicar; exclusão confirmada preserva itens | Nome/ordem/descrição/duração/cor não exclusiva; sem cascata de itens |
| 5 — Itens | NÃO INICIADO | Sem linha/card/drawer/ações | Sem domínio de item | Sem RundownItem/vínculos | Sem recursos de item | Planejado: tipos/campos/limites/ações/reload/permissões | 23 tipos e todos os campos do pedido arquivados em sources/ESPELHO_IMPLEMENTATION_PROMPT.md |
| 6 — Drag-and-drop | NÃO INICIADO | Sem drag/mover por teclado | Sem transação/position key do Espelho | Sem ordem persistida | Sem move/reorder | Planejado: item 3 A→posição 1 B, reload, segundo cliente, rollback de recusa | Preview não é estado confirmado; incluir reordenar blocos e alternativa acessível |
| 7 — Motor de tempo | NÃO INICIADO | useNow atualiza por minuto; não é estúdio | Sem cálculos de duração/over-under | Sem timestamps/durações de programa | Sem agregado temporal | Planejado: 1:30+2:00+0:45=4:15; zero/segundos/horas/alteração/remoção/reordenação | Somas servidor/compartilhadas, não strings; planned/actual/remaining/over-under e término |
| 8 — Status e execução | NÃO INICIADO | Sem /espelho/id/execucao | Sem transições/unicidade no ar | Sem sessão operacional | Sem start/complete/skip/finish | Planejado: estados válidos/inválidos, um NO_AR por saída, tempos persistidos, avanço ao próximo | Separar edição/item de Status de matéria; relógio/conexão/current/next/seguintes |
| 9 — Modo Estúdio | NÃO INICIADO | Sem tela de estúdio/atalhos | Sem operação autoritativa | Sem snapshot/sessão | Sem ações de estúdio | Planejado: legibilidade/foco/teclado, current/next, relógio e atualização sem refresh | NO_AR com título/retranca/apresentador/tipo/tempo/resumo; botões grandes |
| 10 — Integração com pautas | PARCIAL | Pautas existentes; sem seletor/vínculo no Espelho | get/listAssignment e guards reutilizáveis | assignments existe; RundownLink não | GET assignments existente | Planejado: buscar título/data/editoria/responsável, vincular/abrir, negar referência não autorizada | Base existe; integração ainda não. Não copiar briefing inteiro nem fonte confidencial |
| 11 — Integração com matérias | PARCIAL | Editor/versões existentes; sem vínculo/comparação no Espelho | Story/versions e autorização existentes | story_versions existe; referência de item não | GET stories/id/versions existente | Planejado: v7 fixa, origem v8 gera alerta, comparar/atualizar/manter explícitos | Título/autor/status/versão; não trocar texto em uso silenciosamente |
| 12 — Teleprompter | PARCIAL | Aba e rota de navegação em preparação; sem player/scripts | Apenas leitura de disponibilidade/capability | Sem script/version/session | GET teleprompter/access; sem endpoints operacionais | E2E abre aba para oito perfis atuais; apresentação/snapshot continuam planejados | Navegação não certifica integração de apresentação do item |
| 13 — Mídia | NÃO INICIADO | /midia mostra indisponibilidade | Sem upload/storage/processamento/direitos | Sem asset/variant | Sem endpoints de mídia | Planejado: selecionar asset, existência/duração/crédito/rightsStatus e OK/faltando/processando/erro | VT/vídeo/áudio/sonora/imagem/cartela/documento; biblioteca ainda ausente |
| 14 — Transcrição | NÃO INICIADO | Sem transcrição/trechos | Sem pipeline/provider/revisão | Sem transcript/segment | Sem endpoints | Planejado: abrir/selecionar trecho, sonora/citação/nota/texto com timestamps/sourceMediaId | Provider/infra não configurados; não fingir integração pronta |
| 15 — Breaking ao vivo | NÃO INICIADO | Breaking existe como prioridade de pauta, sem botão operacional | Sem inserção/reordenação ao vivo | Sem item/evento de breaking | Sem breaking | Planejado: próximo/após atual/posição específica, dois clientes, autoria/hora/antes/depois | Título/texto/fonte/responsável/duração; confirmação e capability durante ON_AIR |
| 16 — Realtime | NÃO INICIADO | Sem EventSource/WS | Sem canal/outbox/replay | Sem eventos/sequence | Sem streaming | Planejado: clientes A/B/C, move/tempo/status, reconnect/Last-Event-ID e deduplicação | Worker de publicação não oferece broadcast; SSE/WS deve ser introduzido de forma coesa |
| 17 — Concorrência | PARCIAL | Pautas/matérias mostram 409; Espelho ausente | Padrão version/transaction existente | Sem versões do Espelho | Padrão 409 existente | Planejado: A move/B edita/C muda status; nenhuma perda silenciosa, comparar/recarregar | Base reutilizável; não certifica reordenação/item/estúdio |
| 18 — Permissões/capabilities | PARCIAL | Sidebar usa capability/flag para os perfis jornalísticos atuais | rundown.view/teleprompter.view derivados de role e active; sem ações sensíveis | Sem membership/capabilities persistidas | 401/403/404 nos endpoints de acesso | 14 casos novos de integração; E2E de todos os dez roles atuais | Novas funções, workspace e capabilities de mutação permanecem pendentes |
| 19 — Auditoria/histórico | PARCIAL | Auditoria global/contextual existentes | audit()/notify() disponíveis | audit_events imutável; sem snapshots de rundown | audit/id hoje reconhece pauta/matéria | Planejado: eventos de todas as ações, ator/hora/antes/depois/versão/motivo e histórico imutável | Não colocar conteúdo sensível integral nos eventos; snapshots READY/ON_AIR e restore com nova versão |
| 20 — Impressão/PDF | NÃO INICIADO | Sem print/PDF de Espelho | Sem export autorizado | Sem snapshot exportável | Sem export | Planejado: versão/timestamp/blocos/ordem/retranca/tipo/responsável/duração/notas; sem App Shell | Contingência física e permissão; export CSV/JSON opcional do PDF não foi antecipado |
| 21 — Duplicar anterior | NÃO INICIADO | Sem diálogo/opções | Sem duplicação | Sem sourceRundownId | Sem duplicate | Planejado: quinta→sexta, estrutura/ordem preservadas, itens opcionais, resets e auditoria | Não copiar NO_AR/actualDuration/logs/timestamps/sessão; alertar origem expirada |
| 22 — Templates | NÃO INICIADO | Sem Modelos | Sem aplicação/gestão autorizada | Sem template/version | Sem templates | Planejado: modelos padrão/manhã/almoço/noite/plantão/especial/personalizado, nova edição independente | Não carregar vínculos acidentais a conteúdos; item fixo só explícito |
| 23 — Mobile/tablet/acessibilidade | PARCIAL | Shell/primitives responsivos; Espelho ausente | Sem ações acessíveis do módulo | Não aplicável isoladamente | Não aplicável isoladamente | Planejado: oito larguras, cards, texto/current/next/vínculos, mover sem mouse, foco/status textual | Baseline cobre telas existentes, não WCAG integral nem estúdio |
| 24 — Offline/instabilidade | PARCIAL | Aviso de rede; sem snapshot de rundown | Sem reconciliação/replay | Sem último checkpoint de edição | Sem sincronização de módulo | Planejado: último snapshot legível, última sync HH:MM:SS, crítica sem falso sucesso, reconectar sem duplicar | Não exigir redesenho global de useResource; separar estado de conexão e dados carregados |
| 25 — Modelo de dados | PARCIAL | Não aplicável | node:sqlite/migrate/transaction reutilizados | Migration 004 cria rundowns para leitura; sem blocos/itens/sessões | GET da listagem real | Constraints, FKs e reaplicação verificadas; modelo operacional e isolamento ainda pendentes | Modelo mínimo antecede a criação, sem novo banco; não certifica unicidade NO_AR nem multiworkspace |
| 26 — APIs/contratos | PARCIAL | api() existente reutilizado na listagem | Dois endpoints de acesso e listagem paginada validada/autorizada | rundowns com leitura transacional | GET rundowns/access, teleprompter/access e rundowns | Sessão/roles/flags/no-store/422/contratos; POST e detalhes ainda 404 | Recursos de criação/itens/estúdio/streaming seguem planejados |
| 27 — QA de acesso | PARCIAL | Link e páginas iniciais de Espelho/Teleprompter testados | Leitura permitida aos oito perfis atuais; admin/executive recusados | Roles existentes preservados; jornalista/apresentador ainda ausentes | 200/401/403/404 conforme sessão/capability/flag | E2E login dos dez roles atuais, links/URL direta/reload; integração de inativo e flags | Abertura de edição/blocos/itens/execução e categorias novas ainda não testáveis |
| 28 — E2E completo | NÃO INICIADO | Fluxo do Espelho ausente | Domínio/canal/teleprompter ausentes | Sem edição/blocos/itens/sessão | Sem recursos | Planejado: produtor cria 3 blocos/10 itens, repórter lê, editor move, realtime, apresentador lê TP, inicia/conclui/avança/breaking/finaliza | Sem refresh manual; duração final/histórico preservados |
| 29 — QA de concorrência | NÃO INICIADO | Sem três clientes de Espelho | Sem operações concorrentes | Sem sequence/version do módulo | Sem ações | Planejado: A move, B edita, C marca status; conflito explícito/reconciliação | Testes atuais de versões de pauta/matéria não comprovam este cenário |
| 30 — Regressão após implementar | PARCIAL | Telas atuais verificadas no baseline | Serviços atuais testados | Banco local íntegro; E2E isolado | Contratos atuais testados | Baseline: sete E2E/78 unit+integração; repetir áreas afetadas a cada etapa | Mídia/transcrição/teleprompter ausentes não podem ser declarados operacionais por regressão |
| 31 — QA geral/segurança/a11y/carga | PARCIAL | Base com teclado/responsividade testados em cenários existentes | Segurança coberta parcialmente por testes atuais | Migrações/FKs/audit atuais testados | CSRF/RBAC/409/idempotência atuais testados | Lint/types/build/28 unit/50 integração/7 E2E passaram; QA do Espelho ainda planejado | Sem scripts específicos de pentest/axe/carga; não inventar gates de sucesso |

## Testes específicos do adendo

Os 20 IDs abaixo foram inventariados e não implementados/executados nesta etapa. Não são os sete cenários E2E existentes do projeto.

| ID | Aceite resumido | Etapa do pedido atual | Status |
|---|---|---|---|
| ESP-UNIT-01 | Somar durações; zero, pulados e blocos vazios | 7 | NÃO INICIADO |
| ESP-UNIT-02 | Over/under: sinal, valor e arredondamento | 7 | NÃO INICIADO |
| ESP-UNIT-03 | Bloquear transição inválida | 8/18 | NÃO INICIADO |
| ESP-UNIT-04 | Position key estável | 6/17 | NÃO INICIADO |
| ESP-INT-01 | Criar edição e audit event | 3/19 | NÃO INICIADO |
| ESP-INT-02 | Vincular StoryVersion autorizada | 11/18 | NÃO INICIADO |
| ESP-INT-03 | Mover com transaction/version sem perda | 6/17 | NÃO INICIADO |
| ESP-INT-04 | Concluir com actualDuration e evento | 7/8/16 | NÃO INICIADO |
| ESP-E2E-01 | Edição→blocos→itens→READY | 3–8/28 | NÃO INICIADO |
| ESP-E2E-02 | Dois clientes reordenam; conflito/reconciliação | 6/16/17/29 | NÃO INICIADO |
| ESP-E2E-03 | READY→ON_AIR→itens→FINISHED | 8/9/28 | NÃO INICIADO |
| ESP-E2E-04 | Teleprompter mantém versão/snapshot em uso | 11/12 | NÃO INICIADO |
| ESP-E2E-05 | Breaking reflete em segundo cliente | 15/16 | NÃO INICIADO |
| ESP-E2E-06 | Perda de rede conserva snapshot; reconnect não duplica | 16/24 | NÃO INICIADO |
| ESP-E2E-07 | Sem rundown.edit recebe 403 na API de mutação | 18/27 | NÃO INICIADO |
| ESP-E2E-08 | Duplicar ontem reseta status/actual/timestamps | 21 | NÃO INICIADO |
| ESP-E2E-09 | PDF corresponde à ordem/versão/timestamp do snapshot | 20 | NÃO INICIADO |
| ESP-A11Y-01 | Mover sem mouse por teclado/menu | 6/23 | NÃO INICIADO |
| ESP-SEC-01 | IDOR entre workspaces | 18/25/31 | NÃO INICIADO |
| ESP-REG-01 | Regressão dos módulos relacionados | 30/31 | NÃO INICIADO |

## Regras transversais que não podem ser perdidas

- Leitura de todo o Espelho para todos os membros jornalísticos ativos, incluindo social, mídia, jurídico editorial e colaboradores autorizados; preservar restrições de ações sensíveis e de conteúdos vinculados. Os perfis Journalist/Presenter ainda não existem e precisam de representação real.
- Ordem, duração e estado autoritativos no servidor; versão/transação/idempotência; eventos somente de mudanças confirmadas; operação offline nunca simula sucesso.
- Snapshot estável de StoryVersion/ScriptVersion no ar; nova versão exige comparação/adoção explícita. Não alterar o conteúdo original pelo Espelho.
- Datas com fuso e ano; durações numéricas não negativas, soma 4:15 do exemplo, actual congelado ao concluir e correção auditada com motivo.
- Apagar bloco não apaga seus itens. Duplicar edição/template não leva tempos/status/sessões do ar nem referências expiradas silenciosamente.
- Exportação com versão/timestamp e conteúdo autorizado; histórico imutável; notificações e busca/agenda/dashboard devem integrar dados reais.
- Estado vazio/loading/erro/offline/conflito/sucesso e confirmação de ações; leitura em celular/tablet, alternativa ao drag por teclado, foco previsível e status textual.
- Nenhuma dependência, ORM, banco, microserviço ou nova identidade visual foi introduzida. Bibliotecas sugeridas dependem de avaliação na etapa pertinente.
- A ordem 0–31 é operacional; modelos/contratos mínimos são dependências técnicas do CRUD e serão implementados junto de sua etapa, sem postergar persistência real até 25/26.

## Checkpoint

PASSOU: lint, typecheck, 28 testes unitários, 50 integrações, sete E2E e build, antes de qualquer documentação nova. Banco íntegro e sem violações de FK. Evidências em espelho-audit-logs/.

FALHOU: nenhum gate do baseline. Continuam pendentes todos os testes do Espelho, segurança/a11y/carga específicas e integrações ausentes; não foram certificados por testes de outros módulos.

O checkpoint acima é o baseline da Etapa 0. Continuação de 17/10/2026: navegação/acesso existentes testados, com lint/typecheck/build, 28 unitários, 64 integrações e nove E2E aprovados. Nenhuma migration nova. Pendências: funções novas exigidas na Etapa 1 e evolução da página principal para dados/ações reais nas etapas seguintes. O Teleprompter operacional permanece pendente.

Checkpoint de 18/10/2026, Etapa 2: listagem real entregue; lint/typecheck/build, 32 unitários e 83 integrações passaram com código 0. Dez cenários E2E passaram nas asserções (incluindo 0/1/20/100/filtros/paginação/offline/oito larguras), mas o processo foi interrompido no encerramento automático travado do servidor no sandbox; o comando E2E não recebeu código 0. Migration 004 aplicada com backup e integridade/FKs verificadas. Dados originais preservados; publicação agendada legítima do worker identificada e mantida. Detalhes e ressalvas em ESPELHO_STAGE_2_REPORT.md. Etapa 2 integral PARCIAL pelas ações futuras ainda desabilitadas; próxima implementação: criação real da Etapa 3.
