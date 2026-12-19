# Hallel: MVP do ministério de louvor (design)

**Data:** 2026-12-18
**Autor:** Matheus (líder do louvor), com brainstorm assistido
**Status:** aprovado em 2026-12-19

## 1. Intenção e o porquê

O Hallel é um app para a igreja ajudar os ministérios a se organizarem. O primeiro passo funcional é o **ministério de louvor**, liderado pelo autor. Os outros ministérios entram depois, reaproveitando a mesma base.

Hoje o líder monta tudo à mão, com um mês de antecedência: a escala de cada culto, as músicas, a cifra **no tom do dia**, a letra para o vocal e o áudio da versão. Ele incentiva o uso do Moises para isolar instrumentos e, para os membros mais velhos, manda o áudio já transposto. Tudo isso fica no Google Drive, com **um arquivo por tom** e pastas organizadas manualmente. Isso dá trabalho para o líder e não facilita a vida de quem é escalado. As disponibilidades também precisam ser cobradas uma a uma.

O Hallel resolve isso assim:
- **Cada música é cadastrada uma vez**, no tom original, com a cifra e o áudio original.
- O **tom é escolhido na escala**, e o app entrega a cifra, a letra e o áudio já naquele tom.
- Os membros **marcam a própria disponibilidade**, **confirmam presença** e **trocam entre si**, sem o líder precisar cobrar.

Motivos do autor:
1. Não gerar custo para a igreja (custo mensal zero).
2. Portfólio para estágio. O back-end em **Python** foi escolhido também para comprovar Python em vagas de back-end, dados e IA.

## 2. Objetivos, não-objetivos e anti-objetivos

### Objetivos do MVP

- Login próprio com e-mail e senha, e perfil com data de nascimento.
- Entrada no ministério por convite (código ou link) e aprovação do líder.
- Funções por membro: cada membro pode ter várias.
- Cultos:
  - cultos de domingo (9h e 18h30) gerados automaticamente;
  - cultos especiais criados pelo líder, com título.
- Disponibilidade marcada pelo membro ao longo do ano.
- Montagem da escala pelo líder:
  - em cada função, aparecem só os disponíveis;
  - em especiais de última hora, o líder escala qualquer um que tenha a função.
- Escala publicada, com confirmação de presença, pedido de troca e registro de ausência.
- Roteiro musical da escala: prelúdio, cânticos e poslúdio, em ordem, com o tom do dia.
- Repertório:
  - enviar a cifra em .docx (uma ou várias de uma vez) ou colar o texto, no formato que o líder já usa;
  - transposição automática;
  - letra sem acordes para o vocal;
  - áudio original com mudança de tom no aparelho;
  - botão "Abrir no Moises".
- Avisos dentro do app, com notificação no celular.
- Aniversariantes do mês, visíveis para o líder.

### Não-objetivos (fora do MVP)

- Telas para outros ministérios. O modelo de dados já os prevê.
- Separar faixas de instrumentos (isso é trabalho do Moises).
- Envio automático por WhatsApp (é pago).
- Chat interno.
- Mais de uma igreja.
- Papéis intermediários entre líder e membro.
- Campo de hinário ou número: o líder mantém um padrão no nome da música.
- Modo offline completo. Fica para depois do MVP, mas a arquitetura não deve impedir.
- Recursos de dados e IA, como estatísticas de repertório e sugestões. Ficam para depois e não entram no MVP.

### Anti-objetivos (fracasso mesmo que "funcione")

- Ficar difícil para os membros mais velhos. Simplicidade é critério de toda tela, sem perder qualidade: letra grande, poucos toques até a cifra e o áudio do dia, e nada para configurar.
- Gerar custo mensal para a igreja.
- Fazer o líder voltar a trabalhar à mão por tom.

## 3. Usuários e papéis

