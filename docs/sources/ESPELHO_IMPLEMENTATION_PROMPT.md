# PROMPT DE IMPLEMENTAÇÃO — ESPELHO DO JORNAL
# NEWSROOM 360

Você está trabalhando em uma aplicação EXISTENTE chamada NEWSROOM 360.

Já existem documentos anteriores de:

- arquitetura;
- produto;
- workflow editorial;
- pautas;
- matérias;
- aprovações;
- agenda;
- Kanban;
- teleprompter;
- transcrição;
- rundown/espelho;
- auditoria;
- segurança;
- testes;
- plano de evolução.

ESTE PROMPT É UMA CONTINUAÇÃO.

NÃO recrie o projeto.
NÃO crie uma aplicação paralela.
NÃO altere a identidade visual existente.
NÃO refaça sidebar, header, login ou banco sem necessidade.
NÃO remova funcionalidades existentes.

Sua tarefa é IMPLEMENTAR COMPLETAMENTE uma nova aba:

ESPELHO DO JORNAL

Essa funcionalidade deverá integrar-se ao restante do Newsroom 360.

==================================================
REGRA PRINCIPAL DE ACESSO
==================================================

TODOS OS MEMBROS DA EQUIPE JORNALÍSTICA DEVEM TER ACESSO AO ESPELHO.

Isso significa que a aba "Espelho do Jornal" deve aparecer para todos os usuários pertencentes à equipe editorial/redação.

Exemplos:

REPÓRTER
PRODUTOR
JORNALISTA
EDITOR
EDITOR-CHEFE
APRESENTADOR
REDATOR
PAUTEIRO
SOCIAL MEDIA
EQUIPE DE MÍDIA
EQUIPE DE VÍDEO
EQUIPE DE ÁUDIO
JURÍDICO EDITORIAL
COLABORADORES INTERNOS AUTORIZADOS

Todos poderão:

- abrir o Espelho;
- acompanhar o jornal;
- visualizar os blocos;
- visualizar os itens;
- visualizar horários;
- visualizar textos;
- acompanhar item no ar;
- acompanhar próximo item;
- visualizar alterações em tempo real.

NÃO esconder o módulo por perfil jornalístico.

A diferença entre usuários poderá existir somente para AÇÕES SENSÍVEIS.

Por exemplo:

Todos:
VISUALIZAR.

Equipe editorial:
EDITAR.

Editor/editor-chefe/produtor autorizado:
APROVAR, ENCERRAR, REABRIR ou alterar configurações críticas.

Porém:

A regra principal é:

QUALQUER MEMBRO DA EQUIPE JORNALÍSTICA CONSEGUE ENTRAR NO ESPELHO.

==================================================
ETAPA 0 — AUDITORIA ANTES DA IMPLEMENTAÇÃO
==================================================

ANTES DE ESCREVER CÓDIGO:

1. leia todos os documentos entregues anteriormente;
2. leia o documento específico "Espelho do Jornal";
3. analise todo o projeto existente;
4. encontre sidebar;
5. encontre sistema de rotas;
6. encontre sistema de autenticação;
7. encontre roles;
8. encontre capabilities;
9. encontre banco;
10. encontre ORM;
11. encontre migrations;
12. encontre APIs;
13. encontre sistema realtime;
14. encontre Teleprompter;
15. encontre Matérias;
16. encontre Pautas;
17. encontre Agenda;
18. encontre Mídia;
19. encontre Transcrição;
20. encontre componentes reutilizáveis.

NÃO implemente nada ainda.

Crie ou atualize:

docs/ESPELHO_IMPLEMENTATION_STATUS.md

com:

REQUISITO
STATUS
FRONTEND
BACKEND
BANCO
API
TESTE
OBSERVAÇÃO

Status:

NÃO INICIADO
PARCIAL
IMPLEMENTADO
TESTADO
APROVADO
BLOQUEADO

Execute os testes atuais da aplicação antes de modificar qualquer coisa.

Registre o estado inicial.

==================================================
TESTE DA ETAPA 0
==================================================

Executar conforme scripts reais do projeto:

lint
typecheck
unit tests
integration tests
E2E existentes
build

Não prossiga caso existam erros críticos que ainda não tenham sido identificados.

==================================================
ETAPA 1 — ADICIONAR A ABA NA SIDEBAR
==================================================

Adicionar na navegação principal:

Espelho do Jornal

Ícone relacionado a:

lista editorial;
broadcast;
televisão;
jornal;
rundown.

