from datetime import UTC, datetime


def agora() -> datetime:
    """Único ponto de leitura do relógio; os testes fazem monkeypatch aqui."""
    return datetime.now(UTC)