- **Líder:** só um por ministério no MVP (o autor). É o único que cria e edita cultos, escalas, músicas e cifras, e aprova membros. O líder também pode ser escalado.
- **Membro:** vê as escalas publicadas e o repertório do ministério (só leitura). Marca disponibilidade, confirma presença, pede e aceita trocas e registra ausência.
- **Tamanho:** cerca de 30 membros e menos de 100 músicas, com no máximo uma música nova por mês.

## 4. Fluxos principais

### 4.1 Entrada

1. A pessoa cria uma conta com nome, e-mail, senha e data de nascimento.
2. Ela informa o código ou abre o link de convite do ministério.
3. Fica com status **pendente**, e o líder é avisado.
4. O líder aprova e define as funções da pessoa. A partir daí, ela fica **ativa**.

Se o código vazar, ninguém entra sem aprovação. O líder pode trocar o código a qualquer momento.

**Recuperação de senha:**
- **"Esqueci minha senha":** envia por e-mail um link de uso único, que expira em pouco tempo.
- **E-mail que envia:** uma conta Gmail criada só para o Hallel, usando SMTP com senha de app. É grátis e o limite é de cerca de 500 envios por dia.
- **Alternativa:** o líder também pode gerar o link de nova senha no app e mandar pelo WhatsApp, para quem não acessa o e-mail.

No iPhone, a notificação só funciona com o app adicionado à tela de início. Por isso, o primeiro acesso inclui um passo guiado para instalar o app e ativar os avisos.

### 4.2 Disponibilidade

- O app gera **dois cultos por domingo**, às **9h** e às **18h30**, com um horizonte de pelo menos 12 meses.
- O líder pode cancelar ou mudar o horário de um culto gerado.
- O membro marca a disponibilidade **por culto**, e não pelo dia.
- Um culto especial criado com antecedência pode ser marcado como **aceita disponibilidade** e, nesse caso, aparece para os membros marcarem.

### 4.3 Montagem e publicação da escala (só o líder)

1. O líder abre o culto e, para cada função, escolhe pessoas:
   - **Com disponibilidade aberta:** a lista mostra só quem marcou disponível.
   - **Escala direta** (especial de última hora): a lista mostra todos que têm a função.
2. Uma pessoa pode ocupar várias funções na mesma escala, como violão e vocal, ou baixo e ministração.
3. O líder monta o roteiro musical:
   - **Momentos:** prelúdio, cânticos e poslúdio.
   - **Ordem:** dentro de cada momento.
   - **Tom do dia:** o padrão é o tom original.
   - **Observação opcional:** por exemplo, "entra só voz e violão".
   - **Poslúdio:** repete uma das músicas dos cânticos daquele dia e, por padrão, herda o tom dela.
4. Enquanto está em **rascunho**, a escala só é vista pelo líder. Ao **publicar**, cada escalado recebe um aviso.
5. *Decisão do brainstorm:* o líder pode editar uma escala já publicada, sem que ela volte a rascunho.
   - Quem for **incluído** recebe aviso e fica com status pendente.
   - Quem for **removido** recebe aviso.
   - Se uma **música ou um tom mudar**, todos os escalados recebem um único aviso ("o roteiro mudou"), e as confirmações **não** voltam a pendente.

### 4.4 Confirmação, troca e ausência

- **Confirmação:** o escalado confirma presença. A escalação passa de **pendente** para **confirmada**.
- **Troca:**
  1. O escalado escolhe um ou mais colegas com a **mesma função** que **não estão escalados naquele culto**. A lista destaca quem marcou disponibilidade.
  2. Os colegas recebem o pedido. O **primeiro que aceitar** assume a vaga, e os outros pedidos são cancelados.
  3. O líder recebe um aviso. A troca vale sem precisar da aprovação dele.
- **Ausência:** se não houver troca, o escalado registra que não vai, e o líder é avisado para cobrir.

### 4.5 Repertório e cifras (só o líder edita)

