# Plano 2: repertório, cifras e áudio (design)

Data: 2026-12-29. Complementa o design do MVP (`2026-12-18-hallel-mvp-louvor-design.md`). Quando os dois divergem, **vale este**: ele revê as seções 4.5, 4.6, 9 e 10 daquele documento, nos pontos marcados abaixo.

A maquete aprovada fica fora do git, em `.superpowers/brainstorm/147696-1798582239/content/repertorio-v7.html`. Ela usa o CSS, a fonte e os ícones reais do app, e a cifra real "Felicidade no Serviço - 410 CC". É a referência visual.

## 1. Intenção e o porquê

Hoje o líder mantém um .docx por música e por tom no Google Drive, e cada membro procura o arquivo certo. O Plano 2 põe o repertório dentro do app:

- cada música é cadastrada **uma vez**, no tom original;
- qualquer membro abre a cifra, a letra e o áudio, e muda o tom com um único controle;
- o líder cadastra de uma vez as cerca de 20 músicas iniciais, a partir dos .docx que ele já tem.

Isso prepara o Plano 3, em que a escala escolhe o tom do dia e a música já abre nele.

## 2. Objetivos, não-objetivos e anti-objetivos

**Objetivos**
- **Aba Repertório:** lista com busca por título ou artista e o tom original em vermelho.
- **Tela da música:** abas Cifra e Letra e um controle de tom (− e +) que vale nas duas.
- **Cifra:** acordes sobre a sílaba certa, na fonte do app. Quando a linha não cabe, ela quebra e o acorde desce junto com a sua sílaba.
- **Áudio no tom escolhido:**
  - toca com a tela apagada;
  - "Baixar" está sempre disponível;
  - "Moises" envia o arquivo pelo compartilhar do celular.
- **Líder:** envia vários .docx de uma vez, e eles entram direto no repertório, sem etapa de revisão. Também pode colar o texto. Edita, exclui, envia e troca o áudio.

**Não-objetivos**
- O tom do dia e a música dentro da escala ficam para o Plano 3.
- Modo offline completo.
- Outros formatos de entrada, como PDF ou ChordPro colado.
- Mais de um áudio por música.

**Anti-objetivos (fracasso mesmo que funcione)**
- Um membro mais velho precisar de mais de dois toques, depois de abrir a música, para ouvir no tom que quer.
- Um acorde aparecer sobre a sílaba errada, ou mudar de nome sem razão (`A#` onde o tom pede `Bb`).
- O áudio parar quando a tela do celular apaga.
- Qualquer custo mensal.

## 3. Quem faz o quê

| Ação | Membro ativo | Líder |
|---|---|---|
| Ver o repertório, a cifra e a letra | sim | sim |
| Mudar o tom (só para si, não fica guardado) | sim | sim |
| Ouvir, baixar e mandar para o Moises | sim | sim |
| Adicionar, editar e excluir música | não | sim |
| Enviar, trocar e remover o áudio | não | sim |

Tudo fica restrito ao ministério da pessoa. Membro pendente ou removido não vê nada, e a API recusa (regras de `ministerios/permissoes.py`).

## 4. Telas e comportamento

### 4.1 Navegação
- Entra a aba **Repertório** (ícone `library_music`), entre Início e Ministério. No PC ela também aparece no trilho lateral.
- **Rotas (escolha minha):** `/repertorio` para a lista, `/repertorio/:id` para a música, `/repertorio/:id/editar` e `/repertorio/nova` para o editor, e `/repertorio/envio` para o resultado de um envio.

### 4.2 Repertório
- Barra superior "Repertório", com o subtítulo "Louvor PIBSC". Abaixo, a busca ("Título ou artista"), a contagem ("24 músicas") e a lista.
- Cada item mostra o título, o artista (quando houver) e o tom original **em vermelho**, à direita.
- **Ordem e busca:** a lista vem em ordem de título. A busca ignora acentos e maiúsculas e filtra no próprio aparelho, porque a lista é pequena (escolha minha).
- **Líder:** vê o botão flutuante **+ Música**, que abre a folha "Adicionar música" com duas opções:
  - "Enviar arquivos do Word" (um ou vários .docx);
  - "Colar o texto", que abre o editor vazio.
- **Lista vazia:**
  - para o líder: "Nenhuma música ainda. Toque em + Música para começar.";
  - para o membro: "O líder ainda não cadastrou músicas."