Posição recomendada:

Visão geral

Pautas

Matérias

Agenda

Kanban

Espelho do Jornal

Aprovações

Mídia

Transcrições

Teleprompter

[...]

A ordem deve respeitar a estrutura REAL encontrada no projeto.

Rota:

/espelho

IMPORTANTE:

Todos os usuários pertencentes à equipe jornalística deverão enxergar esse item.

Não condicionar a sidebar somente a:

admin
editor-chefe
editor

A regra deve ser algo equivalente a:

user.isNewsroomMember === true

ou capability:

rundown.view

que deverá ser concedida automaticamente a TODOS os perfis da redação.

==================================================
TESTE DA ETAPA 1
==================================================

Criar/testar usuários:

Repórter
Produtor
Editor
Editor-chefe
Social
Mídia
Jornalista

Todos entram no sistema.

Todos devem enxergar:

Espelho do Jornal

Todos devem conseguir abrir:

/espelho

Teste também acesso direto pela URL.

Esperado:

200.

==================================================
ETAPA 2 — PÁGINA PRINCIPAL DO ESPELHO
==================================================

Criar/evoluir:

/espelho

A página deverá seguir exatamente o Design System existente.

Cabeçalho:

ESPELHO DO JORNAL

Subtítulo:

Planejamento e execução do jornal em tempo real.

Adicionar:

Data
Programa
Horário
Status
Responsável
Duração planejada
Duração atual

Ações:

Novo espelho
Duplicar anterior
Abrir espelho
Modo execução
Imprimir
Exportar
Mais opções

==================================================
LISTAGEM DE ESPELHOS
==================================================

Mostrar:

nome;
programa;
data;
horário;
editor responsável;
status;
duração;
última atualização.

STATUS:

RASCUNHO
EM_PREPARAÇÃO
PRONTO
NO_AR
ENCERRADO
ARQUIVADO

Filtros:

Hoje
Amanhã
Semana
Período
Programa
Status
Responsável

Busca:

Pesquisar espelho...

==================================================
TESTES ETAPA 2
==================================================

Testar:

zero espelhos;
1 espelho;
20 espelhos;
100 espelhos;
filtro;
busca;
paginação;
erro API;
loading;
offline;
permissão.

==================================================
ETAPA 3 — CRIAÇÃO DE UM ESPELHO
==================================================

Adicionar botão:

+ Novo Espelho

Campos:

Nome do jornal/programa
Data
Horário previsto de início
Horário previsto de término
Editor responsável
Produtor responsável
Apresentadores
Observações
Template

Templates poderão incluir:

Jornal padrão
Jornal da manhã
Jornal do almoço
Jornal da noite
Plantão
Especial
Personalizado

Ao criar:

gerar ID;
registrar criador;
registrar timestamp;
criar versão inicial;
registrar AuditEvent.

==================================================
TESTE DA CRIAÇÃO
==================================================

Criar espelho válido.

Recarregar página.

Dados devem permanecer.

Testar também:

campo obrigatório vazio;
horário inválido;
duplo clique;
requisição duplicada.

Nunca gerar dois espelhos pelo mesmo duplo clique.

==================================================
ETAPA 4 — BLOCOS DO JORNAL
==================================================

Um espelho será dividido em blocos.

Exemplo:

BLOCO A
BLOCO B
BLOCO C
BLOCO D

Permitir:

+ Adicionar bloco

Campos:

Nome
Ordem
Descrição opcional
Duração estimada
Cor visual opcional sem depender apenas de cor

Bloco poderá ser:

expandido;
recolhido;
duplicado;
movido;
excluído quando permitido.

Não apagar automaticamente itens ao excluir bloco.

Solicitar confirmação.

==================================================
ETAPA 5 — ITENS DO ESPELHO
==================================================

Dentro de cada bloco haverá itens.

TIPOS:

ABERTURA
ESCALADA
CABEÇA
NOTA SECA
NOTA COBERTA
VT
SONORA
ENTREVISTA
AO VIVO
LINK
SERVIÇO
PREVISÃO DO TEMPO
ESPORTE
ECONOMIA
POLÍCIA
POLÍTICA
BREAK
PUBLICIDADE
CHAMADA
PASSAGEM
ENCERRAMENTO
TELEPROMPTER
OUTRO

Cada item deverá possuir:

ordem;
tipo;
título;
retranca;
texto;
observação;
responsável;
apresentador;
repórter;
duração planejada;
duração realizada;
status;
pauta vinculada;
matéria vinculada;
mídia vinculada;
transcrição vinculada;
teleprompter vinculado.

==================================================
INTERFACE DO ITEM
==================================================

Mostrar em linha/card:

Número
Tipo
Retranca
Título
Responsável
Duração
Status

Ações rápidas:

Editar
Duplicar
Teleprompter
Mídia
Marcar status
Excluir

==================================================
ETAPA 6 — DRAG AND DROP
==================================================

Permitir reorganização dos itens.

O usuário poderá:

mover dentro do bloco;

mover para outro bloco;

reordenar blocos.

IMPORTANTE:

Drag-and-drop NÃO deve existir apenas visualmente.

Fluxo obrigatório:

USUÁRIO MOVE
↓
FRONTEND MOSTRA PREVIEW
↓
API RECEBE NOVA POSIÇÃO
↓
BACKEND VALIDA
↓
BANCO ATUALIZA
↓
AUDITORIA REGISTRA
↓
REALTIME ENVIA EVENTO
↓
OUTROS USUÁRIOS ATUALIZAM

Se backend recusar:

interface deve retornar à posição anterior.

==================================================
TESTE DRAG AND DROP
==================================================

Mover:

Item 3
do BLOCO A
para posição 1
do BLOCO B.

Recarregar.

Ele deve continuar na posição correta.

Abrir outro navegador.

Mudança deve aparecer automaticamente.

==================================================
ETAPA 7 — CÁLCULO AUTOMÁTICO DE TEMPO
==================================================

Cada item possui:

DURAÇÃO PLANEJADA.

Exemplo:

00:01:30

Somar automaticamente todos os itens.

Mostrar:

DURAÇÃO DO BLOCO

DURAÇÃO TOTAL

HORÁRIO PREVISTO DE TÉRMINO

Exemplo:

Início:
07:00:00

Duração:
01:00:00

Término:
08:00:00

==================================================
DURANTE EXECUÇÃO
==================================================

Registrar duração real.

Calcular:

PREVISTO

REAL

DIFERENÇA

Exemplo:

Previsto:
01:30

Real:
01:45

Diferença:

+00:15

Mostrar:

15 segundos acima.

Ou:

-00:20

Mostrar:

20 segundos abaixo.

==================================================
TEMPO TOTAL
==================================================

Exibir de forma destacada:

TEMPO PLANEJADO

TEMPO EXECUTADO

TEMPO RESTANTE

ATRASO / FOLGA

==================================================
TESTES DE TEMPO
==================================================

Criar itens:

1:30
2:00
0:45

Resultado:

4:15

Testar:

zero;
segundos;
horas;
alteração;
remoção;
reordenação.

Nenhum cálculo deve depender apenas do frontend.

==================================================
ETAPA 8 — STATUS OPERACIONAL
==================================================

Itens terão status:

PENDENTE
PRONTO
PRÓXIMO
NO_AR
CONCLUÍDO
PULADO
CANCELADO

Durante execução:

apenas um item poderá estar NO_AR por saída/programa, salvo configuração explícita.

Fluxo visual:

CONCLUÍDO

↓

NO AR

↓

PRÓXIMO

↓

PENDENTES

==================================================
MODO EXECUÇÃO
==================================================

Criar:

/espelho/[id]/execucao

Interface simplificada para estúdio.

Mostrar:

ITEM NO AR

PRÓXIMO ITEM

ITENS SEGUINTES

TEMPO TOTAL

ATRASO/FOLGA

RELÓGIO

STATUS DA CONEXÃO

==================================================
ETAPA 9 — MODO ESTÚDIO
==================================================

Criar opção:

Modo Estúdio

Interface deve priorizar:

legibilidade;
distância;
velocidade;
poucos controles.

Tela deverá mostrar:

NO AR

Título
Retranca
Apresentador
Tipo
Tempo
Texto resumido

PRÓXIMO

Título
Tipo
Tempo

E próximos itens.

Utilizar atualização realtime.

==================================================
ETAPA 10 — INTEGRAÇÃO COM PAUTAS
==================================================

Ao adicionar item ao espelho:

permitir selecionar pauta existente.

Pesquisar pautas por:

título;
data;
editoria;
responsável.

Quando vinculada:

mostrar:

Abrir pauta.

NÃO copiar toda a pauta para o Espelho.

Guardar relação.

