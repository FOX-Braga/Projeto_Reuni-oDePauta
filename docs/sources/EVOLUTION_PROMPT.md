# PROMPT MESTRE — EVOLUÇÃO FUNCIONAL DO NEWSROOM 360

Você está trabalhando em um projeto EXISTENTE chamado NEWSROOM 360.

IMPORTANTE:

NÃO recrie a aplicação.
NÃO substitua o design atual.
NÃO refaça páginas que já existem.
NÃO altere identidade visual sem necessidade.
NÃO crie uma segunda aplicação paralela.
NÃO remova funcionalidades existentes para facilitar a implementação.

A aplicação já possui uma base visual funcional com, pelo menos:

- Dashboard / Visão geral;
- Pautas;
- Matérias;
- Fila de aprovações;
- Agenda editorial;
- Administração;
- Auditoria;
- navegação lateral;
- header;
- busca;
- estrutura responsiva inicial;
- estados vazios.

Sua missão é TRANSFORMAR ESSA BASE EM UMA APLICAÇÃO JORNALÍSTICA FUNCIONAL.

Leia integralmente antes de programar:

1. Especificação completa do Newsroom 360;
2. PDF de Auditoria e Plano de Evolução;
3. documentação existente do projeto;
4. código atual;
5. banco atual;
6. APIs existentes;
7. migrations existentes;
8. testes existentes.

Os documentos são a fonte principal de requisitos.

==================================================
REGRA 1 — AUDITAR ANTES DE ALTERAR
==================================================

Antes de criar qualquer funcionalidade:

1. examine a árvore completa do projeto;
2. identifique framework e versões;
3. identifique banco;
4. identifique ORM;
5. identifique autenticação;
6. identifique sistema de permissões;
7. identifique APIs existentes;
8. identifique componentes reutilizáveis;
9. identifique rotas existentes;
10. identifique páginas que estão apenas visuais;
11. identifique funcionalidades parcialmente implementadas;
12. identifique testes;
13. identifique integrações;
14. identifique variáveis de ambiente.

Crie:

docs/EVOLUTION_IMPLEMENTATION_STATUS.md

com:

FUNCIONALIDADE
STATUS ATUAL
FRONTEND
BACKEND
BANCO
API
TESTES
PENDÊNCIAS

Utilize:

EXISTENTE
PARCIAL
NÃO IMPLEMENTADO
EM DESENVOLVIMENTO
TESTADO
APROVADO
BLOQUEADO

Crie também:

docs/EVOLUTION_REQUIREMENTS_MATRIX.md

Nenhum requisito deverá ser esquecido.

==================================================
REGRA 2 — PRESERVAR O QUE JÁ EXISTE
==================================================

As páginas atuais devem ser EVOLUÍDAS.

Exemplo:

/pautas já existe.

Portanto:

NÃO faça outra tela de pautas independente.

Transforme /pautas na central real de pautas.

O mesmo vale para:

/materias
/aprovacoes
/agenda
/
admin
auditoria

Componentes existentes devem ser reutilizados quando tecnicamente adequados.

Antes de alterar um componente compartilhado, descubra onde ele é utilizado.

==================================================
REGRA 3 — TECNOLOGIA
==================================================

Primeiro respeite a stack REAL encontrada no repositório.

Se o projeto já utiliza:

Next.js
React
TypeScript

continue utilizando.

Não migre framework sem necessidade.

Arquitetura esperada:

src/features/
    assignments/
    stories/
    workflow/
    approvals/
    newsroom/
    calendar/
    media/
    transcription/
    teleprompter/
    rundown/
    sources/
    notifications/
    publishing/
    audit/

Reutilizar:

src/shared/ui
src/shared/api
src/shared/auth
src/shared/utils

quando existirem.

Para estado vindo da API:

preferir TanStack Query caso já faça parte da arquitetura.

Para formulários:

React Hook Form + Zod ou equivalente existente.

Para banco:

utilizar o banco atual.

Se PostgreSQL já estiver configurado, mantê-lo.