### 4.3 Música
- **Barra superior:** voltar, título e artista. O líder vê também o ⋮.
- **Abas Cifra e Letra:** controle segmentado. O aparelho lembra a última aba escolhida (escolha minha).
- **Controle de tom:** um botão − e um +, de 56px, com "Tom E" no meio. "Tom" e a letra do tom têm o mesmo tamanho e só a cor muda: o tom fica em vermelho.
  - Cada toque muda meio tom. O controle dá a volta nos 12 tons.
  - **Abaixo do controle:**
    - no tom original: "Tom original. Mudar aqui vale só para você." Na aba Letra, o texto é "Tom original. Na letra, o − e + mudam o áudio.";
    - fora do tom original: "Original em E" e um botão de texto "Voltar ao original";
    - não há aviso de tom distante do original.
  - A mudança **não fica guardada**. Ao reabrir a música, ela volta ao tom original.
- **Cifra:** a mudança de tom transpõe os acordes na hora.
- **Letra:**
  - mostra só o texto, maior (1.1875rem), separado em estrofes e com os nomes das seções;
  - seções sem letra, como a Intro, não aparecem;
  - o − e + mudam só o áudio.
- **Player:** fica fixo acima das abas e só aparece se a música tiver áudio.
  - **Primeira linha:** tocar/pausar, "Áudio em **E** · tom original" (ou "· original em E"), a barra de progresso e os tempos.
  - **Segunda linha:** os botões "Baixar" e "Moises", cada um com 48px de altura.
  - **Rótulo:** "Áudio em X" mostra sempre o tom que está tocando, que é o tom escolhido no controle. O complemento diz "· tom original" ou "· original em E", sempre em relação ao tom da cifra.
  - **Baixar:** sempre aparece e baixa o arquivo **no tom que está selecionado**. O nome do arquivo é "Título - TOM X.mp3". Quando o tom escolhido é o tom do áudio, baixa o arquivo enviado, com o formato original.
  - **Moises:** abre o compartilhar do celular (Web Share com arquivo) com o mesmo arquivo. Onde o aparelho não compartilha arquivos, o botão some e só o Baixar fica (escolha minha).
  - **Tela apagada:** o áudio toca num `<audio>` comum, que continua tocando com a tela apagada. Os controles da tela de bloqueio mostram o título e o artista (Media Session, escolha minha).
- **⋮ do líder:** "Trocar áudio" (ou "Enviar áudio", quando a música ainda não tem), "Editar cifra" e, depois de um divisor, "Excluir música", em vermelho. Excluir pede confirmação numa janela e apaga também os áudios.

### 4.4 Mudança de tom do áudio (decidido: no servidor)

**Como funciona:**
- O servidor gera o arquivo em outro tom **na primeira vez que alguém pede** aquele tom e o guarda no R2.
- Daí em diante, aquele tom abre na hora para todo mundo.
- O servidor só gera os tons que alguém pedir. Não há pré-geração neste plano. No Plano 3, publicar a escala vai gerar o tom do dia com antecedência.

**Tom do áudio:**
- O áudio tem **tom próprio** (`áudio_tom`), que pode ser diferente do tom da cifra (decisão do autor). O controle de tom continua sendo o da cifra.
- Cada tom pedido é convertido em deslocamento a partir do tom do áudio. Por exemplo, com a cifra em E e o áudio em D, abrir no tom original pede o áudio em E, ou seja, +2 sobre a gravação.
- O áudio só toca sem transformação quando o tom escolhido é igual ao tom do áudio.
- Quando o tom do áudio difere do tom da cifra, o servidor gera a versão no tom da cifra logo depois do envio, para a música abrir sem espera (escolha minha).

**Regras:**
- **Deslocamento:** cada um dos 11 tons diferentes do tom do áudio corresponde ao menor deslocamento possível, de −5 a +6 semitons. Por exemplo, de E para A são +5, e de E para B são −5.
- **Andamento:** a mudança altera só a altura; o andamento fica igual.
- **Enquanto o arquivo é gerado:**
  - a cifra já muda na hora;
  - o player mostra "Preparando o áudio em F…" e não toca o tom antigo como se fosse o novo.
- **Toques rápidos:** se a pessoa toca + três vezes seguidas, o app só pede o tom em que ela parar. A regra é esperar cerca de 1 s sem mudança (escolha minha).
- **Pedidos simultâneos:** se duas pessoas pedirem o mesmo tom ao mesmo tempo, o servidor gera uma vez só.
- **Troca ou remoção do áudio original:** as versões geradas são apagadas.
- **Formato gerado:** MP3 a 160 kbps (escolha minha). O original é guardado como veio.

**Ferramenta (fica a cargo de quem construir, com estas condições):**
- qualidade boa para música, mudando a altura sem mudar o andamento;
- roda no contêiner do Cloud Run atual;
- licença compatível com repositório público.

