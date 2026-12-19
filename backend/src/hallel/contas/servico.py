from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from hallel import relogio
from hallel.contas.esquemas import CadastroEntrada, FuncaoSaida, MinisterioDoUsuario
from hallel.contas.modelos import Pessoa, Sessao, TentativaLogin
from hallel.contas.seguranca import (
    hash_senha,
    hash_token,
    novo_token,
    verificar_senha,
    verificar_senha_ficticia,
)
from hallel.ministerios.modelos import Membro, StatusMembro

DURACAO_SESSAO = timedelta(days=180)
JANELA_TENTATIVAS = timedelta(minutes=15)
MAX_FALHAS = 5


class EmailJaCadastrado(Exception):
    pass


class CredenciaisInvalidas(Exception):
    pass


class MuitasTentativas(Exception):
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
        _registrar_tentativa(db, email, False)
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