Não criar um segundo banco.

Para jobs assíncronos:

usar infraestrutura existente.

Caso não exista:

implementar camada abstraída de jobs.

Redis + BullMQ é aceitável em Node.js.

Mas NÃO adicione Redis apenas para uma tarefa simples se a arquitetura atual suportar processamento de outra maneira.

==================================================
ETAPA 1 — CRIAÇÃO REAL DE PAUTAS
==================================================

A tela /pautas atualmente não pode permanecer apenas como listagem vazia.

Adicionar botão destacado:

+ Nova pauta

Criar rota:

/pautas/nova

ou modal/drawer caso a arquitetura atual determine isso.

A criação deverá incluir:

Título interno
Resumo / briefing
Editoria
Tipo de conteúdo
Prioridade
Responsável principal
Repórteres
Editor
Produtor
Prazo
Data/hora planejada
Evento
Local
Link
Credenciamento
Hipóteses/perguntas
Fontes planejadas
Contexto
Entregáveis
Risco/sensibilidade
Embargo
Tags
Checklist
Observações

TIPOS DE CONTEÚDO:

Notícia
Entrevista
Reportagem
Serviço
Análise
Coluna
Vídeo
Áudio
Podcast
Live
Breaking News
Roteiro
Outro

PRIORIDADES:

Baixa
Normal
Alta
Urgente
Breaking

Ao criar:

1. validar dados;
2. salvar no backend;
3. gerar ID;
4. registrar criador;
5. registrar data/hora;
6. criar evento de auditoria;
7. criar timeline inicial;
8. atualizar Dashboard;
9. atualizar Agenda;
10. atualizar Kanban.

Não usar mock permanente.

--------------------------------
TESTES — CRIAÇÃO DE PAUTA
--------------------------------

Testar:

pauta mínima válida;
pauta completa;
campo obrigatório vazio;
prazo inválido;
embargo anterior ao horário atual;
responsável inexistente;
duplo clique em criar;
falha de API;
reload após criação.

Resultado esperado:

uma única pauta criada e persistida.

==================================================
ETAPA 2 — WORKSPACE COMPLETO DA PAUTA
==================================================

Criar/evoluir:

/pautas/[id]

A pauta não deve ser apenas formulário.

Ela deverá funcionar como um WORKSPACE EDITORIAL.

Abas:

Visão geral
Briefing
Apuração
Fontes
Entrevistas
Arquivos
Tarefas
Matérias
Checklist
Comentários
Histórico

Cabeçalho:

Título
Status
Prioridade
Editoria
Prazo
Responsáveis
Última atualização

AÇÕES:

Editar
Enviar para aprovação
Criar matéria
Duplicar
Cancelar
Arquivar

==================================================
ETAPA 3 — EDIÇÃO, CORREÇÃO E VERSIONAMENTO DE PAUTA
==================================================

Implementar edição completa.

Toda alteração importante deverá registrar:

valor anterior;
valor novo;
usuário;
timestamp;
motivo quando aplicável.

Alterações críticas:

prazo;
prioridade;
responsável;
editoria;
risco;
embargo;
cancelamento.

Criar AssignmentVersion ou mecanismo equivalente.

Não substituir silenciosamente alterações concorrentes.

Usar:

version number
ETag
updatedAt

ou estratégia equivalente.

Se usuário A editar a versão 3 e usuário B tentar salvar usando versão 2:

retornar conflito.

Mostrar interface:

“Esta pauta foi alterada enquanto você editava.”

Permitir:

recarregar;
comparar;
reaplicar mudanças.

==================================================
ETAPA 4 — APROVAÇÃO DE PAUTAS
==================================================

A pauta também deverá possuir workflow de aprovação.

Status recomendados:

RASCUNHO
AGUARDANDO_APROVACAO
APROVADA
AJUSTES_SOLICITADOS
EM_APURACAO
EM_PRODUCAO
CONCLUIDA
CANCELADA
ARQUIVADA

Botão:

Enviar para aprovação

