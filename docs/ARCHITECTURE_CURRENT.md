# Arquitetura e decisões

## Evolução — criação de pautas

O modal existente foi extraído para `features/assignments/form.tsx`. `fields.ts` define os metadados compartilhados e as regras temporais; o schema completo é validado novamente pelo serviço. `planning.tsx` apresenta os dados persistidos no detalhe atual, sem criar outra aplicação ou workspace paralelo.

Migration 003 amplia o CHECK de prioridade, mantém IDs e relações existentes, acrescenta `assignments.producer_id`, `assignments.details` (JSON validado) e `assignment_reporters` com FKs e chave composta. O runner reconhece a diretiva `foreign_keys: rebuild`, desativa enforcement antes da transação, executa `foreign_key_check` antes do commit e restaura enforcement em finally. Esse procedimento segue a [documentação oficial do SQLite para reconstrução de tabelas](https://www.sqlite.org/lang_altertable.html#making_other_kinds_of_table_schema_changes). Falha de cópia/validação implica rollback; pautas e tabelas relacionadas foram verificadas em teste de migração.

A API continua plana e usa os mesmos endpoints. POST, audit, equipe, notificações e cache idempotente são atômicos. O formulário retém corpo/chave após resultado desconhecido e usa uma trava síncrona contra submits repetidos. PATCH exige version e preserva campos novos omitidos por clientes antigos. As datas exibidas em minutos conservam a precisão original quando não alteradas.

Administração técnica permanece separada da autoridade editorial, com orientação explícita na interface. Em desenvolvimento, aliases loopback de mesmo protocolo/porta evitam bloqueio de mutações por diferença localhost/127.0.0.1; em produção a origem permanece exata.

## Auditoria inicial — 16/10/2026

O commit inicial `e250f1a` contém somente `.gitattributes` e `LICENSE` (MIT). Não havia código, package.json, dependências, banco, migrations, autenticação, APIs, páginas, componentes, estilos, testes, CI/CD, Docker ou configuração de ambiente. A árvore foi verificada com `git ls-files` e `rg --files --hidden`, excluindo `.git`.

Node 24.19.0 e npm 11.17.0 estão disponíveis. Os comandos npm install, lint, typecheck, test e build foram executados e falharam com ENOENT, pois não havia package.json; evidências em `audit-logs/`. Isso identifica a causa da falha inicial, não um erro desconhecido a ser ocultado. A criação da fundação corrige essa ausência.

## Direção de implementação

Next.js App Router + React + TypeScript strict, UI por features, componentes acessíveis, API REST e domínio no servidor. SQLite local com foreign keys, WAL, migrations versionadas e consultas parametrizadas permite executar o núcleo sem uma conta externa. Este é um monólito modular inicial, não uma implantação distribuída. O banco local exige disco persistente e processo Node; não funciona em hospedagem somente estática ou Workers.

Sessões opacas em cookie HttpOnly, hashes de senha com scrypt, RBAC contextual, separação entre administração técnica e autoridade editorial, versões e auditoria transacional. Aprovação e publicação vinculadas à versão, conflitos retornam 409. Integrações e dados analíticos não são simulados como produtivos.

Continuação — segurança da conta: `/conta` usa a API autenticada para troca de senha e revogação individual/em lote de sessões próprias. A migration `002_session_management.sql` adiciona identificadores públicos independentes dos tokens, preservando sessões anteriores. Senha atual é verificada, tentativas incorretas são limitadas fora da transação da mutação e alterações bem-sucedidas revogam os demais acessos junto com a auditoria. A sessão ativa é validada novamente dentro da transação.

## Referências

`sources/SPECIFICATION.txt`: texto extraído de todos os parágrafos e tabelas de especificacao_plataforma_jornalistica.docx v1.0. `sources/MASTER_PROMPT.md`: solicitação de execução do usuário. `sources/PHASE_PROMPTS.md`: roteiro enviado anteriormente. O documento define requisitos do produto; instruções operacionais vêm da solicitação do usuário. Exemplos, alternativas e opcionais do PRD não são decisões já implementadas.

Documentação técnica consultada: https://nextjs.org/docs/app/api-reference/functions/cookies e https://nodejs.org/download/release/latest-v24.x/docs/api/sqlite.html.
