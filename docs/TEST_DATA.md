# Dados locais de teste

Cadastro fictício solicitado em 16/10/2026. As contas e registros existentes foram preservados. As dez novas contas receberam a senha informada pelo usuário na execução; a senha não fica embutida no código ou nesta documentação.

| Perfil | E-mail |
|---|---|
| Editor-chefe | chefe@newsroom.test |
| Editor | editor@newsroom.test |
| Repórter | reporter@newsroom.test |
| Produtor | produtor@newsroom.test |
| Foto e vídeo | midia@newsroom.test |
| Social | social@newsroom.test |
| Jurídico | juridico@newsroom.test |
| Freelancer | freelancer@newsroom.test |
| Administrador | admin@newsroom.test |
| Leitor executivo | executivo@newsroom.test |

Para experimentar criação e edição em todas as editorias, entre como editor-chefe. Editor/repórter/produtor/freelancer atuam nos exemplos de Política conforme as permissões existentes. Jurídico tem uma matéria em revisão jurídica. Os demais perfis mantêm suas restrições; o cadastro não implementa módulos ainda pendentes nem transforma administração técnica em autoridade editorial.

Foram adicionadas 13 pautas (todos os tipos de conteúdo, cinco prioridades e oito editorias), 11 matérias (rascunho, apuração, redação, revisão, ajustes, jurídico, aprovada, agendada, publicada, arquivada e despublicada), cinco fontes fictícias (uma confidencial), 13 tarefas e 13 notas. Há tarefas pendentes, concluídas e uma vencida. A criação gera também notificações, auditoria e versões reais pelos serviços existentes. Conteúdo publicado é identificado como fictício e aparece somente no site local; não houve envio a serviços externos. Agendamento fica para 48 horas após o cadastro e respeita embargo de 24 horas.

Todos os novos nomes/conteúdos são identificados com `[TESTE]`; e-mails usam domínios de teste, sem contatos reais. Fontes passam pela criptografia existente. O banco foi copiado de forma consistente para `data/backups/before-demo-1792178553016.sqlite` antes da inclusão.

O script é uma operação explícita, independente de inicialização/migrations:

```powershell
$env:DEMO_PASSWORD = Read-Host 'Senha das novas contas de teste' -MaskInput
try { npm.cmd run db:seed:demo }
finally { Remove-Item Env:DEMO_PASSWORD }
```

O comando lê `.env.local`, preservando variáveis já exportadas. Reexecução reconhece o evento demo.seed.completed e não duplica dados nem redefine senhas. Colisão com um e-mail existente antes do primeiro cadastro interrompe a operação sem alterar essa conta. Erros provocam rollback da inclusão. NODE_ENV=production é recusado. Nenhuma senha padrão é aplicada a usuários reais.

Validação: lint e typecheck aprovados; 50 testes de integração, incluindo criação completa, rollback, login de cada perfil, preservação de dados anteriores, confidencialidade e reexecução sem duplicação. Os dez logins também foram conferidos na API do servidor local. No Microsoft Edge, o editor-chefe entrou, abriu uma pauta e seu formulário de edição; a API confirmou 13 pautas fictícias e 11 matérias fictícias. Banco íntegro, sem violações de FK. Comparação com backup confirmou preservação dos dois usuários anteriores (inclusive hashes de senha) e da matéria anterior. Totais locais após a inclusão: 12 usuários, 13 pautas e 12 matérias.
