from sqlalchemy import select
from sqlalchemy.orm import Session

from hallel.contas.modelos import Pessoa
from hallel.ministerios.codigo import gerar_codigo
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
