import pytest

from hallel.repertorio.tons import (
    TONS_MAIORES,
    TONS_MENORES,
    deslocamento,
    normalizar_tom,
)


def test_tabelas_de_tons():
    assert TONS_MAIORES == ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]
    assert TONS_MENORES == [
        "Cm",
        "C#m",
        "Dm",
        "Ebm",
        "Em",
        "Fm",
        "F#m",
        "Gm",
        "G#m",
        "Am",
        "Bbm",
        "Bm",
    ]


@pytest.mark.parametrize(
    "entrada,esperado",
    [
        ("E", "E"),
        ("f#", "F#"),
        ("Gb", "F#"),
        ("A#", "Bb"),
        ("D#m", "Ebm"),
        ("ebm", "Ebm"),
        ("C♯m", "C#m"),
        ("B♭", "Bb"),
        (" Em ", "Em"),
        ("H", None),
        ("E7", None),
        ("", None),
    ],
)
def test_normalizar_tom(entrada, esperado):
    assert normalizar_tom(entrada) == esperado


@pytest.mark.parametrize(
    "de,para,esperado",
    [
        ("E", "F", 1),
        ("E", "A", 5),
        ("E", "B", -5),
        ("E", "Bb", 6),
        ("D", "E", 2),
        ("Em", "Am", 5),
    ],
)
def test_deslocamento(de, para, esperado):
    assert deslocamento(de, para) == esperado
