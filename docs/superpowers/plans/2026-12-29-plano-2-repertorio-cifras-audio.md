# Plano 2: repertório, cifras e áudio (implementação)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ao fim deste plano, o app tem a aba Repertório.
- **Qualquer membro ativo:**
  - abre a cifra e a letra de cada música;
  - muda o tom com um único controle;
  - ouve, baixa e manda para o Moises o áudio no tom escolhido.
- **O líder:**
  - cadastra músicas enviando vários .docx de uma vez ou colando o texto;
  - edita e exclui músicas;
  - envia e troca o áudio de cada uma.

**Architecture:** O plano tem duas partes, e cada uma vai para produção sozinha.
- **Parte A (tarefas 1 a 8): repertório e cifras.**
  - **Na API:** a leitura do .docx e a conversão entre o "formato do Word" (acordes na linha de cima) e o ChordPro, que é o que fica guardado no banco. A API devolve a cifra sempre no formato do Word.
  - **No front-end:** a cifra é desenhada e transposta a partir do formato do Word. Assim, a prévia do editor e a tela da música usam o mesmo código.
- **Parte B (tarefas 9 a 15): áudio.**
  - **Armazenamento:** uma interface com três versões: memória para os testes, pasta local para o desenvolvimento e R2 para produção.
  - **Mudança de tom:** o ffmpeg com o filtro Rubber Band gera o arquivo na primeira vez que um tom é pedido. Uma trava do Postgres garante uma geração só por tom.
  - **Player:** usa `<audio>` comum, que continua tocando com a tela apagada.

**Tech Stack:**
- **O que já existe:** FastAPI, SQLAlchemy 2, Alembic e pytest no back-end; React 19, react-router 7 e Vitest no front-end.
- **Novo no back-end:** `boto3` (Apache-2.0), para falar com o R2.
- **Novo no contêiner:** `ffmpeg`, do Debian, com `librubberband`. Ele roda como programa separado, então a licença GPL do Rubber Band não contamina o código do repositório.

**Spec:** `docs/superpowers/specs/2026-12-29-plano-2-repertorio-cifras-audio-design.md`. Quando ele diverge de `docs/superpowers/specs/2026-12-18-hallel-mvp-louvor-design.md`, vale o de 2026-12-29.

**Referência visual:** `.superpowers/brainstorm/147696-1798582239/content/repertorio-v7.html`, que fica fora do git. É a maquete aprovada, feita com o CSS real do app. As medidas e as classes novas das tarefas de tela saem do `<style>` dela: `.busca`, `.segmentado`, `.tom-controle`, `.cifra`, `.pal`, `.seg`, `.ac`, `.letra`, `.player` e `.editor`.

## Global Constraints

**Custo, repositório e segredos:**
- Custo mensal de **R$ 0**: R2, Cloud Run e Neon dentro do nível grátis.
- O repositório é público. Cifras e áudios **nunca** entram no git, e os testes com arquivos reais leem uma pasta de fora do repositório.
- Os segredos do R2 ficam no Cloud Run e, localmente, em `.superpowers/deploy.env`. Esse arquivo **nunca** é carregado com `source`: cada valor é lido com `grep '^NOME=' arquivo | cut -d= -f2-`, sem aparecer no terminal.

**Padrões da API e do código:**
- Identificadores sem acento: `musica`, `musicas`, `audio_tom`, `semitons`.
- Rotas sob `/api`. A API só troca JSON: os .docx chegam em base64 dentro do JSON, e o áudio vai direto ao armazenamento por um link assinado.
- Erros sempre no formato `{"detail": texto}`.

**Mensagens exatas:**
- 404: "Música não encontrada."
- 409: "Já existe uma música com esse título"
- Falhas de importação:
  - "Não achei a linha “Tom:”"
  - "O tom “{tom}” não é válido."
  - "Já existe uma música com esse título"
  - "Veio em mais de um tom ({lista}). Envie só o do tom original.", com a lista no formato "E e G" ou "E, G e A"
  - "Não consegui ler este arquivo. Ele é um .docx?"
  - "Não achei nenhuma linha de acordes."
- 422 dos campos:
  - `titulo`: "Escreva o título (até 200 letras)."
  - `tom`: "Confira o tom (ex.: E, F#m, Bb)."
  - `cifra`: "Escreva a cifra."
  - `arquivos`: "Envie no máximo 30 arquivos por vez."
  - `artista`: "O artista pode ter até 120 letras."
- Áudio:
  - "Envie um áudio MP3, M4A ou WAV."
  - "O áudio pode ter no máximo 30 MB."
  - "Não achei o áudio enviado. Tente de novo."
  - "Esta música ainda não tem áudio."
  - 502: "Não consegui preparar o áudio neste tom. Tente de novo."
- Permissões: as de `ministerios/permissoes.py`. O membro ativo lê e o líder escreve.

**Acordes e tons** (os mesmos no Python e no TypeScript):
- **Expressão do acorde, verbatim:** `^[A-G](#|b)?(m|maj|min|dim|aug|sus|add|°|º|\+|\d|\(|\)|M)*(/[A-G](#|b)?)?$`
- **Linha de acordes:** todos os pedaços separados por espaço são acordes.
- **Tons maiores, na grafia oficial:** C Db D Eb E F F# G Ab A Bb B.
- **Tons menores:** Cm C#m Dm Ebm Em Fm F#m Gm G#m Am Bbm Bm.
- **Tons com bemol:** F Bb Eb Ab Db Dm Gm Cm Fm Bbm Ebm. Neles, os acordes transpostos usam bemol; nos outros, sustenido.
- **Normalização:** um tom digitado com outra grafia vira a oficial, mantendo maior ou menor. Exemplos: `A#` vira `Bb`, `gb` vira `F#`, `D#m` vira `Ebm`, e `♯` e `♭` são aceitos.
- **Deslocamento do áudio:** é o menor caminho, de −5 a +6 semitons. De E para B são −5, e de E para A são +5.
- **Exemplo-ouro:** a progressão `E D/E A/E F#m B B7 C#m B/A E/G# E7/D A A#`, com +1 semitom em F, vira `F Eb/F Bb/F Gm C C7 Dm C/Bb F/A F7/Eb Bb B`.

**Limites:**
- Até 30 .docx por envio, com no máximo 2 MB cada.
- Título de até 200 caracteres, artista de até 120 e cifra de até 50.000.
- Áudio de até 30 MB, em MP3, M4A ou WAV.
- Versões geradas em MP3 a 160 kbps.
- Links assinados válidos por 3600 s.

**Acessibilidade:**
- Alvos de toque com pelo menos 48px.
- Contraste AA nos dois temas.
- "Preparando o áudio em X…" num `aria-live="polite"`.
- Respeito a `prefers-reduced-motion`.

## Review Focus

Casos que a spec implica e que um uso real vai encontrar. Cada um tem um teste na tarefa dona do código.

1. **.docx com tabulação, quebra de linha manual (`w:br`) ou um trecho quebrado em vários `w:r` no meio de uma linha de acordes.** O alinhamento dos acordes precisa sobreviver. Teste na Tarefa 2.
2. **Tom escrito de outro jeito no documento** ("Tom: f#", "TOM: Gb", "Tom:E", "A#"). Precisa ser aceito e normalizado. Testes nas tarefas 1 e 3.
3. **Títulos que só diferem por acento ou maiúscula** ("Noite de Paz" e "noite de paz"), tanto no mesmo envio quanto contra o banco. Contam como a mesma música. Testes na Tarefa 4.
4. **Dois pedidos do mesmo tom, ou toques rápidos no + e no −.** Precisam gerar uma versão só. Testes nas tarefas 12 e 13.
5. **Link vencido com a tela aberta.** Depois de mais de uma hora parado, tocar ou baixar precisa pedir um link novo sozinho, sem erro. Teste na Tarefa 13.

## Estrutura de arquivos

```
backend/src/hallel/repertorio/
  tons.py         tabelas de tons, normalizar_tom, deslocamento
  cifra.py        reconhecimento de acordes; formato do Word <-> ChordPro
  docx.py         extrair_texto(bytes) do .docx
  importacao.py   título e tom pelo nome do arquivo, cabeçalho do documento, ler_arquivo
  modelos.py      Musica (e AudioVersao, na Parte B)
  esquemas.py  servico.py  rotas.py
backend/src/hallel/audio/
  armazenamento.py  Armazenamento (Protocol) + Memoria, Local, R2
  geracao.py        mudar_tom(origem, destino, semitons) com ffmpeg
  servico.py  esquemas.py  rotas.py  rotas_dev.py
backend/migrations/versions/0002_repertorio.py, 0003_audio.py
backend/tests/repertorio/..., backend/tests/audio/...

frontend/src/cifra/acordes.ts    mesmas regras de tons.py e cifra.py, mais a transposição
frontend/src/cifra/blocos.ts     formato do Word -> blocos, grupos por palavra, estrofes
frontend/src/api/repertorio.ts   tipos e chamadas
frontend/src/componentes/cifra/Cifra.tsx, Letra.tsx, ControleTom.tsx
frontend/src/componentes/Player.tsx, FolhaAudio.tsx
frontend/src/paginas/repertorio/Repertorio.tsx, Musica.tsx, EditarMusica.tsx, ResultadoEnvio.tsx
```

