from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from hallel.contas.modelos import Pessoa
from hallel.ministerios.codigo import gerar_codigo, normalizar_codigo
from hallel.ministerios.modelos import Funcao, Membro, Ministerio, Papel, StatusMembro

FUNCOES_PADRAO = ["Baixo", "Violão", "Teclado", "Bateria", "Vocal", "Ministração"]
TENTATIVAS_CODIGO = 10


def _codigo_unico(db: Session) -> str:
    for _ in range(TENTATIVAS_CODIGO):
        codigo = gerar_codigo()
        if db.scalar(select(Ministerio.id).where(Ministerio.codigo_convite == codigo)) is None:
            return codigo
    raise RuntimeError("Não foi possível gerar um código de convite único.")


def criar_ministerio(db: Session, nome: str, lider: Pessoa) -> Ministerio:
    ministerio = Ministerio(nome=nome, codigo_convite=_codigo_unico(db))
    ministerio.funcoes = [Funcao(nome=n) for n in FUNCOES_PADRAO]
    db.add(ministerio)
    db.add(
        Membro(
            pessoa=lider,
            ministerio=ministerio,
            papel=Papel.LIDER,
            status=StatusMembro.ATIVO,
        )
    )
    db.flush()
    return ministerio


class CodigoNaoEncontrado(Exception):
    pass


class MembroNaoEncontrado(Exception):
    pass


class EstadoInvalido(Exception):
    """O membro não está num estado que permita a operação (vira 409)."""

    def __init__(self, mensagem: str) -> None:
        super().__init__(mensagem)
        self.mensagem = mensagem


class FuncoesInvalidas(Exception):
    pass


class FuncaoRepetida(Exception):
    pass


def _por_codigo(db: Session, codigo: str) -> Ministerio | None:
    normalizado = normalizar_codigo(codigo)
    if not normalizado:
        return None
    return db.scalar(select(Ministerio).where(Ministerio.codigo_convite == normalizado))


def _vinculo(db: Session, pessoa_id: int, ministerio_id: int) -> Membro | None:
    return db.scalar(
        select(Membro).where(Membro.pessoa_id == pessoa_id, Membro.ministerio_id == ministerio_id)
    )


def entrar_por_codigo(db: Session, pessoa: Pessoa, codigo: str) -> Membro:
    """Pendente fica pendente, ativo fica ativo, removido volta a pendente."""
    ministerio = _por_codigo(db, codigo)
    if ministerio is None:
        raise CodigoNaoEncontrado
    vinculo = _vinculo(db, pessoa.id, ministerio.id)
    if vinculo is None:
        vinculo = Membro(
            pessoa=pessoa,
            ministerio=ministerio,
            papel=Papel.MEMBRO,
            status=StatusMembro.PENDENTE,
        )
        db.add(vinculo)
        try:
            db.commit()
        except IntegrityError:  # duas entradas ao mesmo tempo
            db.rollback()
            vinculo = _vinculo(db, pessoa.id, ministerio.id)
            if vinculo is None:
                raise
    elif vinculo.status == StatusMembro.REMOVIDO:
        vinculo.status = StatusMembro.PENDENTE
        vinculo.funcoes = []
        db.commit()
    return vinculo


def obter_ministerio(db: Session, ministerio_id: int) -> Ministerio:
    ministerio = db.get(Ministerio, ministerio_id)
    if ministerio is None:  # não acontece: o líder já foi verificado
        raise MembroNaoEncontrado
    return ministerio


def listar_membros(db: Session, ministerio_id: int, status: list[StatusMembro]) -> list[Membro]:
    return list(
        db.scalars(
            select(Membro)
            .join(Pessoa)
            .where(Membro.ministerio_id == ministerio_id, Membro.status.in_(status))
            .order_by(Pessoa.nome, Membro.id)
        )
    )


def listar_funcoes(db: Session, ministerio_id: int) -> list[Funcao]:
    return list(
        db.scalars(
            select(Funcao).where(Funcao.ministerio_id == ministerio_id).order_by(Funcao.nome)
        )
    )


def criar_funcao(db: Session, ministerio_id: int, nome: str) -> Funcao:
    existe = db.scalar(
        select(Funcao.id).where(Funcao.ministerio_id == ministerio_id, Funcao.nome == nome)
    )
    if existe is not None:
        raise FuncaoRepetida
    funcao = Funcao(ministerio_id=ministerio_id, nome=nome)
    db.add(funcao)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise FuncaoRepetida from None
    return funcao


def membro_do_ministerio(db: Session, ministerio_id: int, membro_id: int) -> Membro:
    membro = db.get(Membro, membro_id)
    if membro is None or membro.ministerio_id != ministerio_id:
        raise MembroNaoEncontrado
    return membro


def _funcoes_do_ministerio(db: Session, ministerio_id: int, ids: list[int]) -> list[Funcao]:
    unicos = set(ids)
    funcoes = list(
        db.scalars(
            select(Funcao).where(Funcao.ministerio_id == ministerio_id, Funcao.id.in_(unicos))
        )
    )
    if not unicos or len(funcoes) != len(unicos):
        raise FuncoesInvalidas
    return funcoes


def aprovar_membro(db: Session, membro: Membro, funcao_ids: list[int]) -> Membro:
    funcoes = _funcoes_do_ministerio(db, membro.ministerio_id, funcao_ids)
    if membro.status != StatusMembro.PENDENTE:
        raise EstadoInvalido("Este membro não está aguardando aprovação.")
    membro.status = StatusMembro.ATIVO
    membro.funcoes = funcoes
    db.commit()
    return membro


def trocar_funcoes(db: Session, membro: Membro, funcao_ids: list[int]) -> Membro:
    funcoes = _funcoes_do_ministerio(db, membro.ministerio_id, funcao_ids)
    if membro.status != StatusMembro.ATIVO:
        raise EstadoInvalido("Só é possível trocar as funções de um membro ativo.")
    membro.funcoes = funcoes
    db.commit()
    return membro


def remover_membro(db: Session, membro: Membro, lider: Membro) -> None:
    if membro.id == lider.id:
        raise EstadoInvalido("O líder não pode remover a si mesmo.")
    if membro.status == StatusMembro.REMOVIDO:
        raise EstadoInvalido("Este membro já foi removido.")
    membro.status = StatusMembro.REMOVIDO
    membro.funcoes = []
    db.commit()


def regenerar_codigo(db: Session, ministerio: Ministerio) -> str:
    ministerio.codigo_convite = _codigo_unico(db)
    db.commit()
    return ministerio.codigo_convite