Editor recebe na fila correspondente.

Editor poderá:

APROVAR
SOLICITAR AJUSTES
REJEITAR

Solicitar ajustes exige comentário.

Rejeição exige motivo.

Aprovação deverá registrar:

pauta;
versão;
aprovador;
timestamp;
comentário opcional.

Uma alteração crítica realizada depois da aprovação poderá invalidar a aprovação.

Isso deverá ser determinado pela regra do workflow.

==================================================
ETAPA 5 — KANBAN DA REDAÇÃO
==================================================

Implementar Kanban REAL.

Adicionar opção na navegação/editorial:

Kanban

Rota sugerida:

/kanban

ou integrar em /pautas utilizando seletor:

Lista | Kanban | Calendário

Colunas:

Ideias
Rascunho
Aguardando aprovação
Aprovada
Apuração
Produção
Revisão
Aprovada para publicação
Agendada
Publicada

As colunas devem ser configuráveis.

CARD:

Título
Editoria
Prioridade
Responsável
Prazo
Tipo
Status
Indicadores de bloqueio

Permitir drag-and-drop.

IMPORTANTE:

Drag-and-drop NÃO pode alterar estado apenas visualmente.

Fluxo:

drag
↓
validar permissão
↓
validar workflow
↓
persistir no backend
↓
auditar
↓
confirmar interface

Se backend recusar:

reverter card.

Filtros:

responsável
editoria
status
prioridade
data
tipo
tag

==================================================
ETAPA 6 — AGENDA EDITORIAL E MESA DA SEMANA
==================================================

A tela /agenda já existe.

Não substituí-la.

Adicionar visualizações:

DIA
SEMANA
MÊS
MESA DA SEMANA

MESA DA SEMANA deverá possuir:

SEGUNDA
TERÇA
QUARTA
QUINTA
SEXTA
SÁBADO
DOMINGO

Mostrar em cada dia:

pautas;
entrevistas;
gravações;
programas;
publicações;
deadlines;
coletivas;
eventos;
tarefas críticas.

Permitir drag-and-drop entre dias.

Ao mover:

validar;
atualizar prazo/data;
persistir;
auditar;
notificar responsáveis.

Criar opção:

“Hoje”

e navegação:

Semana anterior
Semana atual
Próxima semana

==================================================
ETAPA 7 — GESTÃO DE MATÉRIAS
==================================================

Transformar /materias em módulo operacional.

Adicionar:

+ Nova matéria

Uma matéria poderá ser criada:

A) independente;

B) a partir de uma pauta.

Quando originada de pauta:

herdar contexto relevante.

Não duplicar dados desnecessariamente.

Campos:

Título
Linha fina
Chapéu
Corpo
Autor
Coautores
Editoria
Tags
Imagem
Legenda
Crédito
SEO
Status
Pauta vinculada

Workflow:

Rascunho
Em redação
Aguardando revisão
Ajustes solicitados
Revisão jurídica
Aprovada
Agendada
Publicada
Atualizada
Despublicada

==================================================
ETAPA 8 — FILA REAL DE APROVAÇÕES
==================================================

A tela /aprovacoes atualmente deve passar a consumir registros reais.

Separar:

PAUTAS
MATÉRIAS
CORREÇÕES
JURÍDICO

Mostrar:

tipo;
título;
autor;
responsável;
editoria;
prioridade;
tempo aguardando;
deadline;
risco;
versão.

Ordenar por:

urgência;
SLA;
prazo;
prioridade.

Ao abrir uma aprovação:

mostrar conteúdo;
histórico;
checklist;
comentários;
versão;
diferenças.

AÇÕES:

Aprovar
Solicitar ajustes
Rejeitar

Nunca aprovar apenas no frontend.

Backend deve validar capability.

==================================================
ETAPA 9 — CORREÇÕES
==================================================

Criar módulo:

/correcoes

Permitir solicitar correção de matéria publicada.

Campos:

matéria;
tipo;
descrição;
evidência;
solicitante;
prioridade.