1. O líder **envia um ou vários arquivos .docx de uma vez**, ou cola o texto. O formato é o que ele já usa, e o tom original vem da linha `Tom: X`:
   - acordes numa linha, alinhados por espaços sobre a letra;
   - seções entre colchetes, como `[Intro]`, `[Estrofe 1]` e `[Refrão]`;
   - linhas só de acordes, como as da introdução.
2. O app converte o texto para **ChordPro**, que vira a fonte única, e mostra uma **prévia editável** para corrigir alinhamentos.
   - O título da música vem do nome do arquivo, sem o trecho " - TOM X" (por exemplo, "Felicidade no Serviço - 410 CC"). O líder pode editar.
   - Cada música tem um campo **artista** (o intérprete da versão usada como referência), preenchido pelo líder no cadastro ou no rascunho da importação, já que o .docx não traz essa informação.
   - Na biblioteca do repertório, dá para buscar por título ou por artista.
   - Num envio em lote (cerca de 20 músicas no começo), cada arquivo vira um **rascunho** para revisar e salvar. Depois disso, as músicas entram aos poucos (até uma nova por mês).
   - **Por que .docx e não PDF:** o alinhamento depende dos espaços, e o .docx os guarda exatamente. Isso foi verificado com o arquivo real: Courier New, com os acordes na coluna certa. Ao extrair o texto do PDF, os espaços se perderam e os acordes ficaram fora de lugar. A leitura do .docx é feita na API, em Python.
3. O líder envia o **áudio original**, um por música.

O membro vê, para cada música da escala:
- a **cifra no tom do dia**, com uma opção de transpor só para si;
- a **letra sem acordes**;
- o **áudio no tom do dia**.

Regras de transposição:
- Transpõe acordes com baixo (`D/E`, `E/G#`, `E7/D`).
- Escolhe sustenido ou bemol pelo tom de destino (por exemplo, `Bb` em Fá, não `A#`).
- Preserva extensões como `7`, `m`, `sus` e `dim`.

Cifra de referência (exemplo real do líder): "Felicidade no Serviço", Tom E, com acordes como `E D/E A/E F#m B B7 C#m E7/D A# E/G# B/A`.

### 4.6 Áudio

- A mudança de tom acontece **no aparelho** (navegador), em tempo real, sem gerar um arquivo novo por tom.
- Acima de uns ±4 semitons a qualidade cai. O app pode avisar, mas não deve bloquear.
- **Abrir no Moises:** usa o compartilhamento nativo do celular (Web Share com arquivo), em que o Moises aparece se estiver instalado. Se o aparelho não suportar, o botão vira **baixar áudio**.
- *Decisão do brainstorm:* o arquivo compartilhado ou baixado é o **original**, porque o próprio Moises muda o tom. Quem não usa o Moises ouve no tom do dia pelo player do app. Gerar um arquivo já transposto para baixar fica para depois do MVP.
- Os áudios são privados do ministério. Só membros ativos acessam, por meio de links temporários.

### 4.7 Avisos

Os avisos aparecem numa lista dentro do app e chegam como notificação no celular (Web Push). Eventos que geram aviso:
- escala publicada;
- pedido de troca recebido;
- troca concluída (para o líder e os envolvidos);
- ausência registrada (para o líder);
- novo membro pendente (para o líder);
- lembrete do culto na véspera.

## 5. Modelo de dados

