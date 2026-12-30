"""Leitura do texto de um .docx, preservando espaços, tabulações e quebras."""

import io
import zipfile
from xml.etree import ElementTree

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
# espaços que não quebram (U+00A0, U+2007, U+202F) viram espaço comum
_ESPACOS = str.maketrans({"\u00a0": " ", "\u2007": " ", "\u202f": " "})


class DocxIlegivel(Exception):
    """O arquivo não é um .docx que dê para ler."""


def _coletar(no: ElementTree.Element) -> str:
    """Texto dos w:r debaixo de `no`, sem entrar em w:pPr nem em parágrafos aninhados."""
    texto = ""
    for filho in no:
        if filho.tag == f"{W}r":
            for item in filho:  # só filhos diretos do run (w:tabs/w:tab de w:pPr ficam de fora)
                if item.tag == f"{W}t":
                    texto += item.text or ""
                elif item.tag == f"{W}tab":
                    texto += "\t"
                elif item.tag == f"{W}br" and item.get(f"{W}type") in (None, "textWrapping"):
                    texto += "\n"
        elif filho.tag not in (f"{W}pPr", f"{W}p"):
            texto += _coletar(filho)  # w:hyperlink, w:ins, w:smartTag...
    return texto


def _texto_do_paragrafo(p: ElementTree.Element) -> str:
    return "\n".join(linha.expandtabs(8) for linha in _coletar(p).split("\n"))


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
    texto = "\n".join(_texto_do_paragrafo(p) for p in corpo.iter(f"{W}p"))
    return texto.translate(_ESPACOS)
