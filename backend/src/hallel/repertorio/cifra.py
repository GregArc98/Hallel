"""Cifras: reconhecimento de acordes e conversão entre o formato do Word e o ChordPro.

No formato do Word os acordes ficam numa linha acima da letra, alinhados por coluna. No
ChordPro eles ficam dentro da letra, como [X], e não ocupam largura.
"""

import re

ACORDE = re.compile(r"^[A-G](#|b)?(m|maj|min|dim|aug|sus|add|°|º|\+|\d|\(|\)|M)*(/[A-G](#|b)?)?$")

_SECAO = re.compile(r"^\[(.+?)\]\s*(.*)$")
_INICIO = re.compile(r"^\{start_of_section: (.*)\}$")
_FIM = "{end_of_section}"
_ACORDES_NO_TITULO = "{x_acordes_no_titulo}"
_MARCA = re.compile(r"\[([^\]]*)\]")


def eh_linha_de_acordes(linha: str) -> bool:
    pedacos = linha.split()
    return bool(pedacos) and all(ACORDE.match(p) for p in pedacos)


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
            if eh_linha_de_acordes(resto):
                # as colunas contam a partir do início da linha original
                saida.append(_ACORDES_NO_TITULO)
                saida.append(_inserir_acordes("", " " * (len(linha) - len(resto)) + resto))
            elif resto:
                saida.append(resto)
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
