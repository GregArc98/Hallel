import os
from pathlib import Path

import pytest

from hallel.repertorio.importacao import ler_arquivo, separar_cabecalho, titulo_e_tom_do_nome
from tests.repertorio.apoio import docx_de


def test_titulo_e_tom_do_nome():
    assert titulo_e_tom_do_nome("Felicidade no Serviço - 410 CC - TOM E.docx") == (
        "Felicidade no Serviço - 410 CC",
        "E",
    )
    assert titulo_e_tom_do_nome("Noite de Paz - tom f#.docx") == ("Noite de Paz", "f#")
    assert titulo_e_tom_do_nome("Grande É o Senhor.docx") == ("Grande É o Senhor", None)


def test_cabecalho():
    tom, cifra = separar_cabecalho("Tom: E\nFELICIDADE NO SERVIÇO\n\n[Intro] E  D/E\nLá")
    assert tom == "E" and cifra == "[Intro] E  D/E\nLá"


def test_cabecalho_descarta_linhas_em_branco_do_inicio():
    tom, cifra = separar_cabecalho("\n\nTom: E\nTÍTULO\n\n[Intro] E")
    assert tom == "E" and cifra == "[Intro] E"


def test_linha_com_minuscula_encerra_o_cabecalho():
    tom, cifra = separar_cabecalho("Tom: E\nTÍTULO\nLetra solta\n[Intro] E")
    assert tom == "E" and cifra == "Letra solta\n[Intro] E"


def test_linha_de_acordes_encerra_o_cabecalho():
    tom, cifra = separar_cabecalho("Tom: E\nE  D/E\nLá")
    assert tom == "E" and cifra == "E  D/E\nLá"


def test_variacoes_da_linha_tom():
    for linha in ("TOM: Gb", "Tom:E", "tom :  f#"):
        assert separar_cabecalho(linha + "\n[Intro] E")[0] is not None


def test_ler_arquivo_ok():
    a = ler_arquivo("X - TOM G.docx", docx_de([["Tom: E"], ["X"], ["[Intro] E  D/E"]]))
    assert (a.titulo, a.tom, a.motivo) == ("X", "E", None)  # a linha Tom: vence o nome
    assert a.cifra == "[Intro] E  D/E"


def test_tom_pelo_nome_quando_falta_a_linha():
    assert ler_arquivo("X - TOM A#.docx", docx_de([["[Intro] E"]])).tom == "Bb"


def test_sem_tom():
    a = ler_arquivo("X.docx", docx_de([["[Intro] E"]]))
    assert a.motivo == "Não achei a linha “Tom:”"


def test_tom_invalido():
    a = ler_arquivo("X.docx", docx_de([["Tom: H"], ["[Intro] E"]]))
    assert a.motivo == "O tom “H” não é válido."


def test_sem_acordes():
    a = ler_arquivo("X.docx", docx_de([["Tom: E"], ["só letra"]]))
    assert a.motivo == "Não achei nenhuma linha de acordes."


def test_ilegivel():
    a = ler_arquivo("X.docx", b"pdf?")
    assert a.motivo == "Não consegui ler este arquivo. Ele é um .docx?"
    assert a.titulo == "X"


@pytest.mark.skipif(
    not os.environ.get("HALLEL_CIFRAS_REAIS"),
    reason="pasta com .docx reais fora do git",
)
def test_felicidade_real():
    nome = "Felicidade no Serviço - 410 CC - TOM E.docx"
    a = ler_arquivo(nome, (Path(os.environ["HALLEL_CIFRAS_REAIS"]) / nome).read_bytes())
    assert a.titulo == "Felicidade no Serviço - 410 CC"
    assert a.tom == "E" and a.motivo is None
    assert a.cifra.startswith("[Intro]")


def test_falhas_devolvem_o_que_foi_lido():
    sem_tom = ler_arquivo("X.docx", docx_de([["[Intro] E"]]))
    assert (sem_tom.tom, sem_tom.cifra) == (None, "[Intro] E")
    invalido = ler_arquivo("X.docx", docx_de([["Tom: H"], ["[Intro] E"]]))
    assert (invalido.tom, invalido.cifra) == ("H", "[Intro] E")
    sem_acordes = ler_arquivo("X.docx", docx_de([["Tom: gb"], ["só letra"]]))
    assert (sem_acordes.tom, sem_acordes.cifra) == ("F#", "só letra")
    assert ler_arquivo("X.docx", b"pdf?").cifra is None


def test_marca_de_copia_no_nome():
    assert titulo_e_tom_do_nome("X - TOM E (1).docx") == ("X", "E")
