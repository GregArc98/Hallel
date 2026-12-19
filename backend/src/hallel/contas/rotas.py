from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session

from hallel.config import get_settings
from hallel.contas import servico
from hallel.contas.dependencias import COOKIE_SESSAO, pessoa_atual
from hallel.contas.esquemas import (
    CadastroEntrada,
    EsqueciEntrada,
    EuSaida,
    LoginEntrada,
    PessoaSaida,
    RedefinirEntrada,
)
from hallel.contas.modelos import Pessoa
from hallel.contas.servico import DURACAO_SESSAO
from hallel.db import get_db
from hallel.email.mailer import Mailer, get_mailer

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


class _EnvioEmSegundoPlano:
    """Adia o envio para depois da resposta, quando o token já foi gravado."""

    def __init__(self, tarefas: BackgroundTasks, mailer: Mailer) -> None:
        self._tarefas = tarefas
        self._mailer = mailer

    def enviar(self, para: str, assunto: str, texto: str) -> None:
        self._tarefas.add_task(self._mailer.enviar, para, assunto, texto)


@router.post("/auth/esqueci-senha", status_code=202)
def esqueci_senha(
    dados: EsqueciEntrada,
    tarefas: BackgroundTasks,
    db: Annotated[Session, Depends(get_db)],
    mailer: Annotated[Mailer, Depends(get_mailer)],
) -> dict[str, bool]:
    servico.solicitar_redefinicao(db, _EnvioEmSegundoPlano(tarefas, mailer), dados.email)
    return {"ok": True}


@router.post("/auth/redefinir-senha", status_code=204)
def redefinir_senha(dados: RedefinirEntrada, db: Annotated[Session, Depends(get_db)]) -> Response:
    try:
        servico.redefinir_senha(db, dados.token, dados.senha)
    except servico.TokenInvalido:
        raise HTTPException(400, "Este link já foi usado ou expirou. Peça um novo.") from None
    return Response(status_code=204)


@router.get("/eu")
def eu(
    pessoa: Annotated[Pessoa, Depends(pessoa_atual)], db: Annotated[Session, Depends(get_db)]
) -> EuSaida:
    return EuSaida(
        pessoa=PessoaSaida.model_validate(pessoa),
        ministerios=servico.ministerios_da_pessoa(db, pessoa),
    )