---

## Parte A: repertório e cifras

### Task 1: Tons e conversão entre o formato do Word e o ChordPro (API)

**Files:**
- Create: `backend/src/hallel/repertorio/__init__.py`, `tons.py`, `cifra.py`
- Test: `backend/tests/repertorio/test_tons.py`, `test_cifra.py`
- Antes de tudo, crie o branch `plano-2-repertorio` a partir de `main` e commite nele o design (`docs/superpowers/specs/2026-12-29-plano-2-repertorio-cifras-audio-design.md`) e este plano.

**Interfaces:**
- Produces:
  - `tons.TONS_MAIORES: list[str]`, `tons.TONS_MENORES: list[str]`
  - `tons.normalizar_tom(texto: str) -> str | None`
  - `tons.deslocamento(de: str, para: str) -> int`, que devolve um valor de −5 a +6
  - `cifra.ACORDE: re.Pattern`, `cifra.eh_linha_de_acordes(linha: str) -> bool`, `cifra.tem_acordes(texto: str) -> bool`
  - `cifra.texto_para_chordpro(texto: str) -> str`, `cifra.chordpro_para_texto(chordpro: str) -> str`

**Regras da conversão** (algoritmo que os testes não determinam sozinhos):
- **Seção:** a linha `^\[(.+?)\]\s*(.*)$` vira `{start_of_section: Nome}`. Antes de cada nova seção, e no fim do arquivo, entra `{end_of_section}`, depois das linhas em branco da seção anterior.
- **Seção com acordes na mesma linha** (`[Intro] E  D/E`): depois da diretiva entra `{x_acordes_no_titulo}` e uma linha só de acordes. As colunas são contadas a partir do início da linha original. Na volta, as primeiras `len("[Intro]")` posições da linha de acordes são trocadas por `[Intro]`.
- **Linha de acordes seguida de letra** (a letra não é linha de acordes, nem seção, nem vazia): cada acorde da coluna `c` é inserido como `[X]` na posição `c` da letra. Se a letra for mais curta, ela é completada com espaços.
- **Linha de acordes sem letra embaixo:** é uma letra vazia, completada com espaços. O resultado é uma linha ChordPro só de `[X]` e espaços.
- **Na volta:** as colunas contam só os caracteres da letra, porque os `[X]` não ocupam largura.
  - Se a letra, sem os acordes, ficar vazia ou só com espaços, a linha volta como linha só de acordes.
  - Se não, volta como duas linhas: a de acordes e a de letra.
  - As diretivas `{end_of_section}` são descartadas.
  - Os espaços no fim de cada linha são sempre removidos, na ida e na volta.

- [ ] **Step 1: Escreva os testes que falham**

```python
# test_tons.py
@pytest.mark.parametrize("entrada,esperado", [
    ("E", "E"), ("f#", "F#"), ("Gb", "F#"), ("A#", "Bb"), ("D#m", "Ebm"), ("ebm", "Ebm"),
    ("C♯m", "C#m"), ("B♭", "Bb"), (" Em ", "Em"), ("H", None), ("E7", None), ("", None),
])
def test_normalizar_tom(entrada, esperado): assert normalizar_tom(entrada) == esperado

@pytest.mark.parametrize("de,para,esperado", [
    ("E", "F", 1), ("E", "A", 5), ("E", "B", -5), ("E", "Bb", 6), ("D", "E", 2), ("Em", "Am", 5),
])
def test_deslocamento(de, para, esperado): assert deslocamento(de, para) == esperado

# test_cifra.py
REAIS = "E D/E A/E F#m B B7 C#m B/A E/G# E7/D A A#".split()
def test_acordes_reais_sao_acordes(): assert all(ACORDE.match(a) for a in REAIS)
def test_linha_de_acordes(): 
    assert eh_linha_de_acordes("       E  D/E   A/E")
    assert not eh_linha_de_acordes("No serviço do meu Rei")
    assert not eh_linha_de_acordes("   ")

FELICIDADE = (
    "[Intro] E  D/E  E  D/E\n"
    "E  D/E  E  D/E  A/E\n"
    "\n"
    "[Estrofe 1]\n"
    "       E\n"
    "No serviço do meu Rei eu sou feliz\n"
    "     F#m    B           E    B7\n"
    "Satisfeito, abençoado"
)
def test_chordpro_esperado():
    cp = texto_para_chordpro(FELICIDADE)
    # acordes nas colunas 8, 11, 16 e 19 da linha "[Intro] E  D/E  E  D/E"; [X] não ocupa largura
    assert cp.splitlines()[:3] == ["{start_of_section: Intro}", "{x_acordes_no_titulo}",
                                   "        [E]   [D/E]     [E]   [D/E]"]
    assert "No serv[E]iço do meu Rei eu sou feliz" in cp  # E na coluna 7
    assert "{end_of_section}\n{start_of_section: Estrofe 1}" in cp
def test_ida_e_volta(): assert chordpro_para_texto(texto_para_chordpro(FELICIDADE)) == FELICIDADE
def test_acorde_depois_do_fim_da_letra():
    # D/E na coluna 9, além do fim de "Fim": a letra é completada com espaços e volta igual
    assert chordpro_para_texto(texto_para_chordpro("A        D/E\nFim")) == "A        D/E\nFim"
def test_espacos_no_fim_somem(): assert chordpro_para_texto(texto_para_chordpro("E   \nLá  ")) == "E\nLá"
def test_tem_acordes():
    assert tem_acordes(FELICIDADE) and not tem_acordes("só letra\nsem acorde")
```

- [ ] **Step 2: Rode e confira que falham.** Rode `cd backend && pytest tests/repertorio -q`. O esperado é `ModuleNotFoundError: hallel.repertorio`.
- [ ] **Step 3: Implemente `tons.py` e `cifra.py`.** Use as tabelas e a expressão de *Global Constraints* e as regras de conversão acima. Em `normalizar_tom`, troque `♯` por `#` e `♭` por `b`, ache a classe da nota e o modo (sufixo `m`) e devolva o nome da tabela.
- [ ] **Step 4: Rode e confira que passam.** Rode `pytest tests/repertorio -q && ruff check . && ruff format --check .`. O esperado é tudo passando.
- [ ] **Step 5: Commite.** Mensagem: `feat(repertorio): tons e conversão entre o formato do Word e o ChordPro`.

### Task 2: Leitura do .docx

**Files:**
- Create: `backend/src/hallel/repertorio/docx.py`
- Test: `backend/tests/repertorio/test_docx.py`, com o auxiliar `docx_de(paragrafos: list[list[str | tuple]]) -> bytes`, que monta um .docx mínimo com `zipfile`

**Interfaces:**
- Produces: `class DocxIlegivel(Exception)` e `extrair_texto(conteudo: bytes) -> str`. O retorno é um parágrafo por linha (`w:p`); cada `w:br` vira `\n`, cada `w:tab` vira `\t` e passa por `expandtabs(8)`. Os `w:t` são concatenados exatamente como estão.

- [ ] **Step 1: Escreva os testes que falham**

```python
def test_preserva_espacos_e_junta_runs():
    d = docx_de([["       E", "  D/E"], ["No serviço do meu Rei"]])  # dois w:r na mesma linha
    assert extrair_texto(d) == "       E  D/E\nNo serviço do meu Rei"
def test_tab_e_quebra_manual():
    d = docx_de([["E", ("tab",), "D/E"], ["linha 1", ("br",), "linha 2"]])
    assert extrair_texto(d) == "E       D/E\nlinha 1\nlinha 2"
def test_nao_confunde_w_top():  # um <w:top> nas propriedades do parágrafo não vira texto
    assert "top" not in extrair_texto(docx_de([["Lá"]], com_borda=True))
def test_arquivo_que_nao_e_docx():
    with pytest.raises(DocxIlegivel): extrair_texto(b"isto nao e um zip")
@pytest.mark.skipif(not os.environ.get("HALLEL_CIFRAS_REAIS"), reason="pasta com .docx reais fora do git")
def test_felicidade_real():
    p = Path(os.environ["HALLEL_CIFRAS_REAIS"]) / "Felicidade no Serviço - 410 CC - TOM E.docx"
    texto = extrair_texto(p.read_bytes())
    assert texto.splitlines()[0].strip() == "Tom: E" and "[Intro]" in texto
```

