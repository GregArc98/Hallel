import os
from collections.abc import Iterator
from pathlib import Path
from typing import Any

os.environ["DATABASE_URL"] = os.environ.get(
    "DATABASE_URL_TESTE", "postgresql+psycopg://hallel:hallel@localhost:5433/hallel_test"
)

os.environ.setdefault("COOKIE_SEGURO", "false")

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from hallel.db import engine, get_db
from hallel.email.mailer import MailerMemoria, get_mailer
from hallel.main import create_app

RAIZ_BACKEND = Path(__file__).resolve().parent.parent


@pytest.fixture(scope="session", autouse=True)
def migrar_banco() -> None:
    config = Config(str(RAIZ_BACKEND / "alembic.ini"))
    config.set_main_option("script_location", str(RAIZ_BACKEND / "migrations"))
    command.upgrade(config, "head")


@pytest.fixture
def db() -> Iterator[Session]:
    conexao = engine.connect()
    transacao = conexao.begin()
    sessao = Session(bind=conexao, join_transaction_mode="create_savepoint")
    try:
        yield sessao
    finally:
        sessao.close()
        transacao.rollback()
        conexao.close()


@pytest.fixture
def mailer() -> MailerMemoria:
    return MailerMemoria()


@pytest.fixture
def client(db: Session, mailer: MailerMemoria) -> Iterator[TestClient]:
    app = create_app()
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_mailer] = lambda: mailer
    with TestClient(app) as c:
        yield c


def cadastro(client: TestClient, **campos: str) -> Any:
    dados = {
        "nome": "Ana",
        "email": "ana@x.com",
        "senha": "louvor123",
        "nascimento": "1960-05-02",
    }
    dados.update(campos)
    return client.post("/api/auth/cadastro", json=dados)


def login(client: TestClient, email: str, senha: str) -> Any:
    return client.post("/api/auth/login", json={"email": email, "senha": senha})
