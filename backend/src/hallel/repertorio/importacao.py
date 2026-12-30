"""Leitura de um .docx de cifra: título, tom e cabeçalho."""

import re
from dataclasses import dataclass

from hallel.repertorio.cifra import eh_linha_de_acordes
from hallel.repertorio.docx import DocxIlegivel, extrair_texto
from hallel.repertorio.tons import normalizar_tom

_NOME = re.compile(r"(?i)^(.*?)\s*-\s*TOM\s+(\S+)(?:\s*\(\d+\))?\s*$")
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
    tom: str | None
    cifra: str | None
    motivo: str | None


def titulo_e_tom_do_nome(nome_arquivo: str) -> tuple[str, str | None]:
    base = re.sub(r"\.[^./\\]+$", "", nome_arquivo).strip()
    achado = _NOME.match(base)
    if achado:
        return achado.group(1).strip(), achado.group(2)
    return base, None


def separar_cabecalho(texto: str) -> tuple[str | None, str]:
    """Devolve o tom bruto da linha "Tom:" e a cifra sem o cabeçalho."""
    linhas = texto.splitlines()
    tom: str | None = None
    i = 0
    while i < len(linhas):
        linha = linhas[i]
        if _SECAO.match(linha) or eh_linha_de_acordes(linha):
            break
        achado = _LINHA_TOM.match(linha)
        if achado:
            if tom is None:
                tom = achado.group(1)
        elif linha.strip() and any(c.islower() for c in linha):
            break
        i += 1
    return tom, "\n".join(linhas[i:])


def _tem_acordes(cifra: str) -> bool:
    """Há linha de acordes, inclusive no resto de uma linha de seção como "[Intro] E  D/E"."""
    for linha in cifra.splitlines():
        secao = _SECAO.match(linha)
        if eh_linha_de_acordes(secao.group(1) if secao else linha):
            return True
    return False


def ler_arquivo(nome: str, conteudo: bytes) -> ArquivoLido:
    titulo, tom_do_nome = titulo_e_tom_do_nome(nome)

    try:
        texto = extrair_texto(conteudo)
    except DocxIlegivel:
        return ArquivoLido(
            nome, titulo, None, None, "Não consegui ler este arquivo. Ele é um .docx?"
        )
    tom_bruto, cifra = separar_cabecalho(texto)
    tom_bruto = tom_bruto or tom_do_nome
    if not tom_bruto:
        return ArquivoLido(nome, titulo, None, cifra, "Não achei a linha “Tom:”")
    tom = normalizar_tom(tom_bruto)
    if tom is None:
        return ArquivoLido(nome, titulo, tom_bruto, cifra, f"O tom “{tom_bruto}” não é válido.")
    if not _tem_acordes(cifra):
        return ArquivoLido(nome, titulo, tom, cifra, "Não achei nenhuma linha de acordes.")
    return ArquivoLido(nome, titulo, tom, cifra, None)
