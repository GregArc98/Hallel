import os
import re
from pathlib import Path

import pytest

from hallel.repertorio.cifra import chordpro_para_texto, eh_linha_de_acordes, texto_para_chordpro
from hallel.repertorio.importacao import dados_do_nome, ler_arquivo, separar_cabecalho
from tests.repertorio.apoio import docx_de


def test_dados_do_nome():
    assert dados_do_nome("Felicidade no Serviço - 410 CC - TOM E.docx") == (
        "Felicidade no Serviço (410 CC)",
        None,
        "E",
    )
    assert dados_do_nome("Noite de Paz - tom f#.docx") == ("Noite de Paz", None, "f#")
    assert dados_do_nome("Grande É o Senhor.docx") == ("Grande É o Senhor", None, None)


def test_artista_do_nome():
    assert dados_do_nome("Primeiro Amor - Eli Soares.docx") == ("Primeiro Amor", "Eli Soares", None)
    assert dados_do_nome("Grande é o Senhor - Adhemar de Campos - TOM G.docx") == (
        "Grande é o Senhor",
        "Adhemar de Campos",
        "G",
    )
    assert dados_do_nome("Todo Som - Resgate(1).docx") == ("Todo Som", "Resgate", None)
    assert dados_do_nome("Todo Som - Resgate (2).docx") == ("Todo Som", "Resgate", None)
    # divide no último " - "
    assert dados_do_nome("Eu - Tu - Ele.docx") == ("Eu - Tu", "Ele", None)


def test_hino_do_cantor_cristao_fica_no_titulo():
    assert dados_do_nome("Sossegai - CC 328.docx") == ("Sossegai (CC 328)", None, None)
    assert dados_do_nome("Tu és Fiel, Senhor - HCC 25.docx") == (
        "Tu és Fiel, Senhor (HCC 25)",
        None,
        None,
    )
    assert dados_do_nome("Rude Cruz - hcc132.docx") == ("Rude Cruz (hcc132)", None, None)


def test_cabecalho():
    tom, cifra = separar_cabecalho("Tom: E\nFELICIDADE NO SERVIÇO\n\n[Intro] E  D/E\nLá")
    assert tom == "E" and cifra == "[Intro] E  D/E\nLá"


def test_cabecalho_descarta_linhas_em_branco_do_inicio():
    tom, cifra = separar_cabecalho("\n\nTom: E\nTÍTULO\n\n[Intro] E")
    assert tom == "E" and cifra == "[Intro] E"


def test_linha_com_minuscula_nao_encerra_o_cabecalho():
    # como em "1000 Graus": o cabeçalho vai até a primeira seção ou linha de acordes
    tom, cifra = separar_cabecalho("1000 Graus\nRenascer Praise\nTom: A\n\n[Intro] D  A")
    assert tom == "A" and cifra == "[Intro] D  A"


def test_primeira_linha_tom_vence():
    assert separar_cabecalho("Tom: E\nTom: G\n[Intro] E")[0] == "E"


def test_sem_secao_nem_acordes_a_cifra_e_o_que_vem_depois_do_tom():
    assert separar_cabecalho("Título\nTom: E\nsó letra") == ("E", "só letra")
    assert separar_cabecalho("só letra") == (None, "só letra")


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
    assert a.titulo == "Felicidade no Serviço (410 CC)" and a.artista is None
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
    assert dados_do_nome("X - TOM E (1).docx") == ("X", None, "E")


def test_ler_arquivo_traz_o_artista():
    a = ler_arquivo("Primeiro Amor - Eli Soares.docx", docx_de([["Tom: A"], ["[Intro] A"]]))
    assert (a.titulo, a.artista, a.tom, a.motivo) == ("Primeiro Amor", "Eli Soares", "A", None)


def test_linhas_em_branco_do_fim_saem_da_cifra():
    a = ler_arquivo("X.docx", docx_de([["Tom: E"], ["E"], ["Lá"], [""], ["  "]]))
    assert a.cifra == "E\nLá"


LINHAS_DOS_ARQUIVOS_REAIS = [
    "( Bm  F#m  Bm  G7M  D  F#m  G7M ) 2x",
    "( E  A  C#m  B )2x",
    "E     E7 (E F# G E/G#)",
    "(Em  G7M  A  C  D)",
    "Cm  Bb5  Gm 3x",
    "A5/E  Bb5/F 4x",
    "E/B                   (B G# F# A#7(5+))",
    "E7M/G#   C#7(9-)  F#7     B7(#9)",
]


def _sem_espaco_no_fim(texto: str) -> str:
    return "\n".join(linha.rstrip() for linha in texto.splitlines())


@pytest.mark.skipif(
    not os.environ.get("HALLEL_CIFRAS_REAIS"),
    reason="pasta com .docx reais fora do git",
)
def test_todos_os_arquivos_reais():
    pasta = Path(os.environ["HALLEL_CIFRAS_REAIS"])
    arquivos = sorted(pasta.glob("*.docx"))
    assert arquivos
    linhas: set[str] = set()
    for caminho in arquivos:
        a = ler_arquivo(caminho.name, caminho.read_bytes())
        assert a.motivo is None, (caminho.name, a.motivo)
        assert a.cifra is not None
        assert not re.search(r"(?im)^\s*tom\s*:", a.cifra), caminho.name  # cabeçalho saiu
        volta = chordpro_para_texto(texto_para_chordpro(a.cifra))
        assert _sem_espaco_no_fim(volta) == _sem_espaco_no_fim(a.cifra), caminho.name
        for linha in a.cifra.splitlines():
            secao = re.match(r"^\s*\[.+?\]\s*(.*)$", linha)
            linhas.add((secao.group(1) if secao else linha).strip())
    for esperada in LINHAS_DOS_ARQUIVOS_REAIS:
        assert eh_linha_de_acordes(esperada)
        # as linhas citadas estão mesmo nos arquivos (com os espaços do arquivo)
        assert any(" ".join(x.split()) == " ".join(esperada.split()) for x in linhas), esperada