- [ ] **Step 2: Rode e confira que falham.** Rode `pytest tests/repertorio/test_docx.py -q`. O esperado é FAIL.
- [ ] **Step 3: Implemente `extrair_texto`.** Use `zipfile` e `xml.etree.ElementTree` com o namespace `w`, percorrendo `w:body//w:p` e, dentro de cada parágrafo, os `w:t`, `w:tab` e `w:br` em ordem. Use XML, não regex. Qualquer `BadZipFile`, `KeyError` (falta `word/document.xml`) ou `ParseError` vira `DocxIlegivel`.
- [ ] **Step 4: Rode e confira que passam.** Rode `HALLEL_CIFRAS_REAIS=/home/gregarc98 pytest tests/repertorio -q`. O esperado é passar, incluindo o teste com o arquivo real.
- [ ] **Step 5: Commite.** Mensagem: `feat(repertorio): leitura do .docx preservando espaços`.

### Task 3: Importação de um arquivo (título, tom e cabeçalho)

**Files:**
- Create: `backend/src/hallel/repertorio/importacao.py`
- Test: `backend/tests/repertorio/test_importacao.py`

**Interfaces:**
- Consumes: `normalizar_tom`, `extrair_texto`, `DocxIlegivel` e `tem_acordes`.
- Produces:
  - `titulo_e_tom_do_nome(nome_arquivo: str) -> tuple[str, str | None]`
  - `separar_cabecalho(texto: str) -> tuple[str | None, str]`, que devolve o tom escrito na linha `Tom:` (bruto) e a cifra sem o cabeçalho
  - `@dataclass class ArquivoLido: nome: str; titulo: str; tom: str | None; cifra: str | None; motivo: str | None`, em que `motivo=None` significa que o arquivo pode ser salvo
  - `ler_arquivo(nome: str, conteudo: bytes) -> ArquivoLido`

**Regras:**
- **Nome do arquivo:** tira a extensão e aplica `(?i)^(.*?)\s*-\s*TOM\s+(\S+)\s*$`.
- **Cabeçalho:** são as linhas antes da primeira seção ou da primeira linha de acordes. A que casa `(?i)^\s*tom\s*:\s*(\S+)` dá o tom. São descartadas as linhas em branco e as que não têm nenhuma letra minúscula (o título em caixa alta). Uma linha com letra minúscula encerra o cabeçalho e fica na cifra.
- **Tom:** vale o da linha `Tom:`. Se ela faltar, vale o do nome do arquivo. Se nenhum existir, o motivo é "Não achei a linha “Tom:”". Se o tom existir mas não for válido, o motivo é "O tom “X” não é válido."
- **Arquivo ilegível:** o motivo é "Não consegui ler este arquivo. Ele é um .docx?".
- **Sem acordes:** o motivo é "Não achei nenhuma linha de acordes."

- [ ] **Step 1: Escreva os testes que falham**

```python
def test_titulo_e_tom_do_nome():
    assert titulo_e_tom_do_nome("Felicidade no Serviço - 410 CC - TOM E.docx") == ("Felicidade no Serviço - 410 CC", "E")
    assert titulo_e_tom_do_nome("Noite de Paz - tom f#.docx") == ("Noite de Paz", "f#")
    assert titulo_e_tom_do_nome("Grande É o Senhor.docx") == ("Grande É o Senhor", None)
def test_cabecalho():
    tom, cifra = separar_cabecalho("Tom: E\nFELICIDADE NO SERVIÇO\n\n[Intro] E  D/E\nLá")
    assert tom == "E" and cifra == "[Intro] E  D/E\nLá"
def test_variacoes_da_linha_tom():
    for linha in ("TOM: Gb", "Tom:E", "tom :  f#"):
        assert separar_cabecalho(linha + "\n[Intro] E")[0] is not None
def test_ler_arquivo_ok():
    a = ler_arquivo("X - TOM G.docx", docx_de([["Tom: E"], ["X"], ["[Intro] E  D/E"]]))
    assert (a.titulo, a.tom, a.motivo) == ("X", "E", None)  # a linha Tom: vence o nome
def test_tom_pelo_nome_quando_falta_a_linha():
    assert ler_arquivo("X - TOM A#.docx", docx_de([["[Intro] E"]])).tom == "Bb"
def test_sem_tom(): assert ler_arquivo("X.docx", docx_de([["[Intro] E"]])).motivo == "Não achei a linha “Tom:”"
def test_tom_invalido(): assert ler_arquivo("X.docx", docx_de([["Tom: H"], ["[Intro] E"]])).motivo == "O tom “H” não é válido."
def test_sem_acordes(): assert ler_arquivo("X.docx", docx_de([["Tom: E"], ["só letra"]])).motivo == "Não achei nenhuma linha de acordes."
def test_ilegivel(): assert ler_arquivo("X.docx", b"pdf?").motivo == "Não consegui ler este arquivo. Ele é um .docx?"
```

- [ ] **Step 2: Rode e confira que falham.** O esperado é FAIL.
- [ ] **Step 3: Implemente as quatro funções.** Mova `docx_de` para `backend/tests/repertorio/conftest.py`, para que as tarefas 2, 3 e 4 o usem.
- [ ] **Step 4: Rode e confira que passam.** O esperado é PASS.
- [ ] **Step 5: Commite.** Mensagem: `feat(repertorio): título, tom e cabeçalho de cada .docx`.

### Task 4: Modelo, migração e API do repertório

**Files:**
- Create: `backend/src/hallel/repertorio/modelos.py`, `esquemas.py`, `servico.py`, `rotas.py` e `backend/migrations/versions/0002_repertorio.py`
- Modify:
  - `backend/src/hallel/main.py`: incluir o router;
  - `backend/migrations/env.py`: importar os modelos;
  - `backend/src/hallel/validacao.py`: mensagens de `titulo`, `tom`, `cifra`, `arquivos` e `artista`.
- Test: `backend/tests/repertorio/test_api.py`

**Interfaces:**
- Consumes: as tarefas 1 a 3, mais `exigir_lider` e `exigir_membro_ativo`.
- Produces:
  - **Tabela `musicas`:** `Musica(id, ministerio_id, titulo String(200), titulo_normalizado String(200), artista String(120)|None, tom_original String(4), cifra_chordpro Text, criado_em, atualizado_em)`, com `UniqueConstraint("ministerio_id", "titulo_normalizado")`.
  - **`servico.normalizar_titulo(t: str) -> str`:** decompõe com NFKD, remove os acentos, aplica `casefold` e junta os espaços repetidos.
  - **Esquemas:**
    - `MusicaEntrada(titulo, artista: str | None, tom, cifra)`, com o tom validado por `normalizar_tom` e o artista vazio virando `None`;
    - `MusicaResumo(id, titulo, artista, tom_original)`;
    - `MusicaSaida(MusicaResumo + cifra: str)`, com a cifra no formato do Word;
    - `ImportacaoEntrada(arquivos: list[ArquivoEntrada], max_length=30)`, com `ArquivoEntrada(nome: str, conteudo_base64: str)`;
    - `ImportacaoSaida(salvas: list[MusicaResumo], falhas: list[FalhaSaida])`, com `FalhaSaida(nome, motivo, titulo, tom, cifra: str | None)`.
  - **Rotas:**
    - `GET /api/ministerios/{mid}/musicas` (membro ativo) devolve `list[MusicaResumo]`, ordenada por `titulo_normalizado`;
    - `POST /api/ministerios/{mid}/musicas` (líder) devolve 201 com `MusicaSaida`, ou 409 quando o título se repete;
    - `POST /api/ministerios/{mid}/musicas/importar` (líder) devolve 200 com `ImportacaoSaida`;
    - `GET /api/musicas/{id}` (membro ativo do ministério da música) devolve `MusicaSaida`;
    - `PUT /api/musicas/{id}` (líder) devolve `MusicaSaida`, ou 409 quando o título se repete;
    - `DELETE /api/musicas/{id}` (líder) devolve 204.
- **Regras da importação:**
  - Cada arquivo passa por `ler_arquivo`; um base64 inválido ou um arquivo de mais de 2 MB dá "Não consegui ler este arquivo. Ele é um .docx?".
  - Os títulos normalizados que se repetem **no mesmo envio** vão todos para as falhas, com "Veio em mais de um tom (E e G). Envie só o do tom original.".
  - Depois, os títulos que já existem no banco dão "Já existe uma música com esse título".
  - Os demais são salvos.
  - Toda falha devolve o que foi lido (título, tom e cifra), para o botão Corrigir.

