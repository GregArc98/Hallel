import re
import secrets

# Sem 0, O, 1, I e L, para não confundir quem digita.
ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
TAMANHO_CODIGO = 8


def gerar_codigo() -> str:
    return "".join(secrets.choice(ALFABETO) for _ in range(TAMANHO_CODIGO))


def normalizar_codigo(texto: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", texto.upper())
