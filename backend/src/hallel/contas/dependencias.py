from typing import Annotated

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from hallel.contas import servico
from hallel.contas.modelos import Pessoa
from hallel.db import get_db

COOKIE_SESSAO = "hallel_sessao"
MSG_NAO_AUTENTICADO = "Entre na sua conta para continuar."


def pessoa_atual(request: Request, db: Annotated[Session, Depends(get_db)]) -> Pessoa:
    token = request.cookies.get(COOKIE_SESSAO)
    pessoa = servico.pessoa_da_sessao(db, token) if token else None
    if pessoa is None:
        raise HTTPException(status_code=401, detail=MSG_NAO_AUTENTICADO)
    return pessoa