TIPOS:

Erro factual
Ortografia
Atualização
Legal
Privacidade
Crédito
Outro

Fluxo:

SOLICITADA
↓
EM_ANALISE
↓
APROVADA
↓
APLICADA

ou:

REJEITADA

Correção substancial deverá:

criar nova versão;
preservar anterior;
registrar nota;
exigir nova aprovação quando regra determinar.

==================================================
ETAPA 10 — TRANSCRIÇÃO DE ÁUDIO E VÍDEO
==================================================

Criar módulo:

/transcricoes

Permitir:

upload de áudio;
upload de vídeo;
selecionar asset existente;
transcrever.

FORMATOS:

MP3
WAV
M4A
AAC
MP4
MOV
WEBM

Pipeline:

UPLOAD
↓
VALIDAÇÃO
↓
ARMAZENAMENTO
↓
FFmpeg
↓
EXTRAÇÃO/NORMALIZAÇÃO DE ÁUDIO
↓
JOB DE TRANSCRIÇÃO
↓
SEGMENTAÇÃO
↓
RESULTADO EDITÁVEL

Tecnologia recomendada:

FFmpeg para processamento.

Criar camada:

TranscriptionProvider

para evitar dependência fixa.

Implementações possíveis:

ExternalTranscriptionProvider

ou

WhisperProvider / faster-whisper

quando houver infraestrutura adequada.

Não acoplar UI diretamente ao provedor.

TRANSCRIÇÃO deverá possuir:

texto;
timestamps;
segmentos;
speaker quando disponível;
confidence;
idioma;
status.

STATUS:

QUEUED
PROCESSING
COMPLETED
FAILED
CANCELLED

Interface:

player
+
transcrição sincronizada.

Clique em um trecho:

player vai para timestamp.

Clique no tempo:

salta para aquele ponto.

Permitir:

editar texto;
buscar;
copiar;
selecionar trecho;
criar citação;
enviar trecho para pauta;
enviar trecho para matéria;
marcar trecho importante.

Nunca substituir gravação original.

================================
TESTES TRANSCRIÇÃO
================================

áudio curto;
áudio longo;
vídeo;
arquivo corrompido;
upload interrompido;
job falhando;
retry;
acentuação pt-BR;
timestamp;
edição posterior;
reload;
dois jobs simultâneos.

==================================================
ETAPA 11 — TELEPROMPTER PROFISSIONAL
==================================================

Criar módulo:

/teleprompter

O teleprompter poderá abrir:

texto manual;
matéria;
roteiro;
rundown;
texto vinculado à pauta.

Interface deve ser extremamente limpa.

MODO EDIÇÃO:

Título
Texto
Notas
Marcadores

MODO TELEPROMPTER:

tela preta ou tema configurável;
texto de alto contraste;
fullscreen;
rolagem suave.

Controles:

INICIAR
PAUSAR
CONTINUAR
VOLTAR AO INÍCIO

velocidade:
0.5x até escala configurável

fonte:
menor/maior

espaçamento:
configurável

largura:
configurável

modo espelho:
horizontal

fullscreen

atalhos de teclado.

ATALHOS:

SPACE = play/pause
↑ = acelerar
↓ = reduzir
← = voltar
→ = avançar
F = fullscreen
M = mirror
ESC = sair fullscreen

Implementar com:

requestAnimationFrame

ou solução de animação confiável.

Não implementar teleprompter com simples setInterval instável.

Usar Fullscreen API.

Quando suportado:

Screen Wake Lock API

para impedir que a tela apague.

Salvar configurações do usuário.

IMPORTANTE:

Se conexão cair durante execução, o texto atual deverá continuar disponível localmente.

NÃO carregar texto continuamente pela rede durante apresentação.

==================================================
ETAPA 12 — RUNDOWN / ESPELHO DO PROGRAMA
==================================================

Adicionar módulo extremamente importante para rádio, vídeo e jornal ao vivo.

Rota:

/rundown

Criar programa.

Campos:

nome;
data;
início;
fim;
editor/produtor;
status.

Dentro do programa:

BLOCO A
BLOCO B
BLOCO C
...

Itens poderão ser:

ABERTURA
NOTÍCIA
VT
ENTREVISTA
ÁUDIO
AO VIVO
CHAMADA
BREAK
PUBLICIDADE
ENCERRAMENTO
TELEPROMPTER
OUTRO

Cada item:

ordem;
título;
tipo;
texto;
responsável;
duração planejada;
duração real;
arquivo;
observação;
status.

Calcular automaticamente:

TEMPO TOTAL
TEMPO RESTANTE
TEMPO EXCEDIDO

Permitir drag-and-drop.

Alteração deverá persistir imediatamente.

Adicionar:

modo execução.

Durante programa:

marcar item como:

PRÓXIMO
NO AR
CONCLUÍDO
PULADO

Atualizar rundown em realtime.

Integrar roteiro de cada item ao Teleprompter.

==================================================
ETAPA 13 — APURAÇÃO
==================================================

Adicionar ao Workspace da pauta:

Notas
Fontes
Entrevistas
Documentos
Evidências
Fact-check

Notas podem ser:

FATO
HIPÓTESE
PERGUNTA
CITAÇÃO
DADO
PENDÊNCIA
ALERTA

Permitir vincular cada nota a uma fonte.

Fact-check:

PENDENTE
CONFIRMADO
CONTESTADO
INCONCLUSIVO

Itens contestados podem bloquear aprovação.

==================================================
ETAPA 14 — FONTES
==================================================

Implementar:

/fontes

Campos:

nome;
organização;
cargo;
telefone;
email;
temas;
tags;
observações;
confidencialidade;
consentimento;
histórico.

Níveis:

PÚBLICA
INTERNA
CONFIDENCIAL
PROTEGIDA

Não mostrar telefone/e-mail para usuários sem capability.

Acesso a fonte confidencial deve gerar AuditEvent.

==================================================
ETAPA 15 — NOTIFICAÇÕES
==================================================

Criar notificações reais para:

pauta atribuída;
pauta alterada;
prazo alterado;
aprovação solicitada;
aprovação concedida;
ajustes solicitados;
matéria enviada;
comentário;
menção;
transcrição pronta;
upload pronto;
correção;
breaking news;
rundown alterado.

Evitar duplicações.

==================================================
ETAPA 16 — DASHBOARD REAL
==================================================

Conectar dashboard existente ao banco/API.

Cards deverão mostrar valores reais:

Pautas em andamento
Matérias em produção
Aguardando revisão
Prazos em atenção

Adicionar:

Minhas tarefas
Agenda de hoje
Aprovações
Transcrições processando
Programas de hoje
Breaking News

Não usar números mockados.

==================================================
ETAPA 17 — BUSCA GLOBAL
==================================================

Busca deverá encontrar:

pautas;
matérias;
fontes autorizadas;
transcrições;
mídias;
rundowns;
programas;
documentos.

Nunca retornar conteúdo confidencial para usuário sem autorização.

==================================================
ETAPA 18 — REALTIME
==================================================

Utilizar WebSocket/SSE ou infraestrutura realtime já existente.

Aplicar em:

Kanban;
aprovações;
rundown;
notificações;
status;
comentários.

Eventos devem conter:

eventId
type
entityId
timestamp
version

Suportar reconexão.

Nunca duplicar evento ao reconectar.

==================================================
MODELO DE DADOS
==================================================

REUTILIZE entidades existentes.

Adicione somente o que faltar.

Principais entidades:

User
Role
Permission
Assignment
AssignmentVersion
Story
StoryVersion
WorkflowInstance
Approval
Task
Source
Interview
Evidence
MediaAsset
MediaVariant
Transcription
TranscriptionSegment
Correction
Notification
AuditEvent
Rundown
RundownBlock
RundownItem
TeleprompterScript
TeleprompterSession

Não crie tabelas duplicando entidades já existentes.

==================================================
API
==================================================