Candidatos: ffmpeg com Rubber Band (o Rubber Band é GPL, mas roda como programa separado no servidor e não é distribuído) ou o Signalsmith Stretch (MIT). A escolha deve ser feita **ouvindo um áudio real**.

**Tempo e custo:**
- **Meta de espera na primeira geração:** até uns 20 s para uma música de 4 minutos. Medir.
- **Cloud Run:** hoje roda com 512Mi e `--max-instances 2`. Pode precisar de mais memória ou CPU, desde que continue no nível grátis. Se precisar, ativar `--cpu-boost`.
- **Arranque a frio:** os cerca de 6 s se somam à espera. A mensagem de "Preparando" precisa cobrir isso.

**Espaço:** com uns 3 tons por música, cerca de 800 músicas cabem nos 10 GB grátis do R2.

> Revê a 4.6 do design do MVP: a mudança de tom deixou de ser no navegador, não há aviso acima de ±4 semitons, e o arquivo baixado ou enviado ao Moises passou a estar no tom escolhido.

### 4.5 Envio de .docx pelo líder (sem revisão)

> Revê a 4.5 do design do MVP: não existe rascunho nem revisão. O que o app consegue ler entra direto no repertório.

**Envio:**
- O líder escolhe um ou vários .docx de uma vez. O limite é de 30 arquivos por envio (escolha minha).
- Cada arquivo é tratado sozinho: um com problema não impede os outros.

**Resultado do envio:**
- Aparece a mensagem "18 de 20 já estão no repertório.", seguida de "2 arquivos não entraram" e da lista desses arquivos.
- Cada arquivo da lista mostra o motivo em vermelho e um botão **Corrigir**.
- **Corrigir:** abre o editor já preenchido com o que foi lido; salvar ali cria a música.
- **Não há rascunho no servidor:** os arquivos que não entraram ficam só na tela. Se o líder sair dela, envia o .docx de novo (escolha minha).

**Motivos para um arquivo não entrar:**
- Não achou o tom, nem na linha `Tom:` nem no nome do arquivo ("Não achei a linha “Tom:”").
- O tom não é válido.
- Já existe uma música com o mesmo título no ministério, comparando sem acentos nem maiúsculas ("Já existe uma música com esse título"). Para atualizar uma música que já existe, o líder usa "Editar cifra" nela.
- **A mesma música veio em mais de um tom no mesmo envio** (por exemplo, "X - TOM E.docx" e "X - TOM G.docx"). Nenhuma das cópias entra, e o motivo é "Veio em mais de um tom (E e G). Envie só o do tom original." O app não escolhe sozinho qual é o original (escolha minha).
- O arquivo não é um .docx legível, ou não tem nenhuma linha de cifra.

**Título, tom e artista:**
- **Título:** vem do nome do arquivo, sem a extensão e sem o trecho " - TOM X" (que pode estar em maiúsculas ou minúsculas). Exemplo: "Felicidade no Serviço - 410 CC - TOM E.docx" vira "Felicidade no Serviço - 410 CC".
- **Tom:** vem da linha `Tom: X` do documento. Se ela faltar, vale o "TOM X" do nome do arquivo. Se os dois existirem e divergirem, vale a linha (escolha minha).
- **Artista:** o .docx não traz essa informação, então a música entra sem artista e o líder completa em "Editar cifra" quando quiser. O artista é opcional.

**Linhas que não são cifra:**
- A linha do tom e o título repetido no topo do documento (no exemplo, "FELICIDADE NO SERVIÇO", em maiúsculas) não fazem parte da cifra e são descartados.
- A regra exata fica a cargo de quem construir, testada com os arquivos reais.

### 4.6 Editor (colar, corrigir e editar)
- **Campos:**
  - Título: obrigatório, até 200 caracteres;
  - Artista: opcional, com a dica "Ex.: Cantor Cristão";
  - Tom: obrigatório e validado. Mudar esse campo **só corrige o nome do tom**, e os acordes ficam como estão. A dica do campo diz isso. O áudio não é afetado, porque tem tom próprio (escolha minha).
- **Cifra:** é editada no **formato do Word**, numa área de texto monoespaçada que preserva os espaços, com os acordes na linha de cima. A dica diz: "Os acordes ficam na linha de cima, alinhados com espaços, como no Word."
- **Prévia:**
  - no celular, fica em abas, Editar e Prévia;
  - no PC (a partir de 840px), o editor fica à esquerda e a prévia à direita, atualizando enquanto o líder digita.