- [ ] **Step 1: Escreva os testes que falham.** Use as fixtures `client_lider`, `client_membro`, `client_outro_lider` e `ministerio`, já existentes. Auxiliares no próprio arquivo:
  - `url(m, resto)` devolve `/api/ministerios/{m.id}{resto}`;
  - `MUSICA = {"titulo": "Teste", "artista": "Cantor Cristão", "tom": "E", "cifra": "E\nLá"}`;
  - `criar(client, m, **campos)` faz o POST e devolve o JSON;
  - `arq(nome, linhas)` devolve `{"nome": nome, "conteudo_base64": b64(docx_de([[l] for l in linhas]))}`.

```python
def test_lider_cria_membro_le(client_lider, client_membro, ministerio):
    r = client_lider.post(url(ministerio, "/musicas"), json={"titulo": "Noite de Paz", "artista": "", "tom": "a#", "cifra": "E\nLá"})
    assert r.status_code == 201 and r.json()["tom_original"] == "Bb" and r.json()["artista"] is None
    lista = client_membro.get(url(ministerio, "/musicas")).json()
    assert [m["titulo"] for m in lista] == ["Noite de Paz"]
    assert client_membro.get(f"/api/musicas/{lista[0]['id']}").json()["cifra"] == "E\nLá"
def test_membro_nao_escreve(client_membro, ministerio):
    assert client_membro.post(url(ministerio, "/musicas"), json=MUSICA).status_code == 403
def test_outro_ministerio_nao_le(client_lider, client_outro_lider, ministerio):
    mid = criar(client_lider, ministerio)["id"]
    assert client_outro_lider.get(f"/api/musicas/{mid}").status_code == 403
def test_titulo_repetido_ignora_acento_e_caixa(client_lider, ministerio):
    criar(client_lider, ministerio, titulo="Noite de Paz")
    r = client_lider.post(url(ministerio, "/musicas"), json={**MUSICA, "titulo": "  noite DE paz "})
    assert r.status_code == 409 and r.json()["detail"] == "Já existe uma música com esse título"
def test_importar(client_lider, ministerio):
    criar(client_lider, ministerio, titulo="Já Existe")
    arquivos = [arq("A - TOM E.docx", ["Tom: E", "[Intro] E"]), arq("B.docx", ["[Intro] E"]),
                arq("X - TOM E.docx", ["[Intro] E"]), arq("x - TOM G.docx", ["[Intro] G"]),
                arq("Já Existe - TOM D.docx", ["[Intro] D"])]
    r = client_lider.post(url(ministerio, "/musicas/importar"), json={"arquivos": arquivos}).json()
    assert [m["titulo"] for m in r["salvas"]] == ["A"]
    motivos = {f["nome"]: f["motivo"] for f in r["falhas"]}
    assert motivos["B.docx"] == "Não achei a linha “Tom:”"
    assert motivos["X - TOM E.docx"] == motivos["x - TOM G.docx"] == "Veio em mais de um tom (E e G). Envie só o do tom original."
    assert motivos["Já Existe - TOM D.docx"] == "Já existe uma música com esse título"
    assert next(f for f in r["falhas"] if f["nome"] == "B.docx")["cifra"] == "[Intro] E"
def test_importar_mais_de_30(client_lider, ministerio):
    r = client_lider.post(url(ministerio, "/musicas/importar"), json={"arquivos": [arq(f"{i}.docx", ["x"]) for i in range(31)]})
    assert r.status_code == 422 and r.json()["detail"] == "Envie no máximo 30 arquivos por vez."
def test_editar_e_excluir(client_lider, ministerio):
    mid = criar(client_lider, ministerio)["id"]
    r = client_lider.put(f"/api/musicas/{mid}", json={**MUSICA, "titulo": "Novo", "artista": "Diante do Trono"})
    assert (r.json()["titulo"], r.json()["artista"]) == ("Novo", "Diante do Trono")
    assert client_lider.delete(f"/api/musicas/{mid}").status_code == 204
    r = client_lider.get(f"/api/musicas/{mid}")
    assert r.status_code == 404 and r.json()["detail"] == "Música não encontrada."
def test_422_tom(client_lider, ministerio):
    r = client_lider.post(url(ministerio, "/musicas"), json={**MUSICA, "tom": "H"})
    assert r.json()["detail"] == "Confira o tom (ex.: E, F#m, Bb)."
```

- [ ] **Step 2: Rode e confira que falham.** O esperado é FAIL.
- [ ] **Step 3: Implemente o modelo, a migração `0002` (`down_revision="0001"`), o serviço, os esquemas e as rotas.** Siga o padrão de `ministerios/`: o serviço levanta `MusicaNaoEncontrada` e `TituloRepetido`, e a rota traduz em 404 e 409. Grave `cifra_chordpro = texto_para_chordpro(cifra)` e devolva `chordpro_para_texto(...)`.
- [ ] **Step 4: Rode e confira que passam.** Rode `pytest -q -W error && ruff check . && ruff format --check .`. O esperado é a suíte inteira passando.
- [ ] **Step 5: Commite.** Mensagem: `feat(repertorio): modelo, migração e API de músicas com importação de .docx`.

### Task 5: Acordes e blocos da cifra (front-end)

**Files:**
- Create: `frontend/src/cifra/acordes.ts`, `frontend/src/cifra/blocos.ts`
- Test: `frontend/src/cifra/acordes.test.ts`, `frontend/src/cifra/blocos.test.ts`

**Interfaces:**
- Produces:
  - **Em `acordes.ts`:**
    - `TONS_MAIORES`, `TONS_MENORES`
    - `normalizarTom(t: string): string | null`
    - `ehAcorde(t: string): boolean`, `ehLinhaDeAcordes(l: string): boolean`
    - `transporTom(tom: string, semitons: number): string`, que dá a volta nos 12 tons e mantém o modo
    - `transporAcorde(acorde: string, semitons: number, tomDestino: string): string`
    - `deslocamento(de: string, para: string): number`
  - **Em `blocos.ts`:**
    - `type Bloco = { tipo: "secao"; nome: string; acordes: string[] } | { tipo: "acordes"; acordes: string[] } | { tipo: "par"; linhaAcordes: string; letra: string } | { tipo: "letra"; texto: string } | { tipo: "vazio" }`
    - `blocos(texto: string): Bloco[]`
    - `type Segmento = { acorde: string | null; texto: string }`
    - `gruposDoPar(linhaAcordes: string, letra: string): Segmento[][]`, em que cada grupo é uma palavra que não se parte
    - `estrofes(texto: string): { secao: string | null; linhas: string[] }[]`, em que as seções sem letra não aparecem

**Regra de `gruposDoPar`** (a mesma do protótipo `scratchpad/gen/cifra.py::_par_html`):
- Completa a letra com espaços até a coluna do último acorde.
- Percorre caractere por caractere: um espaço fecha o grupo atual, e um acorde que cai sobre espaço vira um grupo próprio `[{acorde, texto: " "}]`.
- Um acorde que cai no meio de uma palavra abre um novo segmento dentro do mesmo grupo.

- [ ] **Step 1: Escreva os testes que falham**

```ts
const REAIS = "E D/E A/E F#m B B7 C#m B/A E/G# E7/D A A#".split(" ");
it("transpõe o exemplo-ouro para F", () => {
  expect(REAIS.map((a) => transporAcorde(a, 1, "F")).join(" ")).toBe("F Eb/F Bb/F Gm C C7 Dm C/Bb F/A F7/Eb Bb B");
});
it("transporTom dá a volta e mantém o modo", () => {
  expect(transporTom("E", 1)).toBe("F"); expect(transporTom("E", -5)).toBe("B");
  expect(transporTom("B", 1)).toBe("C"); expect(transporTom("Em", 6)).toBe("Bbm");
});
it("deslocamento", () => { expect(deslocamento("E", "B")).toBe(-5); expect(deslocamento("E", "Bb")).toBe(6); });
it("normaliza como a API", () => { expect(normalizarTom("a#")).toBe("Bb"); expect(normalizarTom("H")).toBeNull(); });
it("acorde no meio da palavra abre segmento", () => {
  expect(gruposDoPar("     F#m", "Satisfeito, abençoado")[0]).toEqual([{ acorde: null, texto: "Satis" }, { acorde: "F#m", texto: "feito," }]);
});
it("acorde depois do fim da letra vira grupo próprio", () => {
  const g = gruposDoPar("     E", "Fim"); expect(g.at(-1)).toEqual([{ acorde: "E", texto: " " }]);
});
it("blocos da Felicidade", () => {
  expect(blocos(FELICIDADE).map((b) => b.tipo)).toEqual(["secao", "acordes", "vazio", "secao", "par", "par"]);
  expect(blocos(FELICIDADE)[0]).toEqual({ tipo: "secao", nome: "Intro", acordes: ["E", "D/E", "E", "D/E"] });
});
it("estrofes pulam a Intro", () => { expect(estrofes(FELICIDADE)[0].secao).toBe("Estrofe 1"); });
```

