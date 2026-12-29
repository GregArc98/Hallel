from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from hallel.contas.modelos import Pessoa
from hallel.ministerios.modelos import Membro, Papel, StatusMembro

MSG_NAO_LIDER = "Só o líder do ministério pode fazer isso."
MSG_NAO_MEMBRO = "Você não faz parte deste ministério."


def _vinculo(db: Session, pessoa: Pessoa, ministerio_id: int) -> Membro | None:
    return db.scalar(
        select(Membro).where(Membro.pessoa_id == pessoa.id, Membro.ministerio_id == ministerio_id)
    )


def exigir_lider(db: Session, pessoa: Pessoa, ministerio_id: int) -> Membro:
    vinculo = _vinculo(db, pessoa, ministerio_id)
    if vinculo is None or vinculo.papel != Papel.LIDER or vinculo.status != StatusMembro.ATIVO:
        raise HTTPException(403, MSG_NAO_LIDER)
    return vinculo


def exigir_membro_ativo(db: Session, pessoa: Pessoa, ministerio_id: int) -> Membro:
    vinculo = _vinculo(db, pessoa, ministerio_id)
    if vinculo is None or vinculo.status != StatusMembro.ATIVO:
        raise HTTPException(403, MSG_NAO_MEMBRO)
    return vinculo
