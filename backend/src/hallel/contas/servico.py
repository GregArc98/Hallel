from datetime import datetime, timedelta
from typing import Literal

from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from hallel import relogio
from hallel.config import get_settings
from hallel.contas.esquemas import CadastroEntrada, FuncaoSaida, MinisterioDoUsuario
from hallel.contas.modelos import Pessoa, Sessao, TentativaLogin, TokenSenha
from hallel.contas.seguranca import (
    hash_senha,
    hash_token,
    novo_token,
    verificar_senha,
    verificar_senha_ficticia,
)
from hallel.email.mailer import Mailer
from hallel.ministerios.modelos import Membro, StatusMembro

DURACAO_SESSAO = timedelta(days=180)
JANELA_TENTATIVAS = timedelta(minutes=15)
MAX_FALHAS = 5
VALIDADE_TOKEN_SENHA = {"email": timedelta(minutes=60), "lider": timedelta(hours=24)}
# Limites do "Esqueci a senha": por pessoa (contra encher a caixa de alguém) e no total do dia
# (a conta do Gmail tem cota diária; esgotá-la derrubaria a recuperação de senha de todos).
MAX_EMAILS_SENHA_POR_HORA = 3
MAX_EMAILS_SENHA_POR_DIA = 200


class EmailJaCadastrado(Exception):
    pass


class CredenciaisInvalidas(Exception):
    pass


class MuitasTentativas(Exception):
    pass


class TokenInvalido(Exception):
    pass


def normalizar_email(email: str) -> str:
    return email.strip().lower()


def cadastrar(db: Session, dados: CadastroEntrada) -> Pessoa:
    email = normalizar_email(dados.email)
    if db.scalar(select(Pessoa.id).where(Pessoa.email == email)) is not None:
        raise EmailJaCadastrado
    pessoa = Pessoa(
        nome=dados.nome,
        email=email,
        senha_hash=hash_senha(dados.senha),
        nascimento=dados.nascimento,
    )
    db.add(pessoa)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise EmailJaCadastrado from None
    return pessoa


def _registrar_tentativa(db: Session, email: str, sucesso: bool) -> None:
    db.add(TentativaLogin(email=email, sucesso=sucesso, criado_em=relogio.agora()))
    db.commit()


def autenticar(db: Session, email: str, senha: str) -> Pessoa:
    email = normalizar_email(email)
    desde = relogio.agora() - JANELA_TENTATIVAS
    falhas = db.scalar(
        select(func.count())
        .select_from(TentativaLogin)
        .where(
            TentativaLogin.email == email,
            TentativaLogin.sucesso.is_(False),
            TentativaLogin.criado_em >= desde,
        )
    )
    if (falhas or 0) >= MAX_FALHAS:
        raise MuitasTentativas
    pessoa = db.scalar(select(Pessoa).where(Pessoa.email == email))
    if pessoa is None:
        verificar_senha_ficticia(senha)
        ok = False
    else:
        ok = verificar_senha(senha, pessoa.senha_hash)
    _registrar_tentativa(db, email, ok)
    if not ok or pessoa is None:
        raise CredenciaisInvalidas
    return pessoa


def criar_sessao(db: Session, pessoa: Pessoa) -> str:
    token = novo_token()
    db.add(
        Sessao(
            pessoa_id=pessoa.id,
            token_hash=hash_token(token),
            criado_em=relogio.agora(),
            expira_em=relogio.agora() + DURACAO_SESSAO,
        )
    )
    db.commit()
    return token


def encerrar_sessao(db: Session, token: str) -> None:
    sessao = db.scalar(select(Sessao).where(Sessao.token_hash == hash_token(token)))
    if sessao is not None:
        db.delete(sessao)
        db.commit()


def pessoa_da_sessao(db: Session, token: str) -> Pessoa | None:
    return db.scalar(
        select(Pessoa)
        .join(Sessao, Sessao.pessoa_id == Pessoa.id)
        .where(Sessao.token_hash == hash_token(token), Sessao.expira_em > relogio.agora())
    )


def ministerios_da_pessoa(db: Session, pessoa: Pessoa) -> list[MinisterioDoUsuario]:
    vinculos = db.scalars(
        select(Membro)
        .where(Membro.pessoa_id == pessoa.id, Membro.status != StatusMembro.REMOVIDO)
        .order_by(Membro.id)
    ).all()
    return [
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


def gerar_token_senha(
    db: Session, pessoa: Pessoa, origem: Literal["email", "lider"]
) -> tuple[str, datetime]:
    token = novo_token()
    expira_em = relogio.agora() + VALIDADE_TOKEN_SENHA[origem]
    db.add(
        TokenSenha(
            pessoa_id=pessoa.id,
            token_hash=hash_token(token),
            expira_em=expira_em,
            origem=origem,
        )
    )
    db.commit()
    return token, expira_em


def url_redefinicao(token: str) -> str:
    return f"{get_settings().app_url}/redefinir-senha?token={token}"


def montar_email_redefinicao(token: str) -> tuple[str, str]:
    texto = (
        "Olá!\n\n"
        "Recebemos um pedido para criar uma nova senha no Hallel. "
        f"Abra este link para escolher a nova senha:\n\n{url_redefinicao(token)}\n\n"
        "O link vale por 60 minutos. Se você não pediu, ignore esta mensagem.\n"
    )
    return "Hallel: redefinir sua senha", texto


def _limite_de_emails_atingido(db: Session, pessoa: Pessoa) -> bool:
    # Os links por e-mail valem 60 min, então "criado há menos de X" equivale a
    # "expira depois de agora + 60 min - X". Assim não é preciso guardar a data de criação.
    validade = VALIDADE_TOKEN_SENHA["email"]
    agora = relogio.agora()

    def emails_desde(janela: timedelta, *filtros) -> int:
        return db.scalar(
            select(func.count())
            .select_from(TokenSenha)
            .where(
                TokenSenha.origem == "email",
                TokenSenha.expira_em > agora + validade - janela,
                *filtros,
            )
        )

    return (
        emails_desde(timedelta(hours=1), TokenSenha.pessoa_id == pessoa.id)
        >= MAX_EMAILS_SENHA_POR_HORA
        or emails_desde(timedelta(days=1)) >= MAX_EMAILS_SENHA_POR_DIA
    )


def solicitar_redefinicao(db: Session, mailer: Mailer, email: str) -> None:
    pessoa = db.scalar(select(Pessoa).where(Pessoa.email == normalizar_email(email)))
    if pessoa is None or _limite_de_emails_atingido(db, pessoa):
        return
    token, _ = gerar_token_senha(db, pessoa, "email")
    assunto, texto = montar_email_redefinicao(token)
    mailer.enviar(pessoa.email, assunto, texto)


def redefinir_senha(db: Session, token: str, nova_senha: str) -> None:
    registro = db.scalar(
        select(TokenSenha).where(TokenSenha.token_hash == hash_token(token)).with_for_update()
    )
    agora = relogio.agora()
    if registro is None or registro.usado_em is not None or registro.expira_em <= agora:
        raise TokenInvalido
    registro.usado_em = agora
    pessoa = db.get(Pessoa, registro.pessoa_id)
    pessoa.senha_hash = hash_senha(nova_senha)
    db.execute(delete(Sessao).where(Sessao.pessoa_id == pessoa.id))
    # Quem trocou a senha provou ser dono da conta: as falhas antigas não podem mais bloquear.
    db.execute(
        delete(TentativaLogin).where(
            TentativaLogin.email == pessoa.email, TentativaLogin.sucesso.is_(False)
        )
    )
    db.commit()
