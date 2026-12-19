import os
from collections.abc import Callable, Iterator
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

from hallel.contas import servico
from hallel.contas.esquemas import CadastroEntrada
from hallel.contas.modelos import Pessoa
from hallel.db import engine, get_db
from hallel.email.mailer import MailerMemoria, get_mailer
from hallel.main import create_app
from hallel.ministerios.modelos import Membro, Ministerio, Papel, StatusMembro
from hallel.ministerios.servico import criar_ministerio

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


@pytest.fixture
def fabrica_client(db: Session, mailer: MailerMemoria) -> Iterator[Callable[[], TestClient]]:
    """Cria TestClients independentes (cada um com seu cookie) sobre o mesmo banco e mailer."""
    abertos: list[TestClient] = []

    def criar() -> TestClient:
        app = create_app()
        app.dependency_overrides[get_db] = lambda: db
        app.dependency_overrides[get_mailer] = lambda: mailer
        c = TestClient(app)
        c.__enter__()
        abertos.append(c)
        return c

    yield criar
    for c in abertos:
        c.__exit__(None, None, None)


def nova_pessoa(db: Session, email: str, nome: str = "Pessoa") -> Pessoa:
    return servico.cadastrar(
        db,
        CadastroEntrada(
            nome=nome,
            email=email,
            senha="louvor123",
            nascimento="1960-05-02",  # type: ignore[arg-type]
        ),
    )


def _cliente_logado(fabrica: Callable[[], TestClient], email: str) -> TestClient:
    c = fabrica()
    assert login(c, email, "louvor123").status_code == 200
    return c


@pytest.fixture
def ministerio(db: Session) -> Ministerio:
    lider = nova_pessoa(db, "lider@x.com", "Líder")
    return criar_ministerio(db, "Louvor", lider)


@pytest.fixture
def outro_ministerio(db: Session) -> Ministerio:
    lider = nova_pessoa(db, "lider2@x.com", "Outra Líder")
    return criar_ministerio(db, "Outro", lider)


@pytest.fixture
def client_lider(fabrica_client: Callable[[], TestClient], ministerio: Ministerio) -> TestClient:
    return _cliente_logado(fabrica_client, "lider@x.com")


@pytest.fixture
def client_outro_lider(
    fabrica_client: Callable[[], TestClient], outro_ministerio: Ministerio
) -> TestClient:
    return _cliente_logado(fabrica_client, "lider2@x.com")


@pytest.fixture
def client_membro(
    db: Session, fabrica_client: Callable[[], TestClient], ministerio: Ministerio
) -> TestClient:
    pessoa = nova_pessoa(db, "membro@x.com", "Membro")
    db.add(
        Membro(
            pessoa=pessoa,
            ministerio=ministerio,
            papel=Papel.MEMBRO,
            status=StatusMembro.ATIVO,
            funcoes=[f for f in ministerio.funcoes if f.nome == "Baixo"],
        )
    )
    db.flush()
    return _cliente_logado(fabrica_client, "membro@x.com")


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
