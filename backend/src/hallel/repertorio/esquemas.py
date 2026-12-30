from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

from hallel.repertorio.tons import normalizar_tom


class MusicaEntrada(BaseModel):
    titulo: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
    artista: Annotated[str, StringConstraints(strip_whitespace=True, max_length=120)] | None = None
    tom: str
    cifra: Annotated[str, StringConstraints(max_length=50_000)]

    @field_validator("artista")
    @classmethod
    def _artista_vazio(cls, valor: str | None) -> str | None:
        return valor or None

    @field_validator("tom")
    @classmethod
    def _tom_valido(cls, valor: str) -> str:
        tom = normalizar_tom(valor)
        if tom is None:
            raise ValueError("tom inválido")
        return tom

    @field_validator("cifra")
    @classmethod
    def _cifra_com_texto(cls, valor: str) -> str:
        if not valor.strip():
            raise ValueError("cifra vazia")
        return valor


class MusicaResumo(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    titulo: str
    artista: str | None
    tom_original: str


class MusicaSaida(MusicaResumo):
    cifra: str


class ArquivoEntrada(BaseModel):
    nome: str
    conteudo_base64: str


class ImportacaoEntrada(BaseModel):
    arquivos: Annotated[list[ArquivoEntrada], Field(max_length=30)]


class FalhaSaida(BaseModel):
    nome: str
    motivo: str
    titulo: str
    artista: str | None
    tom: str | None
    cifra: str | None


class ImportacaoSaida(BaseModel):
    salvas: list[MusicaResumo]
    falhas: list[FalhaSaida]
    ignoradas: list[str]
