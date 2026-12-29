from datetime import timedelta

from sqlalchemy import func, select

from hallel import relogio
from hallel.contas.modelos import Pessoa, Sessao, TentativaLogin
from hallel.ministerios.modelos import Funcao, Membro, Ministerio, Papel, StatusMembro
from tests.conftest import cadastro, login

MSG_429 = "Muitas tentativas. Tente de novo em 15 minutos."


def avancar(monkeypatch, delta: timedelta) -> None:
    base = relogio.agora()
    monkeypatch.setattr(relogio, "agora", lambda: base + delta)


def test_cadastro_loga_e_eu_retorna_pessoa_sem_ministerios(client):
    r = client.post(
        "/api/auth/cadastro",
        json={
            "nome": "Ana",
            "email": "ana@x.com",
            "senha": "louvor123",
            "nascimento": "1960-05-02",
        },
    )
    assert r.status_code == 201 and "hallel_sessao" in r.cookies
    eu = client.get("/api/eu").json()
    assert eu["pessoa"]["email"] == "ana@x.com" and eu["ministerios"] == []


def test_email_normalizado_no_cadastro_e_no_login(client):
    cadastro(client, email="  Joao@Gmail.com ")
    client.post("/api/auth/sair")
    assert login(client, "joao@gmail.com", "louvor123").status_code == 200


def test_cadastro_email_repetido_409(client):
    assert cadastro(client).status_code == 201
    r = cadastro(client, email="ANA@x.com")
    assert r.status_code == 409
    assert r.json()["detail"] == "Já existe uma conta com este e-mail."


def test_validacoes_cadastro_422(client):
    amanha = (relogio.agora() + timedelta(days=2)).date().isoformat()
    assert cadastro(client, senha="1234567").status_code == 422
    assert cadastro(client, nascimento=amanha).status_code == 422
    assert cadastro(client, nascimento="1899-12-31").status_code == 422
    assert cadastro(client, nome=" A ").status_code == 422


def test_erro_de_validacao_diz_qual_campo_corrigir(client):
    amanha = (relogio.agora() + timedelta(days=2)).date().isoformat()
    casos = {
        "Confira a data de nascimento.": cadastro(client, nascimento=amanha),
        "Confira o e-mail digitado.": cadastro(client, email="ana@x"),
        "Escreva o seu nome (pelo menos 2 letras).": cadastro(client, nome="A"),
        "A senha precisa ter pelo menos 8 caracteres.": cadastro(client, senha="1234567"),
    }
    for mensagem, resposta in casos.items():
        assert resposta.status_code == 422
        assert resposta.json() == {"detail": mensagem}


def test_corpo_invalido_tem_mensagem_generica_em_texto(client):
    resposta = client.post("/api/auth/login", content=b"isso nao e json")
    assert resposta.status_code == 422
    assert resposta.json() == {"detail": "Confira os dados e tente de novo."}


def test_login_errado_401_mensagem_generica(client):
    cadastro(client)
    a = login(client, "naoexiste@x.com", "louvor123")
    b = login(client, "ana@x.com", "errada123")
    assert a.status_code == b.status_code == 401
    assert a.json()["detail"] == b.json()["detail"] == "E-mail ou senha incorretos."


def test_bloqueio_apos_5_falhas_em_15_min(client, monkeypatch):
    cadastro(client)
    for _ in range(5):
        assert login(client, "ana@x.com", "errada123").status_code == 401
    r = login(client, "ana@x.com", "louvor123")
    assert r.status_code == 429 and r.json()["detail"] == MSG_429
    avancar(monkeypatch, timedelta(minutes=16))
    assert login(client, "ana@x.com", "louvor123").status_code == 200


def test_sair_invalida_sessao(client, db):
    cadastro(client)
    token = client.cookies.get("hallel_sessao")
    assert client.get("/api/eu").status_code == 200
    assert client.post("/api/auth/sair").status_code == 204
    assert client.get("/api/eu").status_code == 401
    assert db.scalar(select(func.count()).select_from(Sessao)) == 0
    client.cookies.set("hallel_sessao", token)
    assert client.get("/api/eu").status_code == 401


def test_login_campos_longos_422(client):
    assert login(client, "a" * 250 + "@x.com", "louvor123").status_code == 422
    assert login(client, "ana@x.com", "s" * 129).status_code == 422


def test_bloqueio_nao_e_deslizante(client, db, monkeypatch):
    cadastro(client)
    base = relogio.agora()
    for _ in range(5):
        login(client, "ana@x.com", "errada123")
    monkeypatch.setattr(relogio, "agora", lambda: base + timedelta(minutes=10))
    assert login(client, "ana@x.com", "louvor123").status_code == 429
    total = db.scalar(select(func.count()).select_from(TentativaLogin))
    assert total == 5
    monkeypatch.setattr(relogio, "agora", lambda: base + timedelta(minutes=16))
    assert login(client, "ana@x.com", "louvor123").status_code == 200


def test_eu_com_ministerios(client, db):
    cadastro(client)
    pessoa = db.scalar(select(Pessoa))
    m1, m2, m3 = (
        Ministerio(nome=n, codigo_convite=c)
        for n, c in [("Louvor", "AAAA1111"), ("Jovens", "BBBB2222"), ("Antigo", "CCCC3333")]
    )
    db.add_all([m1, m2, m3])
    db.flush()
    teclado = Funcao(ministerio_id=m1.id, nome="Teclado")
    baixo = Funcao(ministerio_id=m1.id, nome="Baixo")
    db.add_all([teclado, baixo])
    db.flush()
    pend = Membro(
        pessoa_id=pessoa.id, ministerio_id=m2.id, papel=Papel.MEMBRO, status=StatusMembro.PENDENTE
    )
    ativo = Membro(
        pessoa_id=pessoa.id, ministerio_id=m1.id, papel=Papel.LIDER, status=StatusMembro.ATIVO
    )
    rem = Membro(
        pessoa_id=pessoa.id, ministerio_id=m3.id, papel=Papel.MEMBRO, status=StatusMembro.REMOVIDO
    )
    db.add_all([ativo, pend, rem])
    db.flush()
    ativo.funcoes.extend([teclado, baixo])
    db.flush()
    r = client.get("/api/eu")
    assert r.status_code == 200
    mins = {m["nome"]: m for m in r.json()["ministerios"]}
    assert set(mins) == {"Louvor", "Jovens"}
    assert mins["Louvor"] == {
        "id": m1.id,
        "nome": "Louvor",
        "papel": "lider",
        "status": "ativo",
        "funcoes": [{"id": baixo.id, "nome": "Baixo"}, {"id": teclado.id, "nome": "Teclado"}],
    }
    assert mins["Jovens"]["status"] == "pendente" and mins["Jovens"]["funcoes"] == []


def test_sessao_expirada_401(client, monkeypatch):
    cadastro(client)
    avancar(monkeypatch, timedelta(days=181))
    assert client.get("/api/eu").status_code == 401


def test_eu_sem_cookie_401(client):
    r = client.get("/api/eu")
    assert r.status_code == 401
    assert r.json()["detail"] == "Entre na sua conta para continuar."