- [ ] **Step 2: Rode e confira que falham.** Rode `cd frontend && npx vitest run src/cifra`. O esperado é FAIL.
- [ ] **Step 3: Implemente os dois módulos.** Use as tabelas de *Global Constraints* e a regra acima. Copie para o teste a constante `FELICIDADE` do teste da Tarefa 1.
- [ ] **Step 4: Rode e confira que passam.** Rode `npx vitest run src/cifra && npx tsc -b`. O esperado é PASS.
- [ ] **Step 5: Commite.** Mensagem: `feat(frontend): acordes, transposição e blocos da cifra`.

### Task 6: Casca com voltar e ⋮, aba Repertório e lista

**Files:**
- Create: `frontend/src/api/repertorio.ts`, `frontend/src/paginas/repertorio/Repertorio.tsx`
- Modify:
  - `frontend/src/componentes/Casca.tsx`
  - `frontend/src/componentes/Icone.tsx`: novos ícones `library_music`, `arrow_back`, `add`, `remove`, `search`, `upload_file`, `content_paste`, `error`, `check_circle`, `delete`, `audio_file`, `download`, `play_arrow` e `pause`
  - `frontend/src/App.tsx`
  - `frontend/src/estilos/componentes.css`: `.busca`, `.contagem-musicas`, `.tom-lista` e `.fab`, copiados da maquete
- Test: `frontend/src/paginas/repertorio/Repertorio.test.tsx`, `frontend/src/componentes/Casca.test.tsx`

**Interfaces:**
- Consumes: `api`, `useSessao` e `simularApi`/`montar` (de `paginas/apoio-teste.tsx`).
- Produces:
  - **Props novas da Casca, todas opcionais:** `voltar?: string`, `subtitulo?: string` e `acoes?: ReactNode`. Com `voltar`, a Casca troca o ≡ por uma seta "Voltar" que leva para esse caminho e põe as `acoes` à direita do título. O subtítulo padrão continua sendo o nome do ministério.
  - **Abas:** Início, Repertório (`/repertorio`, ativa também em `/repertorio/*`) e, para o líder, Ministério. Com isso, o membro também passa a ver a barra de abas.
  - **Em `repertorio.ts`:**
    - tipos `MusicaResumo`, `Musica` e `ResultadoImportacao`, iguais aos esquemas da Tarefa 4;
    - funções `listarMusicas(mid)`, `obterMusica(id)`, `criarMusica(mid, dados)`, `salvarMusica(id, dados)`, `excluirMusica(id)` e `importar(mid, arquivos: File[])`, que lê cada arquivo com `FileReader` em base64.
  - **Rota:** `/repertorio`, protegida.

- [ ] **Step 1: Escreva os testes que falham**
  - O membro vê "24 músicas", os títulos, os artistas e o tom em vermelho (`aria-label="Tom original E"`).
  - A busca "paz" encontra "Noite de Paz", e a busca "cantor cristao" encontra uma música de artista "Cantor Cristão", o que mostra que a busca ignora acentos.
  - O membro não vê o botão "Música". O líder vê.
  - Lista vazia:
    - para o líder: "Nenhuma música ainda. Toque em + Música para começar.";
    - para o membro: "O líder ainda não cadastrou músicas."
  - Na Casca com `voltar="/repertorio"`, a seta "Voltar" leva para `/repertorio`, e as `acoes` aparecem.
- [ ] **Step 2: Rode e confira que falham.** Rode `npx vitest run src/paginas/repertorio src/componentes/Casca.test.tsx`. O esperado é FAIL.
- [ ] **Step 3: Implemente as mudanças.** A busca e a ordem rodam no aparelho, normalizando com `normalize("NFD")` e removendo os acentos. Cada item é um link para `/repertorio/:id`. O botão flutuante "+ Música" abre a folha "Adicionar música" (Tarefa 8); por enquanto, ele só abre a folha vazia.
- [ ] **Step 4: Rode e confira que passam.** Rode `npx vitest run && npx tsc -b && npm run lint`. O esperado é PASS.
- [ ] **Step 5: Commite.** Mensagem: `feat(frontend): aba Repertório e lista com busca`.

### Task 7: Tela da música (cifra, letra e controle de tom)

**Files:**
- Create: `frontend/src/componentes/cifra/Cifra.tsx`, `Letra.tsx` e `ControleTom.tsx`, e `frontend/src/paginas/repertorio/Musica.tsx`
- Modify: `App.tsx`, para a rota `/repertorio/:id`, e `estilos/componentes.css`, para `.segmentado`, `.tom-controle`, `.cifra`, `.pal`, `.seg`, `.ac`, `.so-acordes`, `.verso` e `.letra`, copiados da maquete
- Test: `Musica.test.tsx` e `Cifra.test.tsx`

**Interfaces:**
- Consumes: as tarefas 5 e 6.
- Produces:
  - `<Cifra texto={string} semitons={number} tomDestino={string} />`
  - `<Letra texto={string} />`
  - `<ControleTom tomOriginal={string} semitons={number} aoMudar={(s: number) => void} aba={"cifra" | "letra"} />`, em que `semitons` vai de 0 a 11
  - `Musica` guarda `semitons` só no estado, sem salvar, e passa `tomAtual = transporTom(tomOriginal, semitons)` para o Player da Tarefa 13.
  - A aba escolhida fica salva em `localStorage["hallel:aba-musica"]`, dentro de try/catch.

**Textos exatos:**
- "Tom original. Mudar aqui vale só para você."
- Na aba Letra: "Tom original. Na letra, o − e + mudam o áudio."
- Fora do tom original: "Original em E", seguido do botão de texto "Voltar ao original".
- Rótulos dos botões: "Meio tom abaixo" e "Meio tom acima".

- [ ] **Step 1: Escreva os testes que falham**
  - Abrir a música mostra "Tom E" e o primeiro acorde "E".
  - Tocar em "Meio tom acima" mostra "Tom F", o acorde "Eb/F" e "Original em E".
  - "Voltar ao original" volta para "Tom E".
  - Na aba Letra, os acordes não aparecem, a seção "Intro" não aparece e o controle de tom continua visível.
  - O líder vê o ⋮ ("Mais ações"); o membro não vê.
  - Uma música inexistente mostra "Música não encontrada.".
  - Na Cifra, um par desenha `.pal` sem quebra interna, com o acorde por cima do seu trecho.
- [ ] **Step 2: Rode e confira que falham.** O esperado é FAIL.
- [ ] **Step 3: Implemente os componentes.**
  - `Cifra` mapeia os `blocos` para o HTML da maquete: `div.verso > span.pal > span.seg > (span.ac + span.tx)`, com um espaço entre as `.pal`. Os acordes passam por `transporAcorde(a, semitons, tomDestino)`.
  - O ⋮ do líder usa `MenuAcoes`, com "Editar cifra" e "Excluir música". Os dois ganham ação na Tarefa 8.
- [ ] **Step 4: Rode e confira que passam.** Rode `npx vitest run && npx tsc -b && npm run lint`. O esperado é PASS.
- [ ] **Step 5: Checkpoint visual.** Suba `api` e `frontend` pelo `.claude/launch.json`, cadastre a "Felicidade no Serviço" pela API e mostre ao autor a lista, a cifra em E e em F (claro e escuro) e a letra, numa largura de celular de 375px e no PC. Só siga depois do "ok" dele.
- [ ] **Step 6: Commite.** Mensagem: `feat(frontend): tela da música com cifra, letra e controle de tom`.

### Task 8: Telas do líder (adicionar, resultado do envio, editor, editar e excluir)

**Files:**
- Create: `frontend/src/paginas/repertorio/EditarMusica.tsx`, `ResultadoEnvio.tsx`
- Modify: `Repertorio.tsx`, para a folha "Adicionar música" com o seletor de arquivos; `Musica.tsx`, para as ações do ⋮; `App.tsx`, para as rotas `/repertorio/nova`, `/repertorio/:id/editar` e `/repertorio/envio`; e `componentes.css`, para `.editor`, `.dica-editor`, `.pc-duas` e `.acoes-fixas`
- Test: `EditarMusica.test.tsx`, `ResultadoEnvio.test.tsx` e os acréscimos em `Repertorio.test.tsx` e `Musica.test.tsx`