```
Pessoa           id, nome, email (único), senha_hash, nascimento, criado_em
Ministério       id, nome, código_convite (único, regenerável)
Membro           pessoa_id × ministério_id · papel (líder|membro) · status (pendente|ativo|removido)
Função           id, ministério_id, nome            ex.: Baixo, Violão, Teclado, Bateria, Vocal, Ministração
MembroFunção     membro_id × função_id

Culto            id, data_hora, título?, tipo (domingo|especial), aceita_disponibilidade (bool)
Disponibilidade  pessoa_id × culto_id
Escala           id, culto_id × ministério_id (único) · status (rascunho|publicada)
Escalação        id, escala_id, pessoa_id, função_id · status (pendente|confirmada|ausente)
                 → única por (escala, pessoa, função); uma pessoa pode ter várias linhas na mesma escala
PedidoDeTroca    id, escalação_id, solicitante_id, status (aberto|aceito|cancelado), criado_em
PedidoDeTrocaAlvo pedido_id × colega_id · resposta (pendente|aceito|recusado)

Música           id, ministério_id, título, artista, tom_original, cifra_chordpro, áudio_chave?
MúsicaNaEscala   id, escala_id, música_id, momento (prelúdio|cânticos|poslúdio), ordem, tom, observação?

Aviso            id, pessoa_id, tipo, texto, link, lido (bool), criado_em
AssinaturaPush   id, pessoa_id, endpoint, chaves, criado_em      (uma por aparelho)
```

Decisões do modelo:
- **A disponibilidade é da pessoa, não do ministério.** Quando outros ministérios entrarem, o app poderá avisar se alguém está escalado em dois no mesmo culto.
- **Culto é da igreja, e Escala é a parte de um ministério naquele culto.** Por isso, outros ministérios só criam a própria escala para o mesmo culto.
- **O tom fica na MúsicaNaEscala, não na Música.** A mesma música pode ser tocada em tons diferentes, dependendo de quem ministra.
- **A troca troca a pessoa da Escalação.** Quem aceita assume a mesma função, e quem pediu sai daquela linha.

## 6. Abordagens consideradas

| Caminho | Resumo | Prós | Contras | Decisão |
|---|---|---|---|---|
| A | App web instalável + Supabase (banco, login e regras no banco) | Mais rápido até o MVP, custo zero, sem servidor que "dorme" | Back-end em estilo plataforma, que mostra menos um framework de back-end tradicional | Descartado |
| B | App nativo (React Native) + Supabase | "App de loja", com notificação mais confiável no iPhone | US$ 99 por ano na App Store quebra o custo zero, e a mudança de tom do áudio fica mais difícil | Descartado |
| **C** | **App web instalável + API própria no Google Cloud Run + Postgres gratuito + R2** | Back-end tradicional no portfólio, custo zero no Cloud Run (2 milhões de pedidos por mês grátis) | Mais trabalho, segurança de login por conta própria, alguns segundos de espera no primeiro acesso depois de um tempo parado | **Escolhido** |

**Linguagem do back-end: Python + FastAPI.** É escolha do autor, por portfólio em back-end, dados e IA. Também foram consideradas Java + Spring Boot (primeiro acesso mais lento no Cloud Run), C# + .NET e TypeScript + NestJS.

## 7. Como foi decidido construir

**Front-end:**
- App web instalável (PWA) em React + TypeScript (Vite), com manifest e service worker.
- Hospedado como site estático gratuito (Cloudflare Pages).

**API:**
- Python + FastAPI no **Google Cloud Run**, com mínimo de zero instâncias.
- Todo acesso aos dados passa pela API. As regras de permissão (líder e membro, ministério do usuário, dono da escalação) ficam na API.

**Banco:**
- **Postgres no Neon (plano gratuito):** 1 GB, desliga depois de 5 minutos parado e volta em centenas de milissegundos, sem pausa semanal.
- As migrações são versionadas no repositório.

**Áudios:**
- **Cloudflare R2** (10 GB grátis, sem custo de download).
- O líder envia o áudio direto ao R2 por um link assinado que a API gera. Os membros tocam o áudio por um link assinado temporário. O bucket não é público.

**Autenticação:**
- Própria, com e-mail e senha.
- Senha guardada com hash forte (Argon2 ou bcrypt).
- Sessão segura, com limite de tentativas no login.

**Notificações:** Web Push com chaves VAPID, enviado pela API.

**E-mail:** SMTP de uma conta Gmail própria do Hallel, com senha de app guardada como segredo do Cloud Run. Só é usado para recuperar a senha.

