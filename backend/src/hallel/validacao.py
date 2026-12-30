"""Erros de validação (422) com uma frase em português que diga o que corrigir.

O contrato da API é sempre {"detail": texto}; sem isto, o FastAPI devolve a lista do Pydantic
e o app só consegue mostrar "Algo deu errado".
"""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

GENERICA = "Confira os dados e tente de novo."

MENSAGENS = {
    "nome": "Escreva o seu nome (pelo menos 2 letras).",
    "email": "Confira o e-mail digitado.",
    "senha": "A senha precisa ter pelo menos 8 caracteres.",
    "nascimento": "Confira a data de nascimento.",
    "token": "Este link já foi usado ou expirou. Peça um novo.",
    "codigo": "Confira o código do convite.",
    "funcao_ids": "Escolha pelo menos uma função.",
    "titulo": "Escreva o título (até 200 letras).",
    "tom": "Confira o tom (ex.: E, F#m, Bb).",
    "cifra": "Escreva a cifra.",
    "arquivos": "Envie no máximo 60 arquivos por vez.",
    "artista": "O artista pode ter até 120 letras.",
}
NOME_DA_FUNCAO = "Escreva o nome da função (até 60 letras)."


def mensagem_para(request: Request, erro: RequestValidationError) -> str:
    erros = erro.errors()
    if not erros:
        return GENERICA
    local = erros[0].get("loc", ())
    if len(local) < 2 or local[0] != "body":
        return GENERICA
    campo = local[1]
    if campo == "nome" and request.url.path.endswith("/funcoes"):
        return NOME_DA_FUNCAO
    return MENSAGENS.get(campo, GENERICA)


def registrar(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    async def _validacao(request: Request, erro: RequestValidationError) -> JSONResponse:
        return JSONResponse(status_code=422, content={"detail": mensagem_para(request, erro)})