**Interfaces:**
- Consumes: as funções de `repertorio.ts` e o componente `Cifra` (prévia).
- Produces:
  - **Resultado de um envio:** fica em `sessionStorage["hallel:envio"]` como `{ salvas: number; total: number; falhas: FalhaSaida[] }`.
  - **`EditarMusica` tem três modos:**
    - nova: rota `/repertorio/nova`, vazia ou com `state.falha` vindo do Corrigir;
    - editar: rota `/repertorio/:id/editar`.

**Comportamento:**
- **Folha "Adicionar música":** "Enviar arquivos do Word" abre um `<input type=file multiple accept=".docx">`, chama `importar` e vai para `/repertorio/envio`. "Colar o texto" vai para `/repertorio/nova`.
- **Resultado do envio:**
  - aviso "{salvas} de {total} já estão no repertório.";
  - "{n} arquivos não entraram" (ou "1 arquivo não entrou");
  - a lista com o motivo em vermelho e o botão "Corrigir";
  - o botão "Ver repertório".
  - Quando não há falhas, a tela mostra só o aviso e o botão.
- **Corrigir:** abre `/repertorio/nova` com o título, o tom e a cifra lidos. Ao salvar, remove a falha do `sessionStorage` e volta para `/repertorio/envio`.
- **Editor:**
  - campos Título, Artista (com a dica "Ex.: Cantor Cristão") e Tom (com a dica "Mudar aqui só corrige o nome do tom; os acordes ficam como estão.");
  - área de texto monoespaçada, com a dica "Os acordes ficam na linha de cima, alinhados com espaços, como no Word.";
  - no celular, Editar e Prévia em abas; a partir de 840px, os dois lado a lado;
  - botões Cancelar e Salvar. Os erros da API (409 e 422) aparecem no topo, com `Aviso`.
- **Excluir:** abre o `Dialogo` "Excluir “{título}”?", com o texto "A cifra e o áudio desta música serão apagados." e os botões Cancelar e Excluir (perigo). Depois de excluir, volta para `/repertorio`.

- [ ] **Step 1: Escreva os testes que falham**
  - Enviar dois arquivos com uma falha leva a "1 de 2 já estão no repertório.", "1 arquivo não entrou" e ao motivo.
  - "Corrigir" abre o editor com o título preenchido. Salvar faz o POST, remove a falha e volta.
  - Editar uma música existente faz o PUT com o artista novo.
  - Um 409 mostra "Já existe uma música com esse título".
  - Excluir pede confirmação e faz o DELETE.
  - A prévia mostra o acorde digitado no editor.
- [ ] **Step 2: Rode e confira que falham.** O esperado é FAIL.
- [ ] **Step 3: Implemente as telas.**
- [ ] **Step 4: Rode e confira que passam.** Rode `npx vitest run && npx tsc -b && npm run lint`, e no back-end `pytest -q -W error`. O esperado é PASS.
- [ ] **Step 5: Checkpoint visual.** Com o autor:
  - envie os .docx reais que ele tiver, incluindo os 2 ou 3 novos que ele vai passar;
  - mostre o resultado do envio, o Corrigir e o editor no celular e no PC;
  - ajuste o leitor se algum formato quebrar, com um teste novo na Tarefa 2 ou 3.
- [ ] **Step 6: Commite.** Mensagem: `feat(frontend): envio de .docx, resultado, editor e exclusão de músicas`.
- [ ] **Step 7: Publique a Parte A.** Siga `docs/deploy.md`:
  - migração `0002` no Neon;
  - deploy do Cloud Run;
  - push do Pages.
  Depois, confira no ar que o membro de teste (`.superpowers/contas-teste.md`) vê o repertório. Abrir o PR e fazer o merge só com o "ok" do autor.

---

## Parte B: áudio

### Task 9: Armazenamento (memória, pasta local e R2) e configuração

**Files:**
- Create: `backend/src/hallel/audio/__init__.py`, `armazenamento.py` e `rotas_dev.py`
- Modify:
  - `backend/pyproject.toml`: `boto3`;
  - `backend/src/hallel/config.py`;
  - `backend/src/hallel/main.py`;
  - `backend/tests/conftest.py`: fixture `armazenamento`, que sobrescreve `get_armazenamento` com `ArmazenamentoMemoria`;
  - `.gitignore`: `backend/.armazenamento/`.
- Test: `backend/tests/audio/test_armazenamento.py`

**Interfaces:**
- Produces:
  - **Configuração nova em `Settings`:** `armazenamento: Literal["memoria", "local", "r2"] = "local"`, `pasta_armazenamento: str = ".armazenamento"`, `r2_conta: str = ""`, `r2_chave_id: str = ""`, `r2_chave_secreta: str = ""` e `r2_bucket: str = ""`.
  - **`class Armazenamento(Protocol)`:**
    - `link_envio(chave: str, tipo: str, validade_s: int = 3600) -> str`
    - `link_leitura(chave: str, nome_arquivo: str, validade_s: int = 3600) -> str`
    - `tamanho(chave: str) -> int | None`
    - `baixar(chave: str, destino: Path) -> None`
    - `enviar(origem: Path, chave: str, tipo: str) -> None`
    - `apagar(chaves: list[str]) -> None`
  - **Implementações:** `ArmazenamentoMemoria`, `ArmazenamentoLocal(pasta)` e `ArmazenamentoR2(conta, chave_id, chave_secreta, bucket)`.
  - **`get_armazenamento() -> Armazenamento`:** dependência do FastAPI, criada pela configuração.
- **R2:** usa `boto3.client("s3", endpoint_url=f"https://{conta}.r2.cloudflarestorage.com", region_name="auto", ...)`.
  - `link_envio`: `generate_presigned_url("put_object", Params={Bucket, Key, ContentType})`.
  - `link_leitura`: `generate_presigned_url("get_object", Params={..., "ResponseContentDisposition": f"attachment; filename*=UTF-8''{quote(nome)}"})`.
- **Local:**
  - os links apontam para `/api/dev-arquivos/{chave}?nome=...`;
  - `rotas_dev.py` serve `GET` (com o nome do download) e `PUT` (que grava o corpo bruto) nesse caminho;
  - essas rotas só são incluídas em `create_app` quando `armazenamento == "local"`, e recusam chaves com `..`.

- [ ] **Step 1: Escreva os testes que falham.**
  - A memória e a pasta local completam a ida e volta: enviar, ver o tamanho, baixar o mesmo conteúdo, apagar e ver `None`.
  - Com `armazenamento=local`, um `PUT` seguido de `GET` em `/api/dev-arquivos/x/y.mp3` devolve os mesmos bytes e o `Content-Disposition` com o nome.
  - `/api/dev-arquivos/../segredo` devolve 404.
  - O `ArmazenamentoR2` gera um link de envio que contém o bucket e `X-Amz-Signature`. Esse teste não usa rede: o presign é local.
- [ ] **Step 2: Rode e confira que falham.** O esperado é FAIL.
- [ ] **Step 3: Implemente o armazenamento.** Os valores do R2 vêm só de variáveis de ambiente; nada é escrito no código.
- [ ] **Step 4: Rode e confira que passam.** Rode `pip install -e '.[dev]' && pytest -q -W error && ruff check . && ruff format --check .`. O esperado é PASS.
- [ ] **Step 5: Commite.** Mensagem: `feat(audio): armazenamento em memória, pasta local e R2`.

### Task 10: Geração de outro tom com ffmpeg e Rubber Band

**Files:**
- Create: `backend/src/hallel/audio/geracao.py`
- Modify:
  - `backend/Dockerfile`: `apt-get install -y --no-install-recommends ffmpeg`, antes do `pip install`, e limpeza de `/var/lib/apt/lists`;
  - `.github/workflows/ci.yml`: `sudo apt-get install -y ffmpeg` no job do back-end.
- Test: `backend/tests/audio/test_geracao.py`

**Interfaces:**
- Produces:
  - `class FalhaGeracao(Exception)`
  - `Gerador = Callable[[Path, Path, int], None]`
  - `mudar_tom(origem: Path, destino: Path, semitons: int) -> None`, que gera MP3 a 160 kbps, muda só a altura e mantém a duração
  - `get_gerador() -> Gerador`, uma dependência que devolve `mudar_tom`
