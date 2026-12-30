"""Cifras: reconhecimento de acordes e conversão entre o formato do Word e o ChordPro.

No formato do Word os acordes ficam numa linha acima da letra, alinhados por coluna. No
ChordPro eles ficam dentro da letra, como [X], e não ocupam largura.
"""

import re

# re.ASCII e \Z: \d só pega 0-9 e o fim não aceita "\n", como no TypeScript
ACORDE = re.compile(
    r"^[A-G](#|b)?(maj|min|dim|aug|sus|add|m|M|°|º|\+|-|\d|#|b|\((?:[0-9#b+\-/]|M)+\))*"
    r"(/[A-G](#|b)?)?\Z",
    re.ASCII,
)
_REPETICAO = re.compile(r"^(\d+[xX]|[xX]\d+)\Z", re.ASCII)
_REPETICAO_COLADA = re.compile(r"\d+[xX]\Z", re.ASCII)

_SECAO = re.compile(r"^\[(.+?)\]\s*(.*)$")
_INICIO = re.compile(r"^\{start_of_section: (.*)\}$")
_FIM = "{end_of_section}"
_ACORDES_NO_TITULO = "{x_acordes_no_titulo}"
_MARCA = re.compile(r"\[([^\]]*)\]")


def _nucleo(pedaco: str) -> tuple[str, str, str]:
    """Separa os parênteses de fora: "(Bm" -> ("(", "Bm", ""); "A#7(5+))" -> ("", "A#7(5+)", ")").

    Na frente saem "(" e ")" (o ")" cobre um ")2x" solto). Atrás sai uma repetição colada
    ("A)2x" -> "A" e ")2x") e depois só o ")" que sobra.
    """
    inicio = len(pedaco) - len(pedaco.lstrip("()"))
    colada = _REPETICAO_COLADA.search(pedaco, inicio)
    fim = colada.start() if colada else len(pedaco)
    while fim > inicio and pedaco[fim - 1] == ")":
        miolo = pedaco[inicio:fim]
        if miolo.count(")") <= miolo.count("("):
            break
        fim -= 1
    return pedaco[:inicio], pedaco[inicio:fim], pedaco[fim:]


def _eh_anotacao(pedaco: str) -> bool:
    """Parêntese solto ou marca de repetição ("2x", "x3", ")2x")."""
    miolo = _nucleo(pedaco)[1]
    return not miolo or bool(_REPETICAO.match(miolo))


def _eh_acorde_na_linha(pedaco: str) -> bool:
    """Acorde, aceitando parênteses de fora como em "(Bm" ou "E/G#)"."""
    return bool(ACORDE.match(_nucleo(pedaco)[1]))


def eh_linha_de_acordes(linha: str) -> bool:
    """Todo pedaço é acorde ou anotação, e há pelo menos um acorde."""
    pedacos = linha.split()
    acordes = [_eh_acorde_na_linha(p) for p in pedacos]
    return any(acordes) and all(a or _eh_anotacao(p) for a, p in zip(acordes, pedacos, strict=True))


def tem_acordes(texto: str) -> bool:
    return any(eh_linha_de_acordes(linha) for linha in texto.splitlines())


def _inserir_acordes(letra: str, acordes: str) -> str:
    """Põe cada acorde da linha de cima na mesma coluna da letra, como [X]."""
    achados = list(re.finditer(r"\S+", acordes))
    if achados:
        letra = letra.ljust(achados[-1].start())
    for achado in reversed(achados):
        coluna = achado.start()
        letra = f"{letra[:coluna]}[{achado.group()}]{letra[coluna:]}"
    return letra.rstrip()


def texto_para_chordpro(texto: str) -> str:
    linhas = [linha.rstrip() for linha in texto.splitlines()]
    saida: list[str] = []
    secao_aberta = False
    i = 0
    while i < len(linhas):
        linha = linhas[i]
        i += 1
        secao = _SECAO.match(linha)
        if secao:
            if secao_aberta:
                saida.append(_FIM)
            secao_aberta = True
            saida.append(f"{{start_of_section: {secao.group(1)}}}")
            resto = secao.group(2)
            if resto:
                # qualquer texto depois do título volta igual: cada pedaço vira [X], com as
                # colunas contadas a partir do início da linha original
                saida.append(_ACORDES_NO_TITULO)
                saida.append(_inserir_acordes("", " " * (len(linha) - len(resto)) + resto))
        elif eh_linha_de_acordes(linha):
            letra = ""
            if i < len(linhas):
                proxima = linhas[i]
                if proxima and not _SECAO.match(proxima) and not eh_linha_de_acordes(proxima):
                    letra = proxima
                    i += 1
            saida.append(_inserir_acordes(letra, linha))
        else:
            saida.append(linha)
    if secao_aberta:
        saida.append(_FIM)
    return "\n".join(saida)


def _separar(linha: str) -> tuple[str, list[tuple[int, str]]]:
    """Separa a letra dos acordes [X], guardando a coluna (só da letra) de cada acorde."""
    letra = ""
    acordes: list[tuple[int, str]] = []
    fim = 0
    for marca in _MARCA.finditer(linha):
        letra += linha[fim : marca.start()]
        acordes.append((len(letra), marca.group(1)))
        fim = marca.end()
    return letra + linha[fim:], acordes


def _linha_de_acordes(acordes: list[tuple[int, str]]) -> str:
    saida = ""
    for coluna, acorde in acordes:
        if saida:
            coluna = max(coluna, len(saida) + 1)
        saida = saida.ljust(coluna) + acorde
    return saida


def chordpro_para_texto(chordpro: str) -> str:
    saida: list[str] = []
    titulo = ""
    acordes_no_titulo = False
    for bruta in chordpro.splitlines():
        linha = bruta.rstrip()
        inicio = _INICIO.match(linha)
        if inicio:
            titulo = f"[{inicio.group(1)}]"
            saida.append(titulo)
            acordes_no_titulo = False
        elif linha == _ACORDES_NO_TITULO:
            acordes_no_titulo = True
        elif linha.startswith("{") and linha.endswith("}"):
            continue  # {end_of_section} e diretivas desconhecidas
        else:
            letra, acordes = _separar(linha)
            if acordes_no_titulo:
                acordes_no_titulo = False
                saida[-1] = (titulo + _linha_de_acordes(acordes)[len(titulo) :]).rstrip()
            elif not acordes:
                saida.append(letra.rstrip())
            else:
                saida.append(_linha_de_acordes(acordes))
                if letra.strip():
                    saida.append(letra.rstrip())
    return "\n".join(saida)
