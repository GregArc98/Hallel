from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from hallel.config import get_settings


class Base(DeclarativeBase):
    pass


# connect_timeout: se o banco não responder (o Neon dorme e acorda), a conexão desiste
# em vez de prender a requisição sem limite.
engine = create_engine(
    get_settings().database_url, pool_pre_ping=True, connect_args={"connect_timeout": 10}
)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    with SessionLocal() as sessao:
        yield sessao
