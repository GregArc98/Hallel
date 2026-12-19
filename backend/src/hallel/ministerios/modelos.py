from datetime import datetime
from enum import StrEnum

from sqlalchemy import DateTime, Enum, ForeignKey, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from hallel.contas.modelos import Pessoa
from hallel.db import Base


class Papel(StrEnum):
    LIDER = "lider"
    MEMBRO = "membro"


class StatusMembro(StrEnum):
    PENDENTE = "pendente"
    ATIVO = "ativo"
    REMOVIDO = "removido"


def _enum_pg(enum_cls: type[StrEnum], nome: str) -> Enum:
    return Enum(enum_cls, name=nome, values_callable=lambda e: [m.value for m in e])


class Ministerio(Base):
    __tablename__ = "ministerios"

    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(120))
    codigo_convite: Mapped[str] = mapped_column(String(8), unique=True)

    funcoes: Mapped[list["Funcao"]] = relationship(back_populates="ministerio")


class Funcao(Base):
    __tablename__ = "funcoes"
    __table_args__ = (UniqueConstraint("ministerio_id", "nome"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    ministerio_id: Mapped[int] = mapped_column(ForeignKey("ministerios.id"))
    nome: Mapped[str] = mapped_column(String(60))

    ministerio: Mapped[Ministerio] = relationship(back_populates="funcoes")


class MembroFuncao(Base):
    __tablename__ = "membro_funcoes"

    membro_id: Mapped[int] = mapped_column(
        ForeignKey("membros.id", ondelete="CASCADE"), primary_key=True
    )
    funcao_id: Mapped[int] = mapped_column(
        ForeignKey("funcoes.id", ondelete="CASCADE"), primary_key=True
    )


class Membro(Base):
    __tablename__ = "membros"
    __table_args__ = (UniqueConstraint("pessoa_id", "ministerio_id"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    pessoa_id: Mapped[int] = mapped_column(ForeignKey("pessoas.id"))
    ministerio_id: Mapped[int] = mapped_column(ForeignKey("ministerios.id"))
    papel: Mapped[Papel] = mapped_column(_enum_pg(Papel, "papel"))
    status: Mapped[StatusMembro] = mapped_column(_enum_pg(StatusMembro, "status_membro"))
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    pessoa: Mapped[Pessoa] = relationship()
    ministerio: Mapped[Ministerio] = relationship()
    funcoes: Mapped[list[Funcao]] = relationship(secondary="membro_funcoes")
