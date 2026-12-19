from datetime import date
from typing import Annotated
from zoneinfo import ZoneInfo

from pydantic import BaseModel, ConfigDict, EmailStr, StringConstraints, field_validator

from hallel import relogio
from hallel.ministerios.modelos import Papel, StatusMembro

FUSO = ZoneInfo("America/Sao_Paulo")


class CadastroEntrada(BaseModel):
    nome: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=120)]
    email: EmailStr
    senha: Annotated[str, StringConstraints(min_length=8, max_length=128)]
    nascimento: date

    @field_validator("nascimento")
    @classmethod
    def nascimento_plausivel(cls, valor: date) -> date:
        hoje = relogio.agora().astimezone(FUSO).date()
        if valor < date(1900, 1, 1) or valor > hoje:
            raise ValueError("Data de nascimento inválida.")
        return valor


class LoginEntrada(BaseModel):
    email: Annotated[str, StringConstraints(max_length=254)]
    senha: Annotated[str, StringConstraints(max_length=128)]


class EsqueciEntrada(BaseModel):
    email: Annotated[str, StringConstraints(max_length=254)]


class RedefinirEntrada(BaseModel):
    token: Annotated[str, StringConstraints(max_length=128)]
    senha: Annotated[str, StringConstraints(min_length=8, max_length=128)]


class PessoaSaida(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str
    email: str
    nascimento: date


class FuncaoSaida(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str


class MinisterioDoUsuario(BaseModel):
    id: int
    nome: str
    papel: Papel
    status: StatusMembro
    funcoes: list[FuncaoSaida]


class EuSaida(BaseModel):
    pessoa: PessoaSaida
    ministerios: list[MinisterioDoUsuario]