**Tarefas agendadas:**
- Feitas pelo Cloud Scheduler (3 tarefas grátis por conta): lembrete na véspera e geração ou renovação dos domingos.
- Se faltar tarefa, a alternativa é um cron do GitHub Actions chamando a API.

**Fuso horário:** America/Sao_Paulo.

**Qualidade:**
- Testes automatizados no back-end (pytest) e no front-end.
- Integração contínua no GitHub Actions.
- `/security-review` durante o desenvolvimento e uma auditoria de segurança perto do deploy.

**Custo-alvo:** R$ 0 por mês.

## 8. Restrições

- **Custo zero por mês.** Só são aceitos gastos opcionais, pagos pelo autor e decididos à parte (por exemplo, um domínio).
- **Repositório público (GitHub).**
  - Nenhum segredo vai para o código.
  - As bibliotecas usadas precisam ter licença compatível.
  - Os áudios e as cifras ficam **fora do repositório**: são material com direitos autorais, de uso interno do ministério.
- **Interface em português (pt-BR).**
- **Acessível a membros mais velhos:**
  - texto grande e com bom contraste;
  - alvos de toque grandes;
  - o caminho até a cifra e o áudio do próximo culto tem que ser direto.
- **Uso principal no celular:** Android e iPhone.

## 9. Fica a cargo de quem construir

- Estrutura de pastas e organização do repositório: monorepo com `frontend/` e `backend/`.
- Biblioteca de ORM e migrações (por exemplo, SQLAlchemy + Alembic) e de validação.
- Formato da sessão: cookie httpOnly ou token. Priorizar mesma origem entre o site e a API, por exemplo com um proxy `/api` no Cloudflare, para evitar problemas de cookie entre domínios.
- Região do Cloud Run, confirmando se o nível gratuito vale na região escolhida.
- Biblioteca de mudança de tom do áudio no navegador. Precisa de qualidade aceitável para música e licença compatível com repositório público.
- Onde ficam o leitor de cifra e o transpositor. A leitura do .docx é feita na API (Python). A conversão para ChordPro pode ficar na API, e o transpositor no front-end, para a troca de tom ser instantânea. Os dois precisam de testes extensos, usando "Felicidade no Serviço" como caso real.
- Detalhes visuais e de navegação. Usar a skill de UI/UX do projeto, respeitando o anti-objetivo de simplicidade.
- Ordem de construção e divisão em etapas.

## 10. Decisões tomadas depois da revisão do documento

**Respondidas pelo autor:**
- São dois cultos por domingo (9h e 18h30), e a disponibilidade é marcada por culto.
- A recuperação de senha é feita por e-mail, enviado de um Gmail próprio do Hallel (custo zero).
- As cifras entram aos poucos, com um lote inicial de cerca de 20, a partir de .docx.

**Decididas no brainstorm (podem ser revistas):**
- O áudio enviado ao Moises ou baixado é o original. O tom do dia vale só no player do app.
- Uma escala publicada pode ser editada, e os afetados recebem aviso (regras em 4.3).
- O líder pode gerar o link de nova senha como alternativa ao e-mail.
- O título da música vem do nome do arquivo .docx.

**Pedido do autor na aprovação:** a música tem um campo **artista**, e a biblioteca permite buscar por título ou por artista.

**Sem pendências que impeçam o planejamento.**

## 11. Identidade visual e navegação (rodada de design, 2026-12-19)

Decidido com o autor depois de ver as telas em celular. As maquetes ficam em `docs/design/`: `inicio-m3.html`, `membros-m3.html` e `mapa-navegacao.html`. O mapa vale pela estrutura; o acabamento dele é o antigo.

### Base