- **Ações:** Cancelar e Salvar. Salvar converte o texto para ChordPro e grava.
- **Editar uma música salva:** o ChordPro é convertido de volta para o formato do Word, com os mesmos alinhamentos.

### 4.7 Áudio do líder
- Formatos aceitos: MP3, M4A (AAC) e WAV. O limite é de 30 MB (escolha minha).
- **Campo "Tom do áudio":** aparece ao enviar ou trocar o áudio, já preenchido com o tom da cifra, e o líder só muda quando a gravação estiver em outro tom. Corrigir só esse campo, sem trocar o arquivo, apaga as versões geradas.
- **Envio:** o arquivo vai direto do navegador para o R2, por um link assinado que a API gera (como na seção 7 do design do MVP). Depois, a API confirma o envio e grava a chave.
- **Troca:** substitui o original e apaga as versões geradas.
- **Remoção:** pede confirmação.

## 5. Cifra: formato, conversão e transposição

**Formato de entrada** (o do líder, verificado com o .docx real em Courier New):
- acordes numa linha, alinhados por espaços sobre a letra;
- seções entre colchetes, que podem ter acordes na mesma linha, como `[Intro] E  D/E  E  D/E`;
- linhas só de acordes;
- acordes que passam do fim da letra.

**Leitura do .docx** (na API, em Python):
- Extrai o texto preservando todos os espaços: `w:t` com `xml:space="preserve"`, além de `w:tab` e `w:br`.
- Cuidado com expressões regulares que confundem `<w:t>` com `<w:top>`.
- Biblioteca (python-docx ou leitura direta do XML) a cargo de quem construir, com licença compatível.

**Reconhecimento de acordes:**
- Uma linha é de acordes quando **todos** os seus pedaços são acordes.
- Um acorde é a fundamental (`A` a `G`, com `#` ou `b`), depois extensões opcionais (`m`, `maj`, `min`, `dim`, `aug`, `sus`, `add`, `°`, `º`, `+`, números, parênteses, `M`) e um baixo opcional (`/G#`).
- Acordes reais que precisam passar: `E D/E A/E F#m B B7 C#m B/A E/G# E7/D A A#`.

**Armazenamento:**
- **ChordPro é a fonte única:** acordes em linha, como `[E]No serviço do meu [D/E]Rei`.
- **Seções:** usam os ambientes do ChordPro com o nome que o líder deu, como "Estrofe 1", "Refrão" ou "Ponte". A sintaxe exata fica a cargo de quem construir.
- **Ida e volta estável:** formato do Word, para ChordPro, para formato do Word devolve o mesmo texto, salvo espaços no fim da linha. Isso inclui acordes sobre espaços, depois do fim da letra e em linhas só de acordes. Isso precisa de teste.

**Transposição** (no aparelho, porque é só texto e precisa ser instantânea):
- Transpõe a fundamental e o baixo, e preserva as extensões.
- **Sustenido ou bemol pelo tom de destino** (tabela, escolha minha):
  - **tons maiores:** C, Db, D, Eb, E, F, F#, G, Ab, A, Bb, B;
  - **tons menores:** Cm, C#m, Dm, Ebm, Em, Fm, F#m, Gm, G#m, Am, Bbm, Bm.
  - Os tons com bemol escrevem todos os acordes com bemol, e os demais com sustenido.
- **Tom original menor** (`Em`): o controle percorre os tons menores.
- **Exemplo real:** "Felicidade no Serviço" de E para F fica `F Eb/F Bb/F Gm C C7 Dm C/Bb F/A F7/Eb Bb B`.

**Exibição da cifra:**
- Fonte do app (Figtree, 1rem), com os acordes em negrito e em vermelho.
- Cada sílaba fica sob o seu acorde, e a palavra não se parte.
- Quando a linha não cabe, a quebra acontece entre palavras.
- Um acorde mais largo que a sua sílaba abre um pequeno espaço na letra. Isso foi aceito.
- O protótipo descartável do brainstorm mostra o algoritmo: grupos por palavra, cada trecho com o acorde em cima e o texto embaixo.

## 6. Modelo de dados

```
Música        id, ministério_id, título, título_normalizado, artista?, tom_original,
              cifra_chordpro, áudio_chave?, áudio_tipo?, áudio_tom?, criado_em, atualizado_em
              → único por (ministério_id, título_normalizado)
              → áudio_chave, áudio_tipo e áudio_tom existem juntos ou faltam juntos
ÁudioVersão   id, música_id (apaga junto), semitons (−5..+6, ≠ 0, a partir de áudio_tom), chave, criado_em
              → única por (música_id, semitons)
```

