import json
from pathlib import Path

from hallel.repertorio.cifra import (
    ACORDE,
    chordpro_para_texto,
    eh_linha_de_acordes,
    tem_acordes,
    texto_para_chordpro,
)

REAIS = ["E", "D/E", "A/E", "F#m", "B", "B7", "C#m", "B/A", "E/G#", "E7/D", "A", "A#"]

FELICIDADE = (
    "[Intro] E  D/E  E  D/E\n"
    "E  D/E  E  D/E  A/E\n"
    "\n"
    "[Estrofe 1]\n"
    "       E\n"
    "No serviço do meu Rei eu sou feliz\n"
    "     F#m    B           E    B7\n"
    "Satisfeito, abençoado"
)


def test_acordes_reais_sao_acordes():
    assert all(ACORDE.match(a) for a in REAIS)


def test_palavras_nao_sao_acordes():
    assert not any(ACORDE.match(p) for p in ["No", "serviço", "H", "Rei"])


def test_linha_de_acordes():
    assert eh_linha_de_acordes("       E  D/E   A/E")
    assert not eh_linha_de_acordes("No serviço do meu Rei")
    assert not eh_linha_de_acordes("   ")


def test_chordpro_esperado():
    cp = texto_para_chordpro(FELICIDADE)
    # acordes nas colunas 8, 11, 16 e 19 da linha "[Intro] E  D/E  E  D/E"; [X] não ocupa largura
    assert cp.splitlines()[:3] == [
        "{start_of_section: Intro}",
        "{x_acordes_no_titulo}",
        "        [E]   [D/E]     [E]   [D/E]",
    ]
    assert "No serv[E]iço do meu Rei eu sou feliz" in cp  # E na coluna 7
    assert "{end_of_section}\n{start_of_section: Estrofe 1}" in cp
    assert cp.endswith("{end_of_section}")


def test_ida_e_volta():
    assert chordpro_para_texto(texto_para_chordpro(FELICIDADE)) == FELICIDADE


def test_acorde_depois_do_fim_da_letra():
    # D/E na coluna 9, além do fim de "Fim": a letra é completada com espaços e volta igual
    texto = "A        D/E\nFim"
    assert chordpro_para_texto(texto_para_chordpro(texto)) == texto


def test_linha_de_acordes_sem_letra_vira_so_acordes():
    assert texto_para_chordpro("E  A\n\nLá") == "[E]   [A]\n\nLá"


def test_espacos_no_fim_somem():
    assert chordpro_para_texto(texto_para_chordpro("E   \nLá  ")) == "E\nLá"


def test_secao_sem_acordes():
    cp = texto_para_chordpro("[Refrão]\nLá lá")
    assert cp == "{start_of_section: Refrão}\nLá lá\n{end_of_section}"
    assert chordpro_para_texto(cp) == "[Refrão]\nLá lá"


def test_tem_acordes():
    assert tem_acordes(FELICIDADE) and not tem_acordes("só letra\nsem acorde")


PARIDADE = json.loads((Path(__file__).parent / "acordes_paridade.json").read_text("utf-8"))


def test_paridade_acordes():
    assert [a for a in PARIDADE["acordes"] if not ACORDE.match(a)] == []
    assert [a for a in PARIDADE["nao_acordes"] if ACORDE.match(a)] == []


def test_paridade_linhas_de_acordes():
    assert [x for x in PARIDADE["linhas_de_acordes"] if not eh_linha_de_acordes(x)] == []
    assert [x for x in PARIDADE["nao_linhas"] if eh_linha_de_acordes(x)] == []


def test_regex_so_aceita_ascii_e_fim_de_verdade():
    assert not ACORDE.match("A\n")  # "$" aceitaria a quebra no fim; "\Z" não
    assert not ACORDE.match("A\u0663")  # dígito árabe: \d só em ASCII, como no TypeScript
    assert not eh_linha_de_acordes("E  \u0662x")


def test_marcas_de_repeticao():
    assert eh_linha_de_acordes("E  A  x2")
    assert eh_linha_de_acordes("(E  A )2X")
    assert not eh_linha_de_acordes("x2  (2x)")


def test_secao_com_anotacao_ida_e_volta():
    texto = "[Intro] A D A7M F#m7 Bm7 E A  2X\n[Refrão] 2x\nE\nLá"
    cp = texto_para_chordpro(texto)
    assert cp.splitlines()[:6] == [
        "{start_of_section: Intro}",
        "{x_acordes_no_titulo}",
        "        [A]  [D]  [A7M]    [F#m7]     [Bm7]    [E]  [A]   [2X]",
        "{end_of_section}",
        "{start_of_section: Refrão}",
        "{x_acordes_no_titulo}",
    ]
    assert cp.splitlines()[6] == "         [2x]"
    assert chordpro_para_texto(cp) == texto


def test_secao_com_texto_qualquer_ida_e_volta():
    texto = "[Coro] Todos  juntos\nLá"
    assert chordpro_para_texto(texto_para_chordpro(texto)) == texto


def test_linha_com_anotacoes_sobre_a_letra_ida_e_volta():
    texto = "( E  A  C#m  B )2x\nGlória a Deus\nE     E7 (E F# G E/G#)"
    assert chordpro_para_texto(texto_para_chordpro(texto)) == texto
