from datetime import timedelta

from hallel import relogio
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


def test_sair_invalida_sessao(client):
    cadastro(client)
    assert client.get("/api/eu").status_code == 200
    assert client.post("/api/auth/sair").status_code == 204
    assert client.get("/api/eu").status_code == 401


def test_sessao_expirada_401(client, monkeypatch):
    cadastro(client)
    avancar(monkeypatch, timedelta(days=181))
    assert client.get("/api/eu").status_code == 401


def test_eu_sem_cookie_401(client):
    r = client.get("/api/eu")
    assert r.status_code == 401
    assert r.json()["detail"] == "Entre na sua conta para continuar."
