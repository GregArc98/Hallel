"""Tons musicais: tabelas, normalização da grafia e deslocamento entre dois tons."""

import re

TONS_MAIORES = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]
TONS_MENORES = ["Cm", "C#m", "Dm", "Ebm", "Em", "Fm", "F#m", "Gm", "G#m", "Am", "Bbm", "Bm"]

_NOTAS = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
_TOM = re.compile(r"^([A-G])([#b]?)(m?)$")


def normalizar_tom(texto: str) -> str | None:
    """Devolve o tom na grafia oficial (maior ou menor), ou None se não for um tom."""
    limpo = texto.strip().replace("♯", "#").replace("♭", "b")
    if not limpo:
        return None
    # só a primeira letra pode ser minúscula ("f#", "ebm"); o "b" de bemol fica como está
    achado = _TOM.match(limpo[0].upper() + limpo[1:])
    if achado is None:
        return None
    nota, alteracao, menor = achado.groups()
    classe = _NOTAS[nota] + {"#": 1, "b": -1, "": 0}[alteracao]
    tabela = TONS_MENORES if menor else TONS_MAIORES
    return tabela[classe % 12]


def _classe(tom: str) -> int:
    normalizado = normalizar_tom(tom)
    if normalizado is None:
        raise ValueError(f"Tom inválido: {tom!r}")
    tabela = TONS_MENORES if normalizado.endswith("m") else TONS_MAIORES
    return tabela.index(normalizado)


def deslocamento(de: str, para: str) -> int:
    """Menor caminho em semitons de um tom para outro, de -5 a +6."""
    passos = (_classe(para) - _classe(de)) % 12
    return passos - 12 if passos > 6 else passos
