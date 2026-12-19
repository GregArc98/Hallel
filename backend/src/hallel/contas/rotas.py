from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from hallel.config import get_settings
from hallel.contas import servico
from hallel.contas.dependencias import COOKIE_SESSAO, pessoa_atual
from hallel.contas.esquemas import (
    CadastroEntrada,
    EuSaida,
    FuncaoSaida,
    LoginEntrada,
    MinisterioDoUsuario,
    PessoaSaida,
)
from hallel.contas.modelos import Pessoa
from hallel.contas.servico import DURACAO_SESSAO
from hallel.db import get_db
from hallel.ministerios.modelos import Membro, StatusMembro

router = APIRouter(prefix="/api")


def _definir_cookie(resposta: Response, token: str) -> None:
    resposta.set_cookie(
        COOKIE_SESSAO,
        token,
        max_age=int(DURACAO_SESSAO.total_seconds()),
        secure=get_settings().cookie_seguro,
        httponly=True,
        samesite="lax",
        path="/",
    )


@router.post("/auth/cadastro", status_code=201)
def cadastro(
    dados: CadastroEntrada, resposta: Response, db: Annotated[Session, Depends(get_db)]
) -> PessoaSaida:
    try:
        pessoa = servico.cadastrar(db, dados)
    except servico.EmailJaCadastrado:
        raise HTTPException(409, "Já existe uma conta com este e-mail.") from None
    _definir_cookie(resposta, servico.criar_sessao(db, pessoa))
    return PessoaSaida.model_validate(pessoa)


@router.post("/auth/login")
def login(
    dados: LoginEntrada, resposta: Response, db: Annotated[Session, Depends(get_db)]
) -> PessoaSaida:
    try:
        pessoa = servico.autenticar(db, dados.email, dados.senha)
    except servico.MuitasTentativas:
        raise HTTPException(429, "Muitas tentativas. Tente de novo em 15 minutos.") from None
    except servico.CredenciaisInvalidas:
        raise HTTPException(401, "E-mail ou senha incorretos.") from None
    _definir_cookie(resposta, servico.criar_sessao(db, pessoa))
    return PessoaSaida.model_validate(pessoa)


@router.post("/auth/sair", status_code=204)
def sair(request: Request, db: Annotated[Session, Depends(get_db)]) -> Response:
    token = request.cookies.get(COOKIE_SESSAO)
    if token:
        servico.encerrar_sessao(db, token)
    resposta = Response(status_code=204)
    resposta.delete_cookie(COOKIE_SESSAO, path="/")
    return resposta


@router.get("/eu")
def eu(
    pessoa: Annotated[Pessoa, Depends(pessoa_atual)], db: Annotated[Session, Depends(get_db)]
) -> EuSaida:
    vinculos = db.scalars(
        select(Membro)
        .where(Membro.pessoa_id == pessoa.id, Membro.status != StatusMembro.REMOVIDO)
        .order_by(Membro.id)
    ).all()
    ministerios = [
        MinisterioDoUsuario(
            id=m.ministerio_id,
            nome=m.ministerio.nome,
            papel=m.papel,
            status=m.status,
            funcoes=[
                FuncaoSaida.model_validate(f) for f in sorted(m.funcoes, key=lambda f: f.nome)
            ],
        )
        for m in vinculos
    ]
    return EuSaida(pessoa=PessoaSaida.model_validate(pessoa), ministerios=ministerios)
