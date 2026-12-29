from sqlalchemy import func, select

from hallel.ministerios.modelos import Membro, StatusMembro
from tests.conftest import cadastro


def _entrar(client, codigo):
    return client.post("/api/ministerios/entrar", json={"codigo": codigo})


def _meus(client):
    return client.get("/api/eu").json()["ministerios"]


def test_entrar_com_codigo_fica_pendente(client, ministerio):
    cadastro(client, email="novo@x.com")
    resposta = _entrar(client, ministerio.codigo_convite)
    assert resposta.status_code == 201
    corpo = resposta.json()
    assert corpo["id"] == ministerio.id
    assert corpo["status"] == "pendente"
    assert corpo["papel"] == "membro"
    assert [m["status"] for m in _meus(client)] == ["pendente"]


def test_codigo_digitado_do_jeito_do_celular(client, ministerio):
    cadastro(client, email="novo@x.com")
    c = ministerio.codigo_convite
    digitado = f" {c[:4].lower()}-{c[4:].lower()} "
    assert _entrar(client, digitado).status_code == 201


def test_codigo_inexistente_404(client, ministerio):
    cadastro(client, email="novo@x.com")
    resposta = _entrar(client, "ZZZZZZZZ")
    assert resposta.status_code == 404
    assert resposta.json()["detail"] == "Código de convite não encontrado."


def test_codigo_longo_demais_422(client, ministerio):
    cadastro(client, email="novo@x.com")
    assert _entrar(client, "A" * 33).status_code == 422


def test_entrar_exige_login(client, ministerio):
    assert _entrar(client, ministerio.codigo_convite).status_code == 401


def _linhas(db, ministerio):
    return db.scalar(
        select(func.count()).select_from(Membro).where(Membro.ministerio_id == ministerio.id)
    )


def test_reentrada_nao_duplica(client, ministerio, db):
    cadastro(client, email="novo@x.com")
    codigo = ministerio.codigo_convite
    base = _linhas(db, ministerio)

    # pendente entra de novo: continua pendente
    assert _entrar(client, codigo).status_code == 201
    resposta = _entrar(client, codigo)
    assert resposta.status_code == 201
    assert resposta.json()["status"] == "pendente"
    assert _linhas(db, ministerio) == base + 1

    # ativo entra de novo: continua ativo, com as funções
    membro = db.scalar(select(Membro).where(Membro.papel == "membro", Membro.status == "pendente"))
    membro.status = StatusMembro.ATIVO
    membro.funcoes = [f for f in ministerio.funcoes if f.nome == "Vocal"]
    db.flush()
    resposta = _entrar(client, codigo)
    assert resposta.status_code == 201
    assert resposta.json()["status"] == "ativo"
    assert [f["nome"] for f in resposta.json()["funcoes"]] == ["Vocal"]
    assert _linhas(db, ministerio) == base + 1

    # removido entra de novo: volta a pendente
    membro.status = StatusMembro.REMOVIDO
    membro.funcoes = []
    db.flush()
    assert _meus(client) == []
    resposta = _entrar(client, codigo)
    assert resposta.status_code == 201
    assert resposta.json()["status"] == "pendente"
    assert _linhas(db, ministerio) == base + 1


def test_codigo_regenerado_invalida_antigo(client, client_lider, ministerio):
    antigo = ministerio.codigo_convite
    resposta = client_lider.post(f"/api/ministerios/{ministerio.id}/codigo-convite")
    assert resposta.status_code == 201
    novo = resposta.json()["codigo"]
    assert novo != antigo
    cadastro(client, email="novo@x.com")
    assert _entrar(client, antigo).status_code == 404
    assert _entrar(client, novo).status_code == 201
    detalhe = client_lider.get(f"/api/ministerios/{ministerio.id}").json()
    assert detalhe == {"id": ministerio.id, "nome": "Louvor", "codigo_convite": novo}
