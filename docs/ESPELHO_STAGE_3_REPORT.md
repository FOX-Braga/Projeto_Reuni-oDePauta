# Etapa 3 — Criação de edições do Espelho

23/10/2026. Implementação da criação inicial de edições, conforme a próxima etapa prevista no relatório da Etapa 2.

## Entregue

- Formulário “Criar espelho do jornal” com nome, programa, data, início e término, editor responsável, produtor opcional e observações.
- Persistência em `rundowns` com status inicial `DRAFT`, versão 1 e durações zeradas/nulas conforme o schema existente.
- Validação de campos, datas, horários e responsáveis ativos no servidor.
- Lista restrita de editores e produtores ativos para preencher os seletores; sem expor e-mail ou outros dados de conta.
- Capability `rundown.create` para editor-chefe, editor e produtor, aplicada no servidor. Os demais perfis jornalísticos continuam podendo consultar edições.
- Auditoria `rundown.created` dentro da transação idempotente da API. Reenvios com a mesma chave recuperam a edição sem duplicá-la.
- Atualização da listagem após o salvamento. Organização de blocos, duplicação e execução continuam fora deste escopo.

## Validação

`npm run typecheck` e `npm run lint` passaram. Os testes não foram executados.