- **Chaves no R2:**
  - incluem o ministério, a música e um identificador novo a cada envio, para que trocar o áudio não reaproveite links antigos;
  - os links assinados duram 1 hora (escolha minha). O membro não percebe esse prazo: o app pede um link novo a cada vez que a música abre e, se o link vencer com a tela aberta, pede outro sozinho antes de tocar ou baixar. Um link copiado e repassado para fora do ministério para de funcionar depois de 1 hora. O arquivo baixado fica no aparelho para sempre;
  - o nome do arquivo baixado é definido no próprio link.
- **`título_normalizado`:** sem acentos, em minúsculas e sem espaços sobrando. Serve para a regra de título repetido e para a ordem da lista.
- A `MúsicaNaEscala` com o tom do dia continua como no design do MVP e entra no Plano 3.

## 7. R2 e segredos

- **Ativação:** o autor ativa o R2 e faz o checkout na Cloudflare ele mesmo. O guia do passo a passo vem antes da parte de áudio.
- **Bucket privado** com:
  - CORS liberado só para `https://hallel.pages.dev` e para o endereço local de desenvolvimento, para o PUT do envio e o GET do compartilhar;
  - um token de API restrito a esse bucket, só para ler e gravar objetos.
- **Segredos:**
  - ficam no Cloud Run;
  - localmente, ficam em `.superpowers/deploy.env`, fora do git, e esse arquivo **nunca** é carregado com `source` no shell;
  - nunca aparecem no código nem nos logs.
- **Testes:** usam um armazenamento falso. Para o desenvolvimento local, quem construir escolhe entre um bucket de desenvolvimento no R2 ou um substituto local.

## 8. Restrições (as do design do MVP valem; destaque para estas)

- **Custo zero:** R2, Cloud Run e Neon dentro do nível grátis.
- **Repositório público:** cifras e áudios nunca entram no git (o `.gitignore` já cobre `*.docx`, `*.mp3` e `*.m4a`). Os testes do leitor usam os .docx reais que ficam fora do repositório, além de trechos pequenos escritos no próprio teste.
- **Acessibilidade:**
  - alvos de 48px;
  - contraste AA nos dois temas;
  - texto grande;
  - "Preparando o áudio" anunciado a leitores de tela;
  - respeito ao movimento reduzido.

## 9. Abordagens consideradas

| Caminho | Prós | Contras | Decisão |
|---|---|---|---|
| A. Mudar o tom do áudio no celular, em tempo real | Instantâneo; nada a mais no servidor | No iPhone, o áudio costuma parar com a tela apagada; pesa em celular velho; o download e o Moises ficam só no original | Descartado |
| **B. Gerar no servidor na primeira vez e guardar no R2** | Áudio comum, que toca com a tela apagada; download e Moises no tom escolhido; o tom do dia pode ficar pronto antes (Plano 3) | Espera de alguns segundos na primeira vez de cada tom; mais trabalho para construir; ocupa espaço só com os tons usados | **Escolhido pelo autor** |
| C. Gerar os 11 tons de toda música no envio | Nunca espera | Ocupa cerca de 12 vezes o espaço (os 10 GB acabam perto de 200 músicas); gasta CPU com tons que ninguém usa | Descartado |

**Também decidido:**
- **Leitura do .docx e conversão para ChordPro:** na API.
- **Transposição dos acordes:** no aparelho.

## 10. Ordem de entrega dentro do plano

1. **Repertório e cifras:** leitor, conversão, transposição, telas, editor e envio de .docx. Funciona sem o R2 e pode ir para produção sozinho.
2. **Áudio:** R2, envio do líder, geração de tons, player, Baixar e Moises.

## 11. Fica a cargo de quem construir

- A ferramenta de mudança de tom do áudio, dentro das condições da 4.4.
- A sintaxe exata das seções em ChordPro.
- A regra de descarte do título repetido no topo do .docx.
- A divisão dos endpoints da API.
- Como o front-end espera a geração: segurar a resposta até o arquivo ficar pronto, ou consultar de tempos em tempos. Em qualquer caso, a CPU do Cloud Run só trabalha durante uma requisição.
- A estrutura de pastas, seguindo o padrão de `contas/` e `ministerios/` no back-end e de `paginas/` e `componentes/` no front-end.

## 12. Material que o autor vai fornecer

- **2 ou 3 .docx de cifra a mais,** com variações de formato, para os testes do leitor.
- **1 ou 2 áudios reais,** para escolher a ferramenta de mudança de tom e medir a espera.
- **A ativação do R2,** antes da parte de áudio.
