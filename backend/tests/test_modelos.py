from datetime import date

import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from hallel.contas.modelos import Pessoa
from hallel.ministerios.modelos import Funcao, Membro, Ministerio, Papel, StatusMembro


def _pessoa(email: str = "a@x.com") -> Pessoa:
    return Pessoa(nome="Ana", email=email, senha_hash="h", nascimento=date(1990, 1, 1))


def _ministerio(codigo: str = "ABCD2345") -> Ministerio:
    return Ministerio(nome="Louvor", codigo_convite=codigo)


def test_email_unico(db: Session) -> None:
    db.add(_pessoa())
    db.flush()
    db.add(_pessoa())
    with pytest.raises(IntegrityError):
        db.flush()


def test_membro_unico_por_ministerio(db: Session) -> None:
    pessoa, ministerio = _pessoa(), _ministerio()
    db.add_all([pessoa, ministerio])
    db.flush()
    for _ in range(2):
        db.add(
            Membro(
                pessoa_id=pessoa.id,
                ministerio_id=ministerio.id,
                papel=Papel.MEMBRO,
                status=StatusMembro.PENDENTE,
            )
        )
    with pytest.raises(IntegrityError):
        db.flush()


def test_funcao_unica_por_ministerio(db: Session) -> None:
    m1, m2 = _ministerio("AAAA2222"), _ministerio("BBBB3333")
    db.add_all([m1, m2])
    db.flush()
    db.add(Funcao(ministerio_id=m1.id, nome="Baixo"))
    db.add(Funcao(ministerio_id=m2.id, nome="Baixo"))
    db.flush()
    db.add(Funcao(ministerio_id=m1.id, nome="Baixo"))
    with pytest.raises(IntegrityError):
        db.flush()


def test_membro_com_varias_funcoes(db: Session) -> None:
    pessoa, ministerio = _pessoa(), _ministerio()
    db.add_all([pessoa, ministerio])
    db.flush()
    baixo = Funcao(ministerio_id=ministerio.id, nome="Baixo")
    vocal = Funcao(ministerio_id=ministerio.id, nome="Vocal")
    membro = Membro(
        pessoa_id=pessoa.id,
        ministerio_id=ministerio.id,
        papel=Papel.MEMBRO,
        status=StatusMembro.ATIVO,
        funcoes=[baixo, vocal],
    )
    db.add(membro)
    db.flush()
    db.expire_all()
    recarregado = db.get(Membro, membro.id)
    assert recarregado is not None
    assert {f.nome for f in recarregado.funcoes} == {"Baixo", "Vocal"}
    assert recarregado.pessoa.email == "a@x.com"
    assert recarregado.status == StatusMembro.ATIVO
