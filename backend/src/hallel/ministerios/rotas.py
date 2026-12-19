from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from hallel.contas import servico as contas
from hallel.contas.dependencias import pessoa_atual
from hallel.contas.esquemas import FuncaoSaida, MinisterioDoUsuario
from hallel.contas.modelos import Pessoa
from hallel.db import get_db
from hallel.ministerios import servico
from hallel.ministerios.esquemas import (
    CodigoSaida,
    EntrarEntrada,
    FuncaoEntrada,
    FuncoesEntrada,
    LinkSenhaSaida,
    MembroSaida,
    MinisterioLiderSaida,
)
from hallel.ministerios.modelos import Membro, StatusMembro
from hallel.ministerios.permissoes import exigir_lider, exigir_membro_ativo

router = APIRouter(prefix="/api/ministerios")

DB = Annotated[Session, Depends(get_db)]
PessoaAtual = Annotated[Pessoa, Depends(pessoa_atual)]


def _membro_saida(membro: Membro) -> MembroSaida:
    return MembroSaida(
        id=membro.id,
        pessoa=membro.pessoa,  # type: ignore[arg-type]
        papel=membro.papel,
        status=membro.status,
        funcoes=[
            FuncaoSaida.model_validate(f) for f in sorted(membro.funcoes, key=lambda f: f.nome)
        ],
    )


def _membro_da_url(db: Session, ministerio_id: int, membro_id: int) -> Membro:
    try:
        return servico.membro_do_ministerio(db, ministerio_id, membro_id)
    except servico.MembroNaoEncontrado:
        raise HTTPException(404, "Membro não encontrado.") from None


@router.post("/entrar", status_code=201)
def entrar(dados: EntrarEntrada, db: DB, pessoa: PessoaAtual) -> MinisterioDoUsuario:
    try:
        vinculo = servico.entrar_por_codigo(db, pessoa, dados.codigo)
    except servico.CodigoNaoEncontrado:
        raise HTTPException(404, "Código de convite não encontrado.") from None
    return next(
        m for m in contas.ministerios_da_pessoa(db, pessoa) if m.id == vinculo.ministerio_id
    )


@router.get("/{ministerio_id}")
def detalhe(ministerio_id: int, db: DB, pessoa: PessoaAtual) -> MinisterioLiderSaida:
    exigir_lider(db, pessoa, ministerio_id)
    return MinisterioLiderSaida.model_validate(servico.obter_ministerio(db, ministerio_id))


@router.get("/{ministerio_id}/membros")
def membros(
    ministerio_id: int,
    db: DB,
    pessoa: PessoaAtual,
    status: Literal["pendente", "ativo"] | None = None,
) -> list[MembroSaida]:
    exigir_lider(db, pessoa, ministerio_id)
    filtro = [StatusMembro(status)] if status else [StatusMembro.PENDENTE, StatusMembro.ATIVO]
    return [_membro_saida(m) for m in servico.listar_membros(db, ministerio_id, filtro)]


@router.get("/{ministerio_id}/funcoes")
def funcoes(ministerio_id: int, db: DB, pessoa: PessoaAtual) -> list[FuncaoSaida]:
    exigir_membro_ativo(db, pessoa, ministerio_id)
    return [FuncaoSaida.model_validate(f) for f in servico.listar_funcoes(db, ministerio_id)]


@router.post("/{ministerio_id}/funcoes", status_code=201)
def criar_funcao(
    ministerio_id: int, dados: FuncaoEntrada, db: DB, pessoa: PessoaAtual
) -> FuncaoSaida:
    exigir_lider(db, pessoa, ministerio_id)
    try:
        funcao = servico.criar_funcao(db, ministerio_id, dados.nome)
    except servico.FuncaoRepetida:
        raise HTTPException(409, "Já existe uma função com este nome.") from None
    return FuncaoSaida.model_validate(funcao)


def _erro_servico(exc: Exception) -> HTTPException:
    if isinstance(exc, servico.EstadoInvalido):
        return HTTPException(409, exc.mensagem)
    return HTTPException(422, "Escolha ao menos uma função deste ministério.")


@router.post("/{ministerio_id}/membros/{membro_id}/aprovar")
def aprovar(
    ministerio_id: int, membro_id: int, dados: FuncoesEntrada, db: DB, pessoa: PessoaAtual
) -> MembroSaida:
    exigir_lider(db, pessoa, ministerio_id)
    membro = _membro_da_url(db, ministerio_id, membro_id)
    try:
        return _membro_saida(servico.aprovar_membro(db, membro, dados.funcao_ids))
    except (servico.EstadoInvalido, servico.FuncoesInvalidas) as exc:
        raise _erro_servico(exc) from None


@router.put("/{ministerio_id}/membros/{membro_id}/funcoes")
def trocar_funcoes(
    ministerio_id: int, membro_id: int, dados: FuncoesEntrada, db: DB, pessoa: PessoaAtual
) -> MembroSaida:
    exigir_lider(db, pessoa, ministerio_id)
    membro = _membro_da_url(db, ministerio_id, membro_id)
    try:
        return _membro_saida(servico.trocar_funcoes(db, membro, dados.funcao_ids))
    except (servico.EstadoInvalido, servico.FuncoesInvalidas) as exc:
        raise _erro_servico(exc) from None


@router.delete("/{ministerio_id}/membros/{membro_id}", status_code=204)
def remover(ministerio_id: int, membro_id: int, db: DB, pessoa: PessoaAtual) -> Response:
    lider = exigir_lider(db, pessoa, ministerio_id)
    membro = _membro_da_url(db, ministerio_id, membro_id)
    try:
        servico.remover_membro(db, membro, lider)
    except servico.EstadoInvalido as exc:
        raise _erro_servico(exc) from None
    return Response(status_code=204)


@router.post("/{ministerio_id}/membros/{membro_id}/link-senha", status_code=201)
def link_senha(ministerio_id: int, membro_id: int, db: DB, pessoa: PessoaAtual) -> LinkSenhaSaida:
    exigir_lider(db, pessoa, ministerio_id)
    membro = _membro_da_url(db, ministerio_id, membro_id)
    if membro.status == StatusMembro.REMOVIDO:
        raise HTTPException(404, "Membro não encontrado.")
    token, expira_em = contas.gerar_token_senha(db, membro.pessoa, "lider")
    return LinkSenhaSaida(url=contas.url_redefinicao(token), expira_em=expira_em)


@router.post("/{ministerio_id}/codigo-convite", status_code=201)
def novo_codigo(ministerio_id: int, db: DB, pessoa: PessoaAtual) -> CodigoSaida:
    exigir_lider(db, pessoa, ministerio_id)
    ministerio = servico.obter_ministerio(db, ministerio_id)
    return CodigoSaida(codigo=servico.regenerar_codigo(db, ministerio))
