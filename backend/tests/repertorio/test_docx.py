import io
import os
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape

import pytest

from hallel.repertorio.docx import DocxIlegivel, extrair_texto

W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"


def docx_de(paragrafos: list[list[str | tuple]], com_borda: bool = False) -> bytes:
    """Monta um .docx mínimo: str vira w:t; ("tab",) e ("br",) viram w:tab e w:br."""
    corpo = []
    for runs in paragrafos:
        xml = ""
        if com_borda:
            xml += '<w:pPr><w:pBdr><w:top w:val="single" w:sz="4"/></w:pBdr></w:pPr>'
        for item in runs:
            if isinstance(item, str):
                xml += f'<w:r><w:t xml:space="preserve">{escape(item)}</w:t></w:r>'
            elif item[0] == "tab":
                xml += "<w:r><w:tab/></w:r>"
            elif item[0] == "br":
                xml += "<w:r><w:br/></w:r>"
        corpo.append(f"<w:p>{xml}</w:p>")
    documento = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        f'<w:document xmlns:w="{W}"><w:body>{"".join(corpo)}</w:body></w:document>'
    )
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("word/document.xml", documento)
    return buf.getvalue()


def test_preserva_espacos_e_junta_runs():
    d = docx_de([["       E", "  D/E"], ["No serviço do meu Rei"]])
    assert extrair_texto(d) == "       E  D/E\nNo serviço do meu Rei"


def test_tab_e_quebra_manual():
    d = docx_de([["E", ("tab",), "D/E"], ["linha 1", ("br",), "linha 2"]])
    assert extrair_texto(d) == "E       D/E\nlinha 1\nlinha 2"


def test_nao_confunde_w_top():
    assert "top" not in extrair_texto(docx_de([["Lá"]], com_borda=True))


def test_arquivo_que_nao_e_docx():
    with pytest.raises(DocxIlegivel):
        extrair_texto(b"isto nao e um zip")


def test_zip_sem_documento_xml():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("outro.txt", "x")
    with pytest.raises(DocxIlegivel):
        extrair_texto(buf.getvalue())


def test_xml_quebrado():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("word/document.xml", "<w:document")
    with pytest.raises(DocxIlegivel):
        extrair_texto(buf.getvalue())


@pytest.mark.skipif(
    not os.environ.get("HALLEL_CIFRAS_REAIS"),
    reason="pasta com .docx reais fora do git",
)
def test_felicidade_real():
    p = Path(os.environ["HALLEL_CIFRAS_REAIS"]) / "Felicidade no Serviço - 410 CC - TOM E.docx"
    texto = extrair_texto(p.read_bytes())
    # o documento real começa com um parágrafo vazio
    linhas = [linha.strip() for linha in texto.splitlines() if linha.strip()]
    assert linhas[0] == "Tom: E" and "[Intro]" in texto
