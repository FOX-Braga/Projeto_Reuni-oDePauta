# Fase 1 — criação real de pautas

Checkpoint de 16/10/2026. Stack, identidade visual, dados reais, rotas e alterações anteriores preservados. Entrega limitada à criação, leitura e edição dos novos campos no fluxo existente, além da correção do bloqueio de acesso reportado.

## Implementado

Pauta mínima e completa; treze tipos e cinco prioridades, incluindo breaking. Equipe, horário planejado, evento, local/link, credenciamento, perguntas, fontes planejadas, contexto, entregáveis, risco, embargo, tags, checklist e observações persistem. Criação gera UUID, autor, horários, evento inicial e notificações deduplicadas na mesma transação. Dashboard, lista, agenda e agrupamento por status consultam a coleção real.

## Frontend alterado

`assignments/form.tsx`, `fields.ts`, `planning.tsx` e `views.tsx`; ajustes locais de CSS, Field e cancelamento do Dialog. Campos agrupados no mesmo modal, erros associados ao controle, seleção de pessoas preservada após carregamento assíncrono, confirmação de descarte e aviso antes de sair. Submits repetidos são bloqueados; resultado desconhecido conserva corpo/chave e oferece Reenviar e confirmar. O detalhe atual mostra os campos persistidos. A edição preenche os mesmos dados e conserva a precisão original das datas não alteradas.

Dashboard, pautas e matérias orientam o administrador a cadastrar e entrar com uma conta editorial. Administração sugere editor-chefe quando não há editor ativo e explica o bloqueio de mudança do próprio acesso.

## Backend alterado

Serviço de pautas, schemas, tipos, cliente API, tratamento de erros e guardas compartilhadas. Backend valida papel/atividade/editoria da equipe; leitura inclui repórteres/produtor, edição continua restrita. PATCH exige version, detecta concorrência e preserva novos campos omitidos. Datas passadas são recusadas na criação; edição de texto em pauta vencida conserva datas históricas.

## Banco/migrations

`003_assignment_details.sql`: prioridade breaking, produtor com FK, details JSON e assignment_reporters. Rebuild transacional com cópia dos IDs/registros, índices restaurados, validação de todas as FKs antes do commit e restauração do enforcement mesmo após erro. Integração preserva matéria, nota, tarefa, vínculo de fonte e auditoria de uma pauta anterior. Outro cenário confirma rollback quando os dados antigos possuem referências inválidas. Migrations reaplicáveis.

Para atualizar outro ambiente, pare aplicação/worker, preserve backup consistente, execute db:migrate e reinicie. Não exclua dados/migrations para corrigir uma falha. Rollback de esquema/código deve usar backup compatível e consistente.

## APIs

Mantidos GET/POST assignments e GET/PATCH assignments/id. Campos continuam planos no contrato; erros 422 acrescentam error.fields. Idempotency-Key pode ser fornecida pelo formulário e reutilizada após resultado desconhecido. Contratos e limites em API.md.

## Segurança

O banco local tinha somente um usuário admin, sem equipe editorial. Esse papel gerencia contas e não produz conteúdo; a interface agora explica como cadastrar editor/editor-chefe e entrar com ele. Nenhuma conta real foi criada ou teve permissões alteradas automaticamente.

Outro bloqueio possível era acessar por 127.0.0.1 com APP_ORIGIN configurado para localhost. Aliases loopback na mesma porta/protocolo são aceitos somente em desenvolvimento. Produção mantém origem exata. Unitários rejeitam origens externas, portas/protocolos diferentes, credenciais e URLs não canônicas; E2E autentica por ambos os hosts locais. Fontes confidenciais não são consultadas nem copiadas pelo campo de planejamento. Auditoria imutável e guardas anteriores permanecem.

## Testes executados

| Verificação | Resultado |
|---|---|
| npm.cmd run lint | PASSOU, sem warnings |
| npm.cmd run typecheck | PASSOU |
| npm.cmd test | PASSOU, 74 testes em oito arquivos (28 unitários, 46 integrações) |
| npm.cmd run test:e2e | PASSOU, sete cenários, 52,9 s, Microsoft Edge, banco temporário |
| npm.cmd run build | PASSOU, Next 16.4.2 / Turbopack |

E2E: fluxo anterior de produção/revisão/publicação, login responsivo, extensão de navegador/hidratação, pauta completa com validação/erro 422/duplo submit/edição/reload/oito larguras, resposta perdida após commit e retry, cadastro/edição de acessos, segurança da conta/sessões. As larguras do formulário são 320/375/390/768/1024/1366/1440/1920; não representam auditoria WCAG integral.

## PASSOU

Todos os gates acima na execução final. Sem fixtures inseridas no banco real. Criação e edição confirmadas pelo navegador, persistência validada no backend, notificações/eventos sem duplicação após replay, dados antigos preservados.

Operação local: db:migrate terminou normalmente; integrity_check=ok e zero violações de FK. Banco real mantém uma conta administrativa e zero pautas. Backup consistente em `data/backups/newsroom-checkpoint-1792174693278.sqlite`, fora do Git. Aplicação/worker reiniciados após validação.

## FALHOU

Nenhuma verificação pendente em falha na execução final. Durante o trabalho, os testes identificaram reconstrução com FK deferred insuficiente e seleção de pessoas perdida após resposta assíncrona; ambos corrigidos. Houve um seletor de teste incompatível com o nome completo dos cards da agenda, corrigido por href. Uma execução intermediária perdeu conexão com o servidor temporário; nova execução isolada concluiu normalmente. Nenhum teste foi removido ou desativado.

## Pendências

Fontes planejadas são referências textuais, sem vínculo à entidade protegida. Entregáveis ainda não têm vínculo individual com cada matéria. Checklist não oferece operação por item nesta fase. Risco/embargo da pauta são planejamento; publicação continua validada na matéria. Faltam snapshots/diff/motivos críticos, aprovação própria, realtime e recuperação de formulário após fechamento do navegador. Nenhum desses módulos foi certificado por este checkpoint.

## Próxima fase

Fase 2 do prompt de evolução: workspace completo da pauta, reutilizando o detalhe, equipe, notas, histórico e dados persistidos agora disponíveis. Edição com snapshots e aprovação permanecem nas Fases 3 e 4. Produto ainda parcial, sem homologação de produção.