- **Sistema de design:** Material 3, o mesmo dos apps Android que os membros já usam. Os componentes, medidas e estados seguem o padrão oficial, sem linguagem visual inventada.
- **Cores:** esquema *Fidelity* gerado pela biblioteca oficial (`@material/material-color-utilities`), com semente **#037751** (verde do logo da PIBSC). O cartão da próxima escala usa esse verde exato.
  - **Modo claro:** superfícies quase brancas com leve toque de verde.
  - **Modo escuro:** neutro, o padrão do M3. O escuro em verde foi testado e descartado.
- **Vermelho do tom:** o tom de cada música aparece **só como letra, em vermelho** (#C00002 no claro, #FF5542 no escuro), o vermelho da cruz da igreja. É a marca registrada do app. Nos acordes da cifra, o mesmo vermelho.
- **Letra:** Figtree (arredondada, letras abertas; a Roboto foi trocada por parecer genérica), com a escala de tipo do M3 **um passo acima** (corpo de 18px), pensando nos membros mais velhos. A marca usa Outfit. As duas hospedadas junto do app, sem depender do Google Fonts.
- **Ícones:** Material Symbols (arredondados). Entram como SVG no código, só os usados.

- **Marca:** "hallel" em minúsculas (fonte Outfit), em que os dois pares de "l" viram barras de volume, como um equalizador; a última barra tem o vermelho do tom. O ícone do app são as quatro barras sobre o verde-escuro. Proposta B de `docs/design/marca-hallel.html`, escolhida em 2026-12-19.
- **Telas de conta** (entrar, criar conta, recuperar senha, nova senha, convite, entrar no ministério, aguardando aprovação): fundo inteiro no verde-escuro do logo (#04422c). Entrar mostra só a marca no topo verde com ondas (sem título "Entrar" nem "Louvor PIBSC") e o formulário num painel claro que sobe por cima delas. As outras telas são todas verdes, com o título branco no centro e sem seta de voltar (o caminho de volta é um link no próprio formulário, como "Já tenho conta" ou "Voltar para entrar"); título e formulário ficam centralizados na altura. O painel claro fica só no Entrar. Campos com ícone à esquerda e rótulo que flutua para a borda. Criar conta pede a senha duas vezes.

### Navegação

- **Barra de abas embaixo**, com o que é usado toda semana: Início, Escalas, Repertório e Avisos; o líder ganha **Ministério**. As abas entram conforme cada plano entrega a tela.
- **Menu ≡ (gaveta lateral)** para o ocasional: cabeçalho com nome e e-mail, Meus dados, Aniversariantes, Notificações, Tamanho da letra, Tema claro ou escuro, Instalar o app e, separado embaixo, Sair. Cada item entra quando a função existir.
- **⋮ em cada item** para ações raras ou perigosas (editar funções, link de senha, remover). As perigosas pedem confirmação numa janela.
- **Botão +** só para o líder, para criar (culto especial, música).
- **Folha que sobe de baixo** para escolhas curtas (editar funções, link de senha, pedir troca).
- Sem seletor de ministério no MVP; o lugar dele é o subtítulo "Louvor PIBSC", abaixo do título de cada tela.
- **PC e tablet também** (o pessoal ensaia em casa): a partir de 600px de largura, a barra de abas vira um **trilho de navegação na lateral esquerda**, as folhas viram janelas centralizadas, o painel do Entrar vira um cartão centralizado e as telas com ícone (recuperar senha, nova senha etc.) mostram o conteúdo num cartão. A partir de 840px, o conteúdo alarga até 56rem e as aprovações ficam lado a lado.

### Telas já decididas

- **Início:** saudação, cartão da próxima escala (horário e título meio a meio sobre o verde, função, estado e roteiro com o tom em vermelho, Confirmar e Pedir troca), pedidos de troca recebidos, lembrete de disponibilidade e, para o líder, o que está pendente.
- **Ministério (só líder):** aprovações (funções para marcar, **Aprovar** à esquerda e **Recusar** em vermelho com X à direita; recusar pede confirmação), lista de membros com ⋮ e convite.
- Aniversariantes saem do Ministério e vão para o menu ≡.