==================================================
ETAPA 11 — INTEGRAÇÃO COM MATÉRIAS
==================================================

Permitir vincular:

matéria existente.

Mostrar:

Título
Autor
Status
Versão

IMPORTANTE:

Para jornal ao vivo, permitir selecionar uma VERSÃO específica da matéria.

Exemplo:

Matéria:
Acidente na BR-163

Versão escolhida no Espelho:

v7

Se a matéria passar para v8 durante o jornal:

NÃO substituir silenciosamente o texto já aprovado para apresentação.

Mostrar alerta:

“Existe uma nova versão desta matéria.”

Opções:

Comparar
Atualizar item
Manter versão atual

==================================================
ETAPA 12 — INTEGRAÇÃO COM TELEPROMPTER
==================================================

Cada item com texto poderá possuir:

Abrir no Teleprompter.

Fluxo:

Espelho
↓
Item
↓
Texto aprovado
↓
Snapshot
↓
Teleprompter

IMPORTANTE:

Durante execução, o Teleprompter deve usar snapshot.

Se alguém editar a matéria original:

NÃO alterar automaticamente o texto que está no ar.

Mostrar:

NOVA VERSÃO DISPONÍVEL.

Operador/editor escolhe se quer atualizar.

==================================================
ETAPA 13 — INTEGRAÇÃO COM MÍDIA
==================================================

Itens poderão possuir:

VT
Vídeo
Áudio
Sonora
Imagem
Cartela
Documento

Selecionar pela biblioteca existente.

Mostrar:

arquivo;
duração;
status;
processamento;
crédito quando aplicável.

Status operacional:

MÍDIA OK

MÍDIA FALTANDO

PROCESSANDO

ERRO

==================================================
ETAPA 14 — INTEGRAÇÃO COM TRANSCRIÇÃO
==================================================

Quando item possuir áudio/vídeo:

permitir:

Abrir transcrição.

Selecionar trecho da transcrição.

Criar:

sonora;
citação;
texto para apresentador;
nota.

Manter timestamp de origem.

==================================================
ETAPA 15 — INSERÇÃO DE BREAKING NEWS
==================================================

Durante jornal ao vivo:

botão:

+ BREAKING

Permitir inserir item emergencial.

Campos mínimos:

Título
Texto
Fonte
Responsável
Duração

Inserção poderá ser:

próximo item;

após item atual;

posição específica.

Registrar:

quem inseriu;
quando;
posição anterior;
posição nova.

==================================================
ETAPA 16 — REALTIME
==================================================

O Espelho deve ser colaborativo.

Usuário A move item.

Usuário B deve visualizar mudança.

Usuário A altera tempo.

Usuário B vê atualização.

Usuário C marca:

NO AR.

Todos recebem.

Utilizar infraestrutura realtime já existente.

Preferir:

WebSocket

ou

SSE

conforme arquitetura atual.

Eventos sugeridos:

rundown.created

rundown.updated

rundown.block.created

rundown.block.updated

rundown.block.reordered

rundown.item.created

rundown.item.updated

rundown.item.reordered

rundown.item.on_air

rundown.item.completed

rundown.breaking.inserted

rundown.started

rundown.finished

==================================================
ETAPA 17 — CONCORRÊNCIA
==================================================

Não permitir sobrescrita silenciosa.

Usar:

version;
ETag;
updatedAt;
sequence;

ou mecanismo existente.

Exemplo:

Editor A altera item.

Editor B está com versão anterior.

Quando B salvar:

retornar conflito.

Mostrar:

Este item foi atualizado por outra pessoa.

Opções:

Ver alteração
Recarregar
Comparar

==================================================
ETAPA 18 — PERMISSÕES
==================================================

IMPORTANTE:

TODOS DA EQUIPE JORNALÍSTICA POSSUEM ACESSO AO ESPELHO.

Criar capability:

rundown.view

Conceder por padrão para:

repórter;
jornalista;
produtor;
editor;
editor-chefe;
apresentador;
redator;
pauteiro;
mídia;
social;
jurídico editorial;
demais usuários classificados como equipe da redação.

Pode haver capabilities adicionais:

rundown.create

rundown.edit

rundown.delete

rundown.start

rundown.finish

rundown.breaking

rundown.admin

MAS:

rundown.view deve estar presente em todos os perfis jornalísticos.

Se o produto desejar colaboração aberta:

rundown.edit também poderá ser concedida a toda equipe da redação.

AÇÕES CRÍTICAS podem continuar restritas.