- **Comando:**

  ```
  ffmpeg -nostdin -hide_banner -loglevel error -y -i ORIGEM -vn -af rubberband=pitch={2**(s/12):.6f}:pitchq=quality -c:a libmp3lame -b:a 160k DESTINO
  ```

  Roda com `subprocess.run(..., timeout=180, check=False)`. Saída diferente de zero ou estouro de tempo levantam `FalhaGeracao`.

- [ ] **Step 1: Escreva os testes que falham.** Gere um seno com `ffmpeg -f lavfi -i sine=frequency=440:duration=3`.
  - `mudar_tom(..., 12)` produz um arquivo de cerca de 3 s (±0,1 s, medido com `ffprobe`) que, decodificado para PCM s16 mono e contado pelos cruzamentos do zero em Python puro, fica em 880 Hz ±2%.
  - Com +2, fica em 493,9 Hz ±2%.
  - Uma origem inexistente levanta `FalhaGeracao`.
  - Marque o módulo com `pytest.mark.skipif(shutil.which("ffmpeg") is None, ...)`.
- [ ] **Step 2: Rode e confira que falham.** Rode `pytest tests/audio/test_geracao.py -q`. O esperado é FAIL. Se o ffmpeg local não tiver `rubberband` (verifique com `ffmpeg -hide_banner -filters | grep rubberband`), avise o autor antes de instalar qualquer coisa.
- [ ] **Step 3: Implemente `mudar_tom`.**
- [ ] **Step 4: Rode e confira que passam.** Também rode `docker build -t hallel-api backend && docker run --rm --entrypoint ffmpeg hallel-api -hide_banner -filters | grep rubberband`. O esperado é ver a linha do filtro `rubberband`.
- [ ] **Step 5: Checkpoint de escuta.** Com um áudio real que o autor fornecer (fora do git, por exemplo `/home/gregarc98/...`):
  - gere +2 e −3 com `pitchq=quality` e com `pitchq=quality:formant=preserved`;
  - meça o tempo de cada geração;
  - entregue os arquivos para o autor ouvir.
  Fique com a opção que ele escolher (ajuste o comando e o teste) e anote o tempo medido no PR. A meta é de até ~20 s para 4 minutos.
- [ ] **Step 6: Commite.** Mensagem: `feat(audio): geração de outro tom com ffmpeg e Rubber Band`.

### Task 11: Migração e envio, troca e remoção do áudio (API)

**Files:**
- Create: `backend/migrations/versions/0003_audio.py`, `backend/src/hallel/audio/esquemas.py`, `servico.py` e `rotas.py`
- Modify:
  - `repertorio/modelos.py`: campos de áudio e `AudioVersao`;
  - `repertorio/esquemas.py`: `audio_tom: str | None` em `MusicaResumo` e `MusicaSaida`;
  - `repertorio/servico.py`: `excluir` chama `audio.servico.apagar_audio`;
  - `main.py` e `validacao.py`.
- Test: `backend/tests/audio/test_envio.py`

**Interfaces:**
- Consumes: `Armazenamento`, `get_armazenamento`, `Gerador` e `get_gerador` (tarefas 9 e 10), e `deslocamento` (Tarefa 1).
- Produces:
  - **Colunas novas em `Musica`:** `audio_chave String(300)|None`, `audio_tipo String(40)|None` e `audio_tom String(4)|None`, com `CheckConstraint` de que as três são nulas juntas ou preenchidas juntas.
  - **Tabela `audio_versoes`:** `AudioVersao(id, musica_id FK ondelete=CASCADE, semitons SmallInteger, chave String(300), criado_em)`, com `UniqueConstraint("musica_id", "semitons")` e `CheckConstraint("semitons BETWEEN -5 AND 6 AND semitons <> 0")`.
  - **`TIPOS = {"audio/mpeg": ".mp3", "audio/mp4": ".m4a", "audio/x-m4a": ".m4a", "audio/wav": ".wav", "audio/x-wav": ".wav", "audio/wave": ".wav"}`.** O limite é `30 * 1024 * 1024`.
  - **Chave:** `ministerios/{mid}/musicas/{id}/{uuid4().hex}{ext}`, e a das versões `.../{uuid}.{semitons:+d}.mp3`.
  - **Funções do serviço:**
    - `iniciar_envio(musica, tipo, tamanho, arm) -> EnvioSaida(url, chave, tipo)`
    - `confirmar_envio(db, musica, chave, tom, arm, gerador) -> Musica`
    - `mudar_tom_do_audio(db, musica, tom, arm) -> Musica`
    - `apagar_audio(db, musica, arm) -> None`
    - `gerar_versao(db, musica, semitons, arm, gerador) -> AudioVersao`, implementada na Tarefa 12
  - **Rotas (todas de líder):**
    - `POST /api/musicas/{id}/audio/envio` com `{tipo, tamanho}` devolve `EnvioSaida`;
    - `PUT /api/musicas/{id}/audio` com `{chave, tom}` devolve `MusicaSaida`;
    - `PATCH /api/musicas/{id}/audio` com `{tom}` devolve `MusicaSaida`;
    - `DELETE /api/musicas/{id}/audio` devolve 204.
- **Regras:**
  - O `PUT` aceita só uma chave com o prefixo da própria música e que exista no armazenamento com no máximo 30 MB.
  - Trocar o áudio apaga o original antigo e todas as versões, no armazenamento e no banco.
  - Se `tom != tom_original`, o `PUT` gera na hora a versão de `deslocamento(tom, tom_original)`.
  - O `PATCH` apaga as versões.
  - Excluir a música apaga tudo no armazenamento.

- [ ] **Step 1: Escreva os testes que falham.** Use `ArmazenamentoMemoria` e um gerador falso que copia o arquivo e conta as chamadas.
  - Um tipo `video/mp4` devolve 422 "Envie um áudio MP3, M4A ou WAV.".
  - `tamanho` de 31 MB devolve "O áudio pode ter no máximo 30 MB.".
  - Uma chave que não existe devolve "Não achei o áudio enviado. Tente de novo.".
  - Uma chave de outra música é recusada.
  - O membro recebe 403.
  - Um `PUT` com áudio em D numa cifra em E gera uma versão +2.
  - Trocar o áudio apaga as chaves antigas.
  - O `PATCH` apaga as versões.
  - O `DELETE` da música apaga tudo da memória.
- [ ] **Step 2: Rode e confira que falham.** O esperado é FAIL.
- [ ] **Step 3: Implemente.** A migração `0003` tem `down_revision="0002"`.
- [ ] **Step 4: Rode e confira que passam.** Rode `pytest -q -W error && ruff check . && ruff format --check .`. O esperado é PASS.
- [ ] **Step 5: Commite.** Mensagem: `feat(audio): envio, troca e remoção do áudio da música`.

### Task 12: Link do áudio no tom pedido, com geração única

**Files:**
- Modify: `backend/src/hallel/audio/servico.py` e `rotas.py`
- Test: `backend/tests/audio/test_link.py`

**Interfaces:**
- Produces:
  - **Rota:** `POST /api/musicas/{id}/audio/link`, de membro ativo, recebe `{tom}` e devolve `LinkSaida(url: str, tom: str, nome_arquivo: str)`.
  - **Tom igual a `audio_tom`:** devolve o link do original, com o nome `"{titulo} - TOM {tom}{ext original}"`.
  - **Outro tom:**
    - calcula `s = deslocamento(audio_tom, tom)`;
    - `gerar_versao` faz `SELECT pg_advisory_xact_lock(musica_id, s)` e procura a versão de novo;
    - se ela não existir, baixa o original para um diretório temporário, chama o gerador, envia o resultado e grava a `AudioVersao`;
    - o nome do arquivo é `"{titulo} - TOM {tom}.mp3"`.
  - **Erros:**
    - música sem áudio: 404 "Esta música ainda não tem áudio.";
    - `FalhaGeracao`: 502 "Não consegui preparar o áudio neste tom. Tente de novo.";
    - tom inválido: 422.

- [ ] **Step 1: Escreva os testes que falham**
  - Pedir o tom do áudio não chama o gerador.
  - Pedir F duas vezes chama o gerador **uma vez** e devolve o mesmo nome. Isso cobre o item 4 do *Review Focus*: depois de conseguir a trava, o serviço procura a versão de novo.
  - Com a cifra em E e o áudio em D, pedir B grava `semitons=-3`.
  - O membro de outro ministério recebe 403.
  - O gerador falso que levanta `FalhaGeracao` leva ao 502 com a mensagem.
- [ ] **Step 2: Rode e confira que falham.** O esperado é FAIL.
- [ ] **Step 3: Implemente.**
- [ ] **Step 4: Rode e confira que passam.** O esperado é PASS.
- [ ] **Step 5: Commite.** Mensagem: `feat(audio): link do áudio no tom pedido, gerando cada tom uma vez`.

