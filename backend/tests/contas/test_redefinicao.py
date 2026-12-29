import re
from datetime import timedelta

from sqlalchemy import select

from hallel import relogio
from hallel.contas import servico
from hallel.contas.modelos import Pessoa, TokenSenha
from hallel.contas.seguranca import hash_token
from tests.conftest import cadastro, login

MSG_LINK = "Este link já foi usado ou expirou. Peça um novo."


def extrair_token(texto: str) -> str:
    return re.search(r"token=([^\s&]+)", texto).group(1)


def pedir_link(client, mailer, email="ana@x.com") -> str:
    client.post("/api/auth/esqueci-senha", json={"email": email})
    return extrair_token(mailer.enviados[-1][2])


def test_esqueci_email_inexistente_202_sem_envio(client, mailer):
    resposta = client.post("/api/auth/esqueci-senha", json={"email": "nao@x.com"})
    assert resposta.status_code == 202
    assert mailer.enviados == []


def test_esqueci_email_enorme_nao_causa_500(client, mailer):
    resposta = client.post("/api/auth/esqueci-senha", json={"email": "a" * 300 + "@x.com"})
    assert resposta.status_code == 422


def test_redefinir_token_enorme_422(client):
    resposta = client.post(
        "/api/auth/redefinir-senha", json={"token": "t" * 129, "senha": "novaSenha9"}
    )
    assert resposta.status_code == 422


def test_fluxo_completo_redefinicao(client, mailer):
    cadastro(client, email="ana@x.com")
    client.post("/api/auth/esqueci-senha", json={"email": "ANA@x.com"})
    para, assunto, texto = mailer.enviados[0]
    assert para == "ana@x.com"
    assert assunto == "Hallel: redefinir sua senha"
    assert "60 minutos" in texto
    token = extrair_token(texto)
    resposta = client.post(
        "/api/auth/redefinir-senha", json={"token": token, "senha": "novaSenha9"}
    )
    assert resposta.status_code == 204
    assert client.get("/api/eu").status_code == 401  # sessões derrubadas
    assert login(client, "ana@x.com", "novaSenha9").status_code == 200


def test_link_usado_duas_vezes(client, mailer):
    cadastro(client, email="ana@x.com")
    token = pedir_link(client, mailer)
    primeiro = client.post(
        "/api/auth/redefinir-senha", json={"token": token, "senha": "senhaUm123"}
    )
    assert primeiro.status_code == 204
    segundo = client.post(
        "/api/auth/redefinir-senha", json={"token": token, "senha": "senhaDois123"}
    )
    assert segundo.status_code == 400
    assert segundo.json()["detail"] == MSG_LINK
    assert login(client, "ana@x.com", "senhaUm123").status_code == 200


def test_link_expirado_400(client, mailer, monkeypatch):
    cadastro(client, email="ana@x.com")
    token = pedir_link(client, mailer)
    base = relogio.agora()
    monkeypatch.setattr(relogio, "agora", lambda: base + timedelta(minutes=61))
    resposta = client.post(
        "/api/auth/redefinir-senha", json={"token": token, "senha": "novaSenha9"}
    )
    assert resposta.status_code == 400
    assert resposta.json()["detail"] == MSG_LINK


def test_token_desconhecido_400(client):
    resposta = client.post(
        "/api/auth/redefinir-senha", json={"token": "nao-existe", "senha": "novaSenha9"}
    )
    assert resposta.status_code == 400
    assert resposta.json()["detail"] == MSG_LINK


def test_senha_curta_422(client, mailer):
    cadastro(client, email="ana@x.com")
    token = pedir_link(client, mailer)
    resposta = client.post("/api/auth/redefinir-senha", json={"token": token, "senha": "curta"})
    assert resposta.status_code == 422


def test_gerar_token_guarda_so_hash_e_validade_por_origem(db):
    pessoa = Pessoa(nome="Ana", email="ana@x.com", senha_hash="x", nascimento="1960-05-02")
    db.add(pessoa)
    db.commit()
    token_e, exp_e = servico.gerar_token_senha(db, pessoa, "email")
    token_l, exp_l = servico.gerar_token_senha(db, pessoa, "lider")
    agora = relogio.agora()
    assert timedelta(minutes=59) < exp_e - agora <= timedelta(minutes=60)
    assert timedelta(hours=23) < exp_l - agora <= timedelta(hours=24)
    linhas = db.scalars(select(TokenSenha).where(TokenSenha.pessoa_id == pessoa.id)).all()
    assert {t.token_hash for t in linhas} == {hash_token(token_e), hash_token(token_l)}
    assert {t.origem for t in linhas} == {"email", "lider"}


def test_url_redefinicao():
    url = servico.url_redefinicao("abc")
    assert url.endswith("/redefinir-senha?token=abc")


def test_redefinir_senha_libera_o_bloqueio_de_login(client, mailer):
    cadastro(client, email="ana@x.com")
    for _ in range(servico.MAX_FALHAS):
        login(client, "ana@x.com", "errada123")
    assert login(client, "ana@x.com", "louvor123").status_code == 429
    token = pedir_link(client, mailer)
    resposta = client.post(
        "/api/auth/redefinir-senha", json={"token": token, "senha": "novaSenha9"}
    )
    assert resposta.status_code == 204
    assert login(client, "ana@x.com", "novaSenha9").status_code == 200


def test_esqueci_senha_manda_no_maximo_3_emails_por_hora(client, mailer, monkeypatch):
    cadastro(client, email="ana@x.com")
    for _ in range(servico.MAX_EMAILS_SENHA_POR_HORA + 2):
        resposta = client.post("/api/auth/esqueci-senha", json={"email": "ana@x.com"})
        assert resposta.status_code == 202
    assert len(mailer.enviados) == servico.MAX_EMAILS_SENHA_POR_HORA
    base = relogio.agora()
    monkeypatch.setattr(relogio, "agora", lambda: base + timedelta(minutes=61))
    client.post("/api/auth/esqueci-senha", json={"email": "ana@x.com"})
    assert len(mailer.enviados) == servico.MAX_EMAILS_SENHA_POR_HORA + 1


def test_esqueci_senha_respeita_o_teto_diario_geral(client, mailer, monkeypatch):
    monkeypatch.setattr(servico, "MAX_EMAILS_SENHA_POR_DIA", 2)
    for nome in ("ana", "bia", "caio"):
        cadastro(client, email=f"{nome}@x.com")
        client.post("/api/auth/esqueci-senha", json={"email": f"{nome}@x.com"})
    assert [para for para, _, _ in mailer.enviados] == ["ana@x.com", "bia@x.com"]
