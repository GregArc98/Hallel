from sqlalchemy import select

from hallel.contas.modelos import Pessoa
from hallel.ministerios.codigo import ALFABETO, gerar_codigo, normalizar_codigo
from hallel.ministerios.modelos import Membro, Papel, StatusMembro
from hallel.ministerios.servico import FUNCOES_PADRAO, criar_ministerio


def test_codigo_tem_8_do_alfabeto():
    c = gerar_codigo()
    assert len(c) == 8 and set(c) <= set(ALFABETO)


def test_normalizar_codigo_aceita_jeito_do_celular():
    assert normalizar_codigo(" ab3k-9xq2 ") == "AB3K9XQ2"


def test_criar_ministerio_com_lider_e_funcoes(db):
    lider = Pessoa(nome="Ana", email="ana@x.com", senha_hash="x", nascimento="1960-05-02")
    db.add(lider)
    db.flush()

    ministerio = criar_ministerio(db, "Louvor", lider)

    assert len(ministerio.codigo_convite) == 8
    assert [f.nome for f in ministerio.funcoes] == FUNCOES_PADRAO
    assert FUNCOES_PADRAO == ["Baixo", "Violão", "Teclado", "Bateria", "Vocal", "Ministração"]
    membro = db.scalar(select(Membro).where(Membro.ministerio_id == ministerio.id))
    assert membro.pessoa_id == lider.id
    assert membro.papel == Papel.LIDER
    assert membro.status == StatusMembro.ATIVO
