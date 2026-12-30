from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from hallel.db import Base


class Musica(Base):
    __tablename__ = "musicas"
    __table_args__ = (UniqueConstraint("ministerio_id", "titulo_normalizado"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    ministerio_id: Mapped[int] = mapped_column(ForeignKey("ministerios.id"))
    titulo: Mapped[str] = mapped_column(String(200))
    titulo_normalizado: Mapped[str] = mapped_column(String(200))
    artista: Mapped[str | None] = mapped_column(String(120))
    tom_original: Mapped[str] = mapped_column(String(4))
    cifra_chordpro: Mapped[str] = mapped_column(Text)
    criado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    atualizado_em: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
