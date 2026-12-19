import pytest
from sqlalchemy import select

from hallel.cli import main
from hallel.contas.modelos import Pessoa
from hallel.ministerios.modelos import Ministerio


def test_cli_cria_e_imprime_codigo(db, capsys):
    db.add(Pessoa(nome="Ana", email="ana@x.com", senha_hash="x", nascimento="1960-05-02"))
    db.flush()

    main(["criar-ministerio", "--nome", "Louvor", "--lider-email", "  Ana@X.com "], db=db)

    ministerio = db.scalar(select(Ministerio))
    assert capsys.readouterr().out.strip() == (
        f"Ministério criado. Código de convite: {ministerio.codigo_convite}"
    )


def test_cli_sem_pessoa_sai_com_erro(db, capsys):
    with pytest.raises(SystemExit) as erro:
        main(["criar-ministerio", "--nome", "Louvor", "--lider-email", "ninguem@x.com"], db=db)

    assert erro.value.code == 1
    assert "Crie a conta do líder no app antes." in capsys.readouterr().err
