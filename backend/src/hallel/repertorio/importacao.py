"""Leitura de um .docx de cifra: título, artista, tom e cabeçalho."""

import re
from dataclasses import dataclass

from hallel.repertorio.cifra import eh_linha_de_acordes
from hallel.repertorio.docx import DocxIlegivel, extrair_texto
from hallel.repertorio.tons import normalizar_tom

_COPIA = re.compile(r"\s*\(\d+\)$")
_TOM_NO_NOME = re.compile(r"(?i)^(.*?)\s*-\s*TOM\s+(\S+)$")
_HINO = re.compile(r"(?i)^(H?CC\s*\d+|\d+\s*H?CC)$")
_LINHA_TOM = re.compile(r"(?i)^\s*tom\s*:\s*(\S+)")
_SECAO = re.compile(r"^\s*\[.+?\]\s*(.*)$")


@dataclass
class ArquivoLido:
    """cifra None = nada foi lido; motivo None = pode ser salvo.

    Nas falhas depois da leitura, cifra traz o texto lido; tom traz o tom bruto se for inválido
    e o normalizado nos outros casos (None se não houver tom válido).
    """

    nome: str
    titulo: str
    artista: str | None
    tom: str | None
    cifra: str | None
    motivo: str | None


def dados_do_nome(nome_arquivo: str) -> tuple[str, str | None, str | None]:
    """Título, artista e tom bruto do nome "Título - Artista - TOM X (1).docx".

    Hinos ("CC 328", "HCC 25", "410 CC") no lugar do artista vão para o título, entre
    parênteses.
    """
    base = re.sub(r"\.[^./\\]+$", "", nome_arquivo).strip()
    base = _COPIA.sub("", base).strip()
    tom: str | None = None
    achado = _TOM_NO_NOME.match(base)
    if achado:
        base, tom = achado.group(1).strip(), achado.group(2)
    if " - " not in base:
        return base, None, tom
    titulo, direita = (parte.strip() for parte in base.rsplit(" - ", 1))
    if _HINO.match(direita):
        return f"{titulo} ({direita})", None, tom
    return titulo, direita or None, tom


def separar_cabecalho(texto: str) -> tuple[str | None, str]:
    """Devolve o tom bruto da linha "Tom:" e a cifra sem o cabeçalho.

    O cabeçalho é tudo o que vem antes da primeira seção ou linha de acordes; a primeira
    linha "Tom:" dele dá o tom. Sem seção nem acordes, a cifra é o que vem depois do "Tom:".
    """
    linhas = texto.splitlines()
    tom: str | None = None
    depois_do_tom = 0
    for i, linha in enumerate(linhas):
        if _SECAO.match(linha) or eh_linha_de_acordes(linha):
            return tom, "\n".join(linhas[i:])
        achado = _LINHA_TOM.match(linha)
        if achado and tom is None:
            tom, depois_do_tom = achado.group(1), i + 1
    return tom, "\n".join(linhas[depois_do_tom:]).strip("\n")


def _tem_acordes(cifra: str) -> bool:
    """Há linha de acordes, inclusive no resto de uma linha de seção como "[Intro] E  D/E"."""
    for linha in cifra.splitlines():
        secao = _SECAO.match(linha)
        if eh_linha_de_acordes(secao.group(1) if secao else linha):
            return True
    return False


def ler_arquivo(nome: str, conteudo: bytes) -> ArquivoLido:
    titulo, artista, tom_do_nome = dados_do_nome(nome)

    def lido(tom: str | None, cifra: str | None, motivo: str | None) -> ArquivoLido:
        return ArquivoLido(nome, titulo, artista, tom, cifra, motivo)

    try:
        texto = extrair_texto(conteudo)
    except DocxIlegivel:
        return lido(None, None, "Não consegui ler este arquivo. Ele é um .docx?")
    tom_bruto, cifra = separar_cabecalho(texto)
    cifra = cifra.rstrip()  # linhas em branco no fim não voltam do ChordPro
    tom_bruto = tom_bruto or tom_do_nome
    if not tom_bruto:
        return lido(None, cifra, "Não achei a linha “Tom:”")
    tom = normalizar_tom(tom_bruto)
    if tom is None:
        return lido(tom_bruto, cifra, f"O tom “{tom_bruto}” não é válido.")
    if not _tem_acordes(cifra):
        return lido(tom, cifra, "Não achei nenhuma linha de acordes.")
    return lido(tom, cifra, None)
