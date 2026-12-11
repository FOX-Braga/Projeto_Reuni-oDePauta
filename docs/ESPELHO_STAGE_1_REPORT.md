# Etapa 1 — Navegação e acesso dos perfis existentes

Checkpoint histórico da navegação. A página de Espelho e sua disponibilidade foram evoluídas na etapa seguinte; consultar `ESPELHO_STAGE_2_REPORT.md` para o estado atual da listagem.

17/10/2026. Continuação da auditoria, motivada pela ausência das abas no menu. Esta entrega adiciona acesso e navegação; não entrega criação de edições, blocos/itens, execução, realtime ou apresentação de roteiros.

## O que foi implementado

Espelho do Jornal e Teleprompter aparecem juntos após Agenda editorial na sidebar existente para reporter, producer, editor, chief, freelancer, media, social e legal ativos. As rotas /espelho e /teleprompter usam o mesmo shell, header e componentes. As páginas mostram explicitamente que os recursos operacionais ainda estão em preparação, com links entre as áreas, loading, erro e retry.

## Arquivos criados

- src/features/rundown/access.ts: classificação dos oito perfis jornalísticos atuais, capabilities de leitura e contratos.
- src/features/rundown/config.ts: flags avaliadas no servidor.
- src/features/rundown/service.ts: validação de acesso no backend.
- src/features/rundown/navigation-view.tsx: páginas iniciais das duas áreas.
- src/tests/integration/broadcast-access.test.ts: cobertura de acesso, inatividade, flags e contratos.
- Este relatório.

## Arquivos alterados

components/shell.tsx, app/(workspace)/layout.tsx, features/workspace/view.tsx, API catch-all, .env.example e e2e/newsroom.spec.ts. Documentação de API, uso e status atualizada. Interface, dados e alterações anteriores preservados.

## Banco

Nenhuma nova entidade ou alteração de usuário/permissão persistida. Classificação de acesso deriva dos roles e de active existentes. Banco local e dados de teste não foram re-semeados.

## Migrations

Nenhuma. Os roles Jornalista e Apresentador continuam sem representação própria no banco; esta entrega não afirma ter cumprido os testes específicos dessas categorias futuras.

## APIs

GET /api/v1/rundowns/access e GET /api/v1/teleprompter/access retornam module, availability=navigation_only e capabilities de leitura. Não há listagem falsa de edições vazias nem endpoint de criação simulado. Os contratos operacionais continuam pendentes.

## Permissões

rundown.view e teleprompter.view são concedidas automaticamente aos oito perfis jornalísticos ativos. Não dependem de isEditor, /people ou editoria. Admin técnico e executivo não ganham acesso editorial automaticamente. As rotas de leitura validam a sessão/capability no servidor; 401 para anônimo/inativo e 403 para perfil sem capability. A resposta privada usa no-store.

FEATURE_RUNDOWN_ENABLED e FEATURE_TELEPROMPTER_ENABLED representam as flags broadcast.rundown.enabled e broadcast.teleprompter.enabled. Por padrão ficam ligadas; false desativa cada área para todo o ambiente. A mesma configuração alimenta shell e backend. Alterar exige reinício do servidor. Flag desligada retorna 404 FEATURE_DISABLED para conta editorial, sem afetar a outra área.

## Testes realizados

Lint e typecheck sem erros; 28 testes unitários e 64 integrações passaram (14 casos novos de acesso). Nove E2E passaram no Microsoft Edge, com banco temporário, em 3,6 minutos. A regressão anterior foi preservada. Os casos novos exercitam login de todos os dez roles atuais, presença/ausência das abas, acesso direto, reload, links entre módulos, estado ativo, 403, oito larguras e navegação por teclado no celular. Outro cenário cobre loading controlado, API 500, falha de rede, retry e redirecionamento do anônimo.

## Resultado dos testes

PASSOU: lint, typecheck, 28 testes unitários, 64 integrações, nove E2E e build de produção Next 16.4.2 / Turbopack. Não foram alterados testes para ocultar falhas.

Servidor local restaurado em localhost:3000. Verificação adicional com a conta de teste de editor-chefe confirmou ambas as abas e suas páginas. Captura inspecionada em data/broadcast-verification/espelho-navigation.png, fora do Git. A conta real do usuário, as permissões e o conteúdo existentes foram preservados.

FALHOU: nenhum teste executado. A suíte operacional ESP-* do adendo não foi considerada aprovada por estes testes de navegação.

## Pendências

As funcionalidades operacionais permanecem não implementadas: edições, blocos, itens, reordenação, tempos, execução/estúdio, snapshots de apresentação, integração editorial/mídia/transcrição e teleprompter funcional. Jornalista/Apresentador e demais funções novas precisam de representação real para fechar integralmente os critérios da Etapa 1 original. Não foram criadas contas com nomes desses perfis fingindo suporte de role.

## Riscos

A leitura validada nesta entrega é de navegação/disponibilidade. Novos endpoints de conteúdo/estúdio deverão validar suas próprias capabilities, escopo e versões; não basta a aba estar visível. Não inferir proteção multiworkspace: o produto ainda opera com uma redação local fixa.

## Próxima etapa

Fechar a representação das categorias novas exigidas pelo pedido e evoluir a página principal/listagem conforme a sequência, com modelo/API reais antes de habilitar ações. O módulo completo e o Teleprompter operacional não estão concluídos. Navegação dos perfis existentes: TESTADA. Etapa 1 do pedido integral: PARCIAL pelas categorias ainda ausentes.