==================================================
ETAPA 19 — AUDITORIA
==================================================

Registrar:

criação;
edição;
exclusão;
movimentação;
alteração de duração;
alteração de texto;
mudança de status;
início do programa;
fim;
inserção breaking;
mudança de versão;
vínculo com matéria;
teleprompter;
mídia.

Guardar:

ator;
timestamp;
entidade;
ação;
antes;
depois;
versão;
motivo quando aplicável.

==================================================
ETAPA 20 — IMPRESSÃO E PDF
==================================================

Criar opção:

Imprimir Espelho

e:

Exportar PDF

Layout para impressão:

Programa
Data
Horário
Bloco
Ordem
Retranca
Tipo
Responsável
Duração
Observação

Não imprimir elementos desnecessários da interface.

O PDF deverá ser adequado para uso físico na redação/estúdio.

==================================================
ETAPA 21 — DUPLICAR ESPELHO
==================================================

Adicionar:

Duplicar edição anterior.

Exemplo:

Espelho de quinta-feira

↓

duplicar para sexta-feira.

Copiar:

estrutura;
blocos;
ordem;
configurações.

NÃO copiar automaticamente:

status NO_AR;
duração real;
logs;
timestamps operacionais.

Itens poderão ser copiados conforme configuração.

==================================================
ETAPA 22 — TEMPLATES
==================================================

Permitir criar templates.

Exemplo:

Jornal 07h

BLOCO A — 12 minutos

BREAK

BLOCO B — 15 minutos

BREAK

BLOCO C — 10 minutos

ENCERRAMENTO

Editor autorizado poderá salvar como template.

==================================================
ETAPA 23 — MOBILE E TABLET
==================================================

Todos da equipe precisam consultar o Espelho também fora da mesa.

Mobile deve permitir:

ver espelho;
ver item no ar;
ver próximo;
abrir texto;
consultar pauta;
consultar matéria;
acompanhar status.

Evitar tabelas impossíveis de usar em telas pequenas.

No mobile:

converter linhas em cards quando necessário.

==================================================
ETAPA 24 — OFFLINE / INSTABILIDADE
==================================================

Em caso de falha de internet:

não apagar Espelho da tela.

Manter último snapshot recebido.

Mostrar:

OFFLINE

Última sincronização:

HH:MM:SS

Operações críticas durante offline não devem fingir sucesso.

Quando conexão voltar:

sincronizar;
buscar eventos perdidos;
atualizar interface.

==================================================
ETAPA 25 — BANCO DE DADOS
==================================================

ANTES de criar tabelas:

verificar se Rundown já existe.

Não duplicar.

Modelo conceitual:

Rundown

id
workspaceId
name
program
date
plannedStartAt
plannedEndAt
status
editorId
producerId
version
createdAt
updatedAt

RundownBlock

id
rundownId
name
position
plannedDuration
createdAt
updatedAt

RundownItem

id
blockId
position
type
title
slug
text
notes
ownerId
presenterId
plannedDuration
actualDuration
status
storyId
storyVersionId
assignmentId
mediaId
transcriptionId
teleprompterScriptId
version
createdAt
updatedAt

RundownSnapshot

id
rundownId
version
snapshot
createdBy
createdAt

Adaptar aos padrões reais do banco.

==================================================
ETAPA 26 — API
==================================================

Respeitar convenção existente.

Endpoints conceituais:

GET /v1/rundowns

POST /v1/rundowns

GET /v1/rundowns/:id

PATCH /v1/rundowns/:id

POST /v1/rundowns/:id/blocks

PATCH /v1/rundowns/:id/blocks/:blockId

POST /v1/rundowns/:id/items

PATCH /v1/rundowns/:id/items/:itemId

POST /v1/rundowns/:id/reorder

POST /v1/rundowns/:id/start

POST /v1/rundowns/:id/finish

POST /v1/rundowns/:id/breaking

POST /v1/rundowns/:id/duplicate

GET /v1/rundowns/:id/history

Não copiar literalmente caso arquitetura atual use outro padrão.

==================================================
ETAPA 27 — TESTES DE ACESSO
==================================================

Este bloco é OBRIGATÓRIO.

Criar usuários:

REPÓRTER

PRODUTOR

EDITOR

EDITOR-CHEFE

MÍDIA

SOCIAL

JORNALISTA

APRESENTADOR

Todos devem:

