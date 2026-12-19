from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from hallel.contas.esquemas import FuncaoSaida, PessoaSaida
from hallel.ministerios.modelos import Papel, StatusMembro


class EntrarEntrada(BaseModel):
    codigo: Annotated[str, StringConstraints(max_length=32)]


class FuncaoEntrada(BaseModel):
    nome: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]


class FuncoesEntrada(BaseModel):
    funcao_ids: Annotated[list[int], Field(min_length=1)]


class MembroSaida(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    pessoa: PessoaSaida
    papel: Papel
    status: StatusMembro
    funcoes: list[FuncaoSaida]


class MinisterioLiderSaida(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str
    codigo_convite: str


class CodigoSaida(BaseModel):
    codigo: str


class LinkSenhaSaida(BaseModel):
    url: str
    expira_em: datetime
