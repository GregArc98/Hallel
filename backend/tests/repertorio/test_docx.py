import io
import os
import zipfile
from pathlib import Path

import pytest

from hallel.repertorio.docx import DocxIlegivel, extrair_texto
from tests.repertorio.apoio import docx_de


def test_preserva_espacos_e_junta_runs():
    d = docx_de([["       E", "  D/E"], ["No serviço do meu Rei"]])
    assert extrair_texto(d) == "       E  D/E\nNo serviço do meu Rei"


def test_tab_e_quebra_manual():
    d = docx_de([["E", ("tab",), "D/E"], ["linha 1", ("br",), "linha 2"]])
    assert extrair_texto(d) == "E       D/E\nlinha 1\nlinha 2"


def test_nao_confunde_w_top():
    assert "top" not in extrair_texto(docx_de([["Lá"]], com_borda=True))


def test_parada_de_tabulacao_nao_vira_espaco():
    d = docx_de([["E", ("tab",), "D"], ["E"]], com_tabs=True)
    assert extrair_texto(d) == "E       D\nE"


def test_quebra_de_pagina_nao_divide_a_linha():
    d = docx_de([["E", ("br", "page"), "D"], ["a", ("br", "textWrapping"), "b"]])
    assert extrair_texto(d) == "ED\na\nb"


def test_caixa_de_texto_nao_duplica():
    d = docx_de([["Antes", ("caixa", "Dentro")]])
    assert extrair_texto(d).count("Dentro") == 1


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


def test_espacos_inquebraveis_viram_espaco():
    d = docx_de([["E\u00a0\u00a0D/E"], ["No\u00a0serviço\u2007do\u202fRei"]])
    assert extrair_texto(d) == "E  D/E\nNo serviço do Rei"