1. efetuar login;
2. visualizar “Espelho do Jornal” na sidebar;
3. entrar em /espelho;
4. abrir edição;
5. visualizar os blocos;
6. visualizar os itens;
7. acompanhar modo execução.

Nenhum membro da equipe jornalística poderá receber 403 para VISUALIZAÇÃO.

==================================================
ETAPA 28 — TESTE E2E COMPLETO
==================================================

CENÁRIO:

Produtor cria Espelho.

↓

Cria:

Bloco A
Bloco B
Bloco C

↓

Adiciona 10 itens.

↓

Repórter abre Espelho.

↓

Editor reorganiza itens.

↓

Todos recebem realtime.

↓

Apresentador abre Teleprompter.

↓

Editor inicia programa.

↓

Primeiro item:

NO AR

↓

Conclui.

↓

Próximo entra NO AR.

↓

Breaking News é inserido.

↓

Teleprompter abre texto.

↓

Programa é encerrado.

↓

Duração final é calculada.

↓

Histórico é preservado.

Tudo deve funcionar sem refresh manual.

==================================================
ETAPA 29 — TESTES DE CONCORRÊNCIA
==================================================

Abrir:

Browser A

Browser B

Browser C

A move item.

B edita item.

C marca status.

Nenhuma alteração deverá desaparecer silenciosamente.

==================================================
ETAPA 30 — TESTES DE REGRESSÃO
==================================================

Após implementar Espelho, testar novamente:

Dashboard

Pautas

Matérias

Agenda

Kanban

Aprovações

Mídia

Transcrição

Teleprompter

Admin

Auditoria

A implementação do Espelho NÃO pode quebrar módulos existentes.

==================================================
ETAPA 31 — TESTES GERAIS
==================================================

Executar:

lint

typecheck

unit

integration

E2E

build

security

accessibility

responsive

Se scripts existirem:

npm run lint

npm run typecheck

npm test

npm run test:integration

npm run test:e2e

npm run build

Não criar script falso só para retornar sucesso.

==================================================
DEFINITION OF DONE
==================================================

O módulo só será considerado PRONTO quando:

[ ] Aba aparece para toda equipe jornalística

[ ] /espelho funciona

[ ] criação funciona

[ ] blocos funcionam

[ ] itens funcionam

[ ] reorder funciona

[ ] drag-and-drop persiste

[ ] tempos calculam corretamente

[ ] modo execução funciona

[ ] modo estúdio funciona

[ ] realtime funciona

[ ] pauta integrada

[ ] matéria integrada

[ ] mídia integrada

[ ] transcrição integrada

[ ] teleprompter integrado

[ ] breaking integrado

[ ] impressão funciona

[ ] PDF funciona

[ ] histórico funciona

[ ] auditoria funciona

[ ] mobile funciona

[ ] permissões foram testadas

[ ] nenhum integrante jornalístico perdeu acesso

[ ] testes unitários passam

[ ] integração passa

[ ] E2E passa

[ ] lint passa

[ ] typecheck passa

[ ] build passa

[ ] regressão passa

==================================================
FORMATO DE RELATÓRIO APÓS CADA ETAPA
==================================================

Responder:

## ETAPA X — NOME

### O que foi implementado

### Arquivos criados

### Arquivos alterados

### Banco

### Migrations

### APIs

### Permissões

### Testes realizados

### Resultado dos testes

PASSOU:

...

FALHOU:

...

### Pendências

### Riscos

### Próxima etapa

NÃO declarar “concluído” caso exista teste obrigatório falhando.

==================================================
REGRA FINAL
==================================================

NÃO implemente tudo em uma única resposta.

Execute uma etapa por vez.

A ordem inicial é:

0 — Auditoria

1 — Sidebar e acesso de toda equipe

2 — Página principal

3 — Criação

4 — Blocos

5 — Itens

6 — Drag-and-drop

7 — Tempos

8 — Status

9 — Modo Estúdio

10 — Pautas

11 — Matérias

12 — Teleprompter

13 — Mídia

14 — Transcrição

15 — Breaking

16 — Realtime

17 — Concorrência

18 — Permissões

19 — Auditoria

20 — Impressão/PDF

21 — Duplicação

22 — Templates

23 — Mobile

24 — Offline

25 — Banco

26 — API

27 a 31 — QA completo

COMECE AGORA SOMENTE PELA ETAPA 0.

Analise o projeto atual.

NÃO programe ainda.

Apresente o relatório de auditoria técnica e identifique exatamente o que já existe antes de começar a implementação.