Utilize padrão existente.

Endpoints conceituais:

POST /v1/assignments
PATCH /v1/assignments/:id
GET /v1/assignments/:id
POST /v1/assignments/:id/submit
POST /v1/assignments/:id/approve
POST /v1/assignments/:id/request-changes
POST /v1/assignments/:id/reject
POST /v1/assignments/:id/transition

GET /v1/calendar
GET /v1/kanban

POST /v1/transcriptions
GET /v1/transcriptions/:id
POST /v1/transcriptions/:id/retry
PATCH /v1/transcriptions/:id

POST /v1/teleprompter/scripts
PATCH /v1/teleprompter/scripts/:id

POST /v1/rundowns
GET /v1/rundowns/:id
PATCH /v1/rundowns/:id
POST /v1/rundowns/:id/blocks
POST /v1/rundowns/:id/items
POST /v1/rundowns/:id/reorder

Não copiar esses endpoints cegamente se o projeto já possui convenção diferente.

Adapte ao padrão existente.

==================================================
AUDITORIA
==================================================

Registrar:

pauta criada;
pauta alterada;
pauta enviada;
pauta aprovada;
pauta rejeitada;
prazo alterado;
responsável alterado;
matéria criada;
matéria enviada;
matéria aprovada;
correção;
transcrição iniciada;
transcrição concluída;
rundown alterado;
permissão alterada.

AuditEvent deverá ser imutável para usuários comuns.

==================================================
SEGURANÇA
==================================================

BACKEND é autoridade.

Nunca utilizar apenas:

if role === 'admin'

como mecanismo de segurança.

Criar capabilities.

Exemplos:

assignment.create
assignment.edit
assignment.approve
assignment.cancel

story.create
story.edit
story.review
story.approve
story.publish

transcription.create
transcription.view
transcription.edit

rundown.create
rundown.edit
rundown.run

source.view
source.confidential.view

audit.view

==================================================
TESTES OBRIGATÓRIOS POR ETAPA
==================================================

Após CADA etapa execute:

lint
typecheck
unit
integration
build

E2E relacionados à funcionalidade.

Se projeto usar npm:

npm run lint
npm run typecheck
npm test
npm run test:integration
npm run test:e2e
npm run build

Adapte aos scripts reais.

Nunca crie scripts falsos para retornar sucesso.

==================================================
E2E 1 — PAUTA
==================================================

Editor cria pauta.

↓
atribui repórter

↓
envia para aprovação

↓
editor-chefe aprova

↓
pauta entra em apuração

↓
repórter cria matéria

Todos os dados precisam persistir.

==================================================
E2E 2 — AJUSTES
==================================================

Repórter envia pauta.

Editor solicita ajustes.

Comentário obrigatório.

Repórter corrige.

Reenvia.

Editor aprova.

Histórico preservado.

==================================================
E2E 3 — KANBAN
==================================================

Pauta está em:

APROVADA

Usuário autorizado arrasta para:

EM APURAÇÃO

Backend confirma.

Outro navegador recebe atualização realtime.

==================================================
E2E 4 — AGENDA
==================================================

Pauta agendada para quarta.

Mover para quinta.

Verificar:

banco;
agenda;
dashboard;
kanban;
histórico;
notificação.

==================================================
E2E 5 — TRANSCRIÇÃO
==================================================

Upload MP4.

↓
FFmpeg extrai áudio

↓
job inicia

↓
transcrição completa

↓
texto aparece

↓
clicar timestamp

↓
player vai ao ponto correto.

==================================================
E2E 6 — TELEPROMPTER
==================================================

Criar script.

Abrir teleprompter.

Fullscreen.

Iniciar.

Alterar velocidade.

Pausar.

Reconectar após perda de internet.

Texto não pode desaparecer.

==================================================
E2E 7 — RUNDOWN
==================================================

Criar programa.

Criar blocos A/B/C.

Adicionar itens.

Reordenar.

Abrir em segundo navegador.

Mudança deverá aparecer em realtime.

Executar item.

