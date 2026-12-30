"""Leitura do texto de um .docx, preservando espaços, tabulações e quebras."""

import io
import zipfile
from xml.etree import ElementTree

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


class DocxIlegivel(Exception):
    """O arquivo não é um .docx que dê para ler."""


def _texto_do_paragrafo(p: ElementTree.Element) -> str:
    texto = ""
    for el in p.iter():
        if el.tag == f"{W}t":
            texto += el.text or ""
        elif el.tag == f"{W}tab":
            texto += "\t"
        elif el.tag == f"{W}br":
            texto += "\n"
    return "\n".join(linha.expandtabs(8) for linha in texto.split("\n"))


def extrair_texto(conteudo: bytes) -> str:
    """Um parágrafo (w:p) por linha; w:br vira quebra, w:tab vira tabulação (colunas de 8)."""
    try:
        with zipfile.ZipFile(io.BytesIO(conteudo)) as z:
            raiz = ElementTree.fromstring(z.read("word/document.xml"))
    except (zipfile.BadZipFile, KeyError, ElementTree.ParseError) as erro:
        raise DocxIlegivel from erro
    corpo = raiz.find(f"{W}body")
    if corpo is None:
        raise DocxIlegivel
    return "\n".join(_texto_do_paragrafo(p) for p in corpo.iter(f"{W}p"))