### Task 13: Player (tocar, preparar, baixar e Moises)

**Files:**
- Create: `frontend/src/componentes/Player.tsx`, `frontend/src/api/audio.ts`
- Modify: `frontend/src/api/repertorio.ts`, para incluir `audio_tom: string | null` em `MusicaResumo` e `Musica`; `Musica.tsx`, para mostrar o Player quando `audio_tom` existe; e `componentes.css`, para `.player`, `.player__linha`, `.player__acoes` e `.player__botao`, copiados da maquete
- Test: `Player.test.tsx`

**Interfaces:**
- Consumes: `POST /musicas/{id}/audio/link`.
- Produces:
  - `pedirLink(id: number, tom: string): Promise<{ url: string; tom: string; nome_arquivo: string }>`
  - `<Player musicaId titulo artista tomAtual tomOriginal />`
- **Comportamento:**
  - **Espera antes de pedir:** quando `tomAtual` muda, o Player espera 1000 ms sem nova mudança antes de pedir o link. Enquanto espera ou gera:
    - pausa o áudio;
    - mostra "Preparando o áudio em {tom}…" em `aria-live="polite"`;
    - desativa tocar, Baixar e Moises.
  - **`<audio preload="none">`:** um só elemento, com `src` igual ao link.
  - **Rótulo:** "Áudio em {tomAtual}", seguido de "· tom original" ou "· original em {tomOriginal}".
  - **Link vencido:** o link vale até `Date.now() + 55 min`. Antes de tocar, baixar ou compartilhar, se ele tiver passado desse prazo, o Player pede outro. No evento `error` do `<audio>`, pede outro uma vez e tenta de novo.
  - **Baixar:** um `<a href={url} download={nome_arquivo}>`, sempre visível.
  - **Moises:** só aparece se `navigator.canShare?.({ files: [new File([], "a.mp3", { type: "audio/mpeg" })] })`.
    - Ao tocar, o Player busca o arquivo (`fetch(url)` e depois `blob`) e chama `navigator.share({ files: [file] })`.
    - Se o navegador recusar com `NotAllowedError` porque o gesto se perdeu na espera, aparece o botão "Compartilhar agora", que chama o `share` de novo, num toque novo.
  - **Tela de bloqueio:** `navigator.mediaSession.metadata = new MediaMetadata({ title, artist })` quando disponível.

- [ ] **Step 1: Escreva os testes que falham.** Use os timers falsos do Vitest e o `fetch` simulado.
  - Três mudanças de tom em 500 ms fazem **um** pedido de link, só para o último tom. Isso cobre o item 4 do *Review Focus*.
  - Durante a espera aparece "Preparando o áudio em F…", e o botão "Tocar" fica desativado.
  - O "Baixar" tem `download="Felicidade no Serviço - 410 CC - TOM F.mp3"`.
  - Depois de avançar 56 minutos, tocar faz um novo pedido de link antes de dar `play`. Isso cobre o item 5 do *Review Focus*.
  - Um `error` no `<audio>` faz um novo pedido.
  - Sem `navigator.canShare`, o botão Moises não aparece.
  - Com um `share` que rejeita `NotAllowedError`, aparece "Compartilhar agora".
- [ ] **Step 2: Rode e confira que falham.** O esperado é FAIL.
- [ ] **Step 3: Implemente o Player.**
- [ ] **Step 4: Rode e confira que passam.** Rode `npx vitest run && npx tsc -b && npm run lint`. O esperado é PASS.
- [ ] **Step 5: Commite.** Mensagem: `feat(frontend): player com tom escolhido, Baixar e Moises`.

### Task 14: Envio do áudio pelo líder

**Files:**
- Create: `frontend/src/componentes/FolhaAudio.tsx`
- Modify: `frontend/src/api/audio.ts` e `Musica.tsx`, para o item do ⋮ "Enviar áudio" ou "Trocar áudio"
- Test: `FolhaAudio.test.tsx`

**Interfaces:**
- Consumes: as rotas de líder da Tarefa 11.
- Produces:
  - `iniciarEnvio(id, tipo, tamanho)`
  - `enviarArquivo(url, arquivo, tipo, aoProgredir: (fracao: number) => void)`, com `XMLHttpRequest` e `PUT` para ter o progresso
  - `confirmarEnvio(id, chave, tom)`, `mudarTomDoAudio(id, tom)` e `removerAudio(id)`
- **A folha (`Folha`) tem:**
  - título "Enviar áudio" ou "Trocar áudio";
  - botão "Escolher arquivo", com `accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,.mp3,.m4a,.wav"`;
  - campo "Tom do áudio", já preenchido com `tom_original`, ou com `audio_tom` quando a música já tem áudio;
  - barra de progresso "Enviando… 40%";
  - texto "Preparando o áudio no tom da cifra…" quando o tom do áudio difere;
  - botões Cancelar e Salvar.
- **Música com áudio:**
  - mudar só o tom e salvar chama o `PATCH`;
  - o link "Remover áudio" pede confirmação ("Remover o áudio?" / "Os tons já preparados também serão apagados.") antes de chamar o `DELETE`.
- **Validações antes de enviar:** o tipo ("Envie um áudio MP3, M4A ou WAV.") e o tamanho ("O áudio pode ter no máximo 30 MB.").

- [ ] **Step 1: Escreva os testes que falham**
  - O fluxo feliz chama, em ordem, `envio`, depois o `PUT` no link (com o XHR simulado) e por fim o `PUT /audio` com o tom.
  - Um arquivo de 31 MB mostra o erro e não faz nenhuma chamada.
  - Mudar só o tom chama o `PATCH`.
  - Remover pede confirmação e chama o `DELETE`.
  - O membro não vê o item no ⋮.
- [ ] **Step 2: Rode e confira que falham.** O esperado é FAIL.
- [ ] **Step 3: Implemente a folha.**
- [ ] **Step 4: Rode e confira que passam.** O esperado é PASS.
- [ ] **Step 5: Checkpoint visual com áudio real.** Com o armazenamento local:
  - o líder envia o áudio do autor;
  - abra a música como membro, toque, mude o tom e veja "Preparando", baixe e confira o nome do arquivo;
  - no celular do autor, pela rede local ou depois do deploy, teste o Moises e a tela apagada.
  Mostre ao autor e siga só com o "ok" dele.
- [ ] **Step 6: Commite.** Mensagem: `feat(frontend): envio, troca e remoção do áudio pelo líder`.

### Task 15: R2 em produção e publicação da Parte B

**Files:**
- Modify:
  - `docs/deploy.md`: seção "R2", com a criação do bucket, o CORS, o token, as variáveis do Cloud Run e a memória e CPU, se mudarem;
  - `backend/.env.exemplo`: os nomes das variáveis novas, sem valores.

- [ ] **Step 1: Escreva o guia do autor em `docs/deploy.md`.** O autor faz cada passo no painel da Cloudflare; você não digita nenhum dado de pagamento.
  1. Ativar o R2 (o checkout é feito pelo autor).
  2. Criar o bucket privado `hallel-audios`.
  3. Configurar o CORS: `AllowedOrigins ["https://hallel.pages.dev", "http://localhost:5173"]`, `AllowedMethods ["GET", "PUT"]`, `AllowedHeaders ["Content-Type"]` e `MaxAgeSeconds 3600`.
  4. Criar um token "Object Read & Write" só para esse bucket.
  5. Guardar `R2_CONTA`, `R2_CHAVE_ID`, `R2_CHAVE_SECRETA` e `R2_BUCKET` em `.superpowers/deploy.env`.
- [ ] **Step 2: Espere o autor dizer que concluiu os passos.**
- [ ] **Step 3: Publique.**
  - Migração `0003` no Neon.
  - Deploy do Cloud Run com `ARMAZENAMENTO=r2` e as quatro variáveis passadas como segredo ou env, lidas do arquivo sem `source` e sem eco. Comece com `--memory 1Gi` só se a geração falhar com 512Mi, e meça.
  - Push do Pages.
- [ ] **Step 4: Verifique no ar.** Confira que:
  - o líder de teste envia um áudio;
  - o membro de teste toca o original e pede outro tom;
  - o tempo da primeira geração, com e sem arranque a frio, fica anotado no PR;
  - o segundo pedido do mesmo tom é instantâneo;
  - Baixar entrega "… - TOM X.mp3".
- [ ] **Step 5: Commite e abra o PR.** Mensagem: `docs(deploy): R2 e áudio em produção`. Faça o merge só com o "ok" do autor. Por fim, atualize o `estado.md` do Hallel no vault.