Abrir texto no Teleprompter.

==================================================
RESPONSIVIDADE
==================================================

Testar:

320
375
390
768
1024
1366
1440
1920

Teleprompter deverá funcionar prioritariamente em:

desktop;
notebook;
tablet;
monitor externo.

Kanban mobile deverá usar:

scroll horizontal controlado

ou

visão alternativa por coluna.

==================================================
ESTADOS OBRIGATÓRIOS
==================================================

Toda nova tela/componente assíncrono deverá possuir:

loading;
empty;
error;
success;
offline quando necessário.

Nunca deixar tela branca.

Nunca deixar spinner infinito.

==================================================
REGRA DE DUPLO CLIQUE
==================================================

Ações:

Criar
Aprovar
Rejeitar
Publicar
Enviar
Transcrever

devem possuir proteção contra execução duplicada.

Usar idempotência no servidor onde necessário.

==================================================
DEFINITION OF DONE
==================================================

Uma funcionalidade somente poderá ser considerada pronta quando:

[ ] frontend implementado
[ ] backend implementado
[ ] banco implementado
[ ] migration criada
[ ] validação implementada
[ ] autorização implementada
[ ] auditoria implementada
[ ] loading implementado
[ ] empty state implementado
[ ] erro implementado
[ ] responsivo
[ ] teste unitário
[ ] teste integração
[ ] teste E2E
[ ] lint
[ ] typecheck
[ ] build
[ ] sem regressão
[ ] documentação atualizada

==================================================
ORDEM DE IMPLEMENTAÇÃO
==================================================

Execute nesta ordem:

FASE 0
Auditoria técnica

FASE 1
Criação de pautas

FASE 2
Workspace da pauta

FASE 3
Edição/versionamento

FASE 4
Aprovação de pautas

FASE 5
Kanban

FASE 6
Agenda/Mesa da Semana

FASE 7
Matérias

FASE 8
Fila de aprovações

FASE 9
Correções

FASE 10
Mídia/transcrição

FASE 11
Teleprompter

FASE 12
Rundown

FASE 13
Apuração/fontes/fact-check

FASE 14
Notificações/realtime

FASE 15
Dashboard/busca/auditoria final

==================================================
COMPORTAMENTO DO AGENTE
==================================================

NÃO tente implementar as 15 fases de uma única vez.

Execute UMA FASE por vez.

Antes de cada fase:

1. explique o que encontrou;
2. liste arquivos que serão alterados;
3. liste migrations;
4. liste endpoints;
5. liste riscos.

Implemente.

Depois:

1. execute testes;
2. corrija erros;
3. execute novamente;
4. faça teste de regressão;
5. atualize documentação.

Somente então avance.

==================================================
RELATÓRIO OBRIGATÓRIO
==================================================

Ao final de cada fase responda:

## FASE X

### Implementado

### Frontend alterado

### Backend alterado

### Banco/migrations

### APIs

### Segurança

### Testes executados

### PASSOU

### FALHOU

### Pendências

### Próxima fase

Nunca escreva:

“Tudo funcionando”

sem apresentar evidência dos testes.

==================================================
INSTRUÇÃO PARA COMEÇAR
==================================================

Agora NÃO comece pelo Teleprompter.

NÃO comece pelo Kanban.

NÃO comece criando componentes aleatórios.

Primeiro execute a FASE 0.

Audite o projeto atual.

Leia integralmente os documentos.

Identifique exatamente o que já está implementado.

Verifique particularmente:

/
/pautas
/materias
/aprovacoes
/agenda
/admin
/auditoria

Descubra quais telas são somente visuais e quais já possuem backend.

Crie:

docs/EVOLUTION_IMPLEMENTATION_STATUS.md

docs/EVOLUTION_REQUIREMENTS_MATRIX.md

docs/EVOLUTION_TECHNICAL_AUDIT.md

Execute os testes existentes.

Apresente o relatório.

Somente depois comece a FASE 1 — CRIAÇÃO REAL DE PAUTAS.