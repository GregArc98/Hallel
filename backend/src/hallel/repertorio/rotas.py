from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from hallel.contas.dependencias import pessoa_atual
from hallel.contas.modelos import Pessoa
from hallel.db import get_db
from hallel.ministerios.permissoes import exigir_lider, exigir_membro_ativo
from hallel.repertorio import servico
from hallel.repertorio.esquemas import (
    ImportacaoEntrada,
    ImportacaoSaida,
    MusicaEntrada,
    MusicaResumo,
    MusicaSaida,
)
from hallel.repertorio.modelos import Musica

router = APIRouter(prefix="/api")

DB = Annotated[Session, Depends(get_db)]
PessoaAtual = Annotated[Pessoa, Depends(pessoa_atual)]

MSG_NAO_ENCONTRADA = "Música não encontrada."
MSG_REPETIDO = "Já existe uma música com esse título"


def _musica(db: Session, musica_id: int) -> Musica:
    try:
        return servico.obter(db, musica_id)
    except servico.MusicaNaoEncontrada:
        raise HTTPException(404, MSG_NAO_ENCONTRADA) from None


@router.get("/ministerios/{ministerio_id}/musicas")
def listar(ministerio_id: int, db: DB, pessoa: PessoaAtual) -> list[MusicaResumo]:
    exigir_membro_ativo(db, pessoa, ministerio_id)
    return [MusicaResumo.model_validate(m) for m in servico.listar(db, ministerio_id)]


@router.post("/ministerios/{ministerio_id}/musicas", status_code=201)
def criar(ministerio_id: int, dados: MusicaEntrada, db: DB, pessoa: PessoaAtual) -> MusicaSaida:
    exigir_lider(db, pessoa, ministerio_id)
    try:
        return servico.saida(servico.criar(db, ministerio_id, dados))
    except servico.TituloRepetido:
        raise HTTPException(409, MSG_REPETIDO) from None


@router.post("/ministerios/{ministerio_id}/musicas/importar")
def importar(
    ministerio_id: int, dados: ImportacaoEntrada, db: DB, pessoa: PessoaAtual
) -> ImportacaoSaida:
    exigir_lider(db, pessoa, ministerio_id)
    return servico.importar(db, ministerio_id, dados.arquivos)


@router.get("/musicas/{musica_id}")
def detalhe(musica_id: int, db: DB, pessoa: PessoaAtual) -> MusicaSaida:
    musica = _musica(db, musica_id)
    exigir_membro_ativo(db, pessoa, musica.ministerio_id)
    return servico.saida(musica)


@router.put("/musicas/{musica_id}")
def editar(musica_id: int, dados: MusicaEntrada, db: DB, pessoa: PessoaAtual) -> MusicaSaida:
    musica = _musica(db, musica_id)
    exigir_lider(db, pessoa, musica.ministerio_id)
    try:
        return servico.saida(servico.atualizar(db, musica, dados))
    except servico.TituloRepetido:
        raise HTTPException(409, MSG_REPETIDO) from None


@router.delete("/musicas/{musica_id}", status_code=204)
def excluir(musica_id: int, db: DB, pessoa: PessoaAtual) -> Response:
    musica = _musica(db, musica_id)
    exigir_lider(db, pessoa, musica.ministerio_id)
    servico.excluir(db, musica)
    return Response(status_code=204)
