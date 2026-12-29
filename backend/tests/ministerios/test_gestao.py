from datetime import timedelta

from hallel import relogio
from tests.conftest import cadastro, login

MSG_403 = "Só o líder do ministério pode fazer isso."


def _url(ministerio, resto=""):
    return f"/api/ministerios/{ministerio.id}{resto}"


def _funcao_ids(ministerio, *nomes):
    return [f.id for f in ministerio.funcoes if f.nome in nomes]


def _pendente(fabrica_client, ministerio, email="novo@x.com", nome="Novo"):
    """Cria uma pessoa que entra pelo código; devolve (client, membro_id)."""
    c = fabrica_client()
    cadastro(c, email=email, nome=nome)
    c.post("/api/ministerios/entrar", json={"codigo": ministerio.codigo_convite})
    return c


def _membro_id(client_lider, ministerio, email):
    for status in ("pendente", "ativo"):
        for m in client_lider.get(_url(ministerio, f"/membros?status={status}")).json():
            if m["pessoa"]["email"] == email:
                return m["id"]
    raise AssertionError("membro não encontrado")


def test_lider_ve_pendentes_e_aprova_com_funcoes(client_lider, fabrica_client, ministerio):
    _pendente(fabrica_client, ministerio, "zeca@x.com", "Zeca")
    _pendente(fabrica_client, ministerio, "bia@x.com", "Bia")
    pendentes = client_lider.get(_url(ministerio, "/membros?status=pendente")).json()
    assert [m["pessoa"]["nome"] for m in pendentes] == ["Bia", "Zeca"]
    assert pendentes[0]["status"] == "pendente"
    assert pendentes[0]["papel"] == "membro"

    membro_id = pendentes[0]["id"]
    resposta = client_lider.post(
        _url(ministerio, f"/membros/{membro_id}/aprovar"),
        json={"funcao_ids": _funcao_ids(ministerio, "Baixo", "Ministração")},
    )
    assert resposta.status_code == 200
    corpo = resposta.json()
    assert corpo["status"] == "ativo"
    assert sorted(f["nome"] for f in corpo["funcoes"]) == ["Baixo", "Ministração"]
    assert [
        m["pessoa"]["nome"]
        for m in client_lider.get(_url(ministerio, "/membros?status=pendente")).json()
    ] == ["Zeca"]


def test_listagem_de_membros_filtros(client_lider, client_membro, fabrica_client, ministerio):
    _pendente(fabrica_client, ministerio, "bia@x.com", "Bia")
    nomes = lambda q: [
        m["pessoa"]["nome"] for m in client_lider.get(_url(ministerio, f"/membros{q}")).json()
    ]
    assert nomes("") == ["Bia", "Líder", "Membro"]
    assert nomes("?status=ativo") == ["Líder", "Membro"]
    assert nomes("?status=pendente") == ["Bia"]
    assert client_lider.get(_url(ministerio, "/membros?status=removido")).status_code == 422
    assert client_lider.get(_url(ministerio, "/membros?status=xis")).status_code == 422


def test_aprovar_exige_funcao_do_mesmo_ministerio(
    client_lider, fabrica_client, ministerio, outro_ministerio
):
    _pendente(fabrica_client, ministerio)
    membro_id = _membro_id(client_lider, ministerio, "novo@x.com")
    rota = _url(ministerio, f"/membros/{membro_id}/aprovar")
    assert client_lider.post(rota, json={"funcao_ids": []}).status_code == 422
    de_fora = _funcao_ids(outro_ministerio, "Baixo")
    assert client_lider.post(rota, json={"funcao_ids": de_fora}).status_code == 422
    misto = de_fora + _funcao_ids(ministerio, "Baixo")
    assert client_lider.post(rota, json={"funcao_ids": misto}).status_code == 422
    assert client_lider.post(rota, json={"funcao_ids": [999999]}).status_code == 422
    # nada foi aprovado
    assert _membro_id(client_lider, ministerio, "novo@x.com") == membro_id
    assert (
        client_lider.get(_url(ministerio, "/membros?status=pendente")).json()[0]["status"]
        == "pendente"
    )


def test_membro_comum_recebe_403_em_rotas_de_lider(client_membro, ministerio):
    rotas = [
        ("get", ""),
        ("get", "/membros"),
        ("post", "/funcoes"),
        ("post", "/codigo-convite"),
        ("post", "/membros/1/aprovar"),
        ("put", "/membros/1/funcoes"),
        ("delete", "/membros/1"),
        ("post", "/membros/1/link-senha"),
    ]
    for metodo, resto in rotas:
        corpo = {"json": {"nome": "X", "funcao_ids": [1]}} if metodo in ("post", "put") else {}
        resposta = getattr(client_membro, metodo)(_url(ministerio, resto), **corpo)
        assert resposta.status_code == 403, (metodo, resto)
        assert resposta.json()["detail"] == MSG_403


def test_limites_do_lider(
    client_lider, client_outro_lider, client_membro, fabrica_client, ministerio, outro_ministerio
):
    # remover a si mesmo -> 409
    lider_id = _membro_id(client_lider, ministerio, "lider@x.com")
    assert client_lider.delete(_url(ministerio, f"/membros/{lider_id}")).status_code == 409

    # membro de outro ministério via URL deste -> 404
    id_de_fora = _membro_id(client_outro_lider, outro_ministerio, "lider2@x.com")
    base = _url(ministerio, f"/membros/{id_de_fora}")
    assert client_lider.delete(base).status_code == 404
    assert (
        client_lider.put(
            base + "/funcoes", json={"funcao_ids": _funcao_ids(ministerio, "Baixo")}
        ).status_code
        == 404
    )
    assert (
        client_lider.post(
            base + "/aprovar", json={"funcao_ids": _funcao_ids(ministerio, "Baixo")}
        ).status_code
        == 404
    )
    assert client_lider.post(base + "/link-senha").status_code == 404

    # aprovar membro já ativo -> 409
    ativo_id = _membro_id(client_lider, ministerio, "membro@x.com")
    resposta = client_lider.post(
        _url(ministerio, f"/membros/{ativo_id}/aprovar"),
        json={"funcao_ids": _funcao_ids(ministerio, "Baixo")},
    )
    assert resposta.status_code == 409

    # líder do outro ministério nas rotas deste -> 403
    assert client_outro_lider.get(_url(ministerio, "/membros")).status_code == 403
    assert client_outro_lider.get(_url(ministerio, "/funcoes")).status_code == 403
    assert client_outro_lider.delete(_url(ministerio, f"/membros/{ativo_id}")).status_code == 403
    # ministério inexistente -> 403
    assert client_lider.get("/api/ministerios/999999/membros").status_code == 403


def test_trocar_funcoes_so_de_ativo(client_lider, client_membro, fabrica_client, ministerio):
    ativo_id = _membro_id(client_lider, ministerio, "membro@x.com")
    rota = _url(ministerio, f"/membros/{ativo_id}/funcoes")
    resposta = client_lider.put(
        rota, json={"funcao_ids": _funcao_ids(ministerio, "Vocal", "Bateria")}
    )
    assert resposta.status_code == 200
    assert sorted(f["nome"] for f in resposta.json()["funcoes"]) == ["Bateria", "Vocal"]
    assert client_lider.put(rota, json={"funcao_ids": []}).status_code == 422
    assert client_lider.put(rota, json={"funcao_ids": [999999]}).status_code == 422

    _pendente(fabrica_client, ministerio)
    pendente_id = _membro_id(client_lider, ministerio, "novo@x.com")
    resposta = client_lider.put(
        _url(ministerio, f"/membros/{pendente_id}/funcoes"),
        json={"funcao_ids": _funcao_ids(ministerio, "Vocal")},
    )
    assert resposta.status_code == 409


def test_remover_limpa_funcoes_e_some_de_eu(client_lider, client_membro, ministerio):
    ativo_id = _membro_id(client_lider, ministerio, "membro@x.com")
    assert [m["nome"] for m in client_membro.get("/api/eu").json()["ministerios"]] == ["Louvor"]
    assert client_lider.delete(_url(ministerio, f"/membros/{ativo_id}")).status_code == 204
    assert client_membro.get("/api/eu").json()["ministerios"] == []
    todos = client_lider.get(_url(ministerio, "/membros")).json()
    assert [m["pessoa"]["email"] for m in todos] == ["lider@x.com"]
    # removido some e não aceita mais gestão
    assert client_lider.delete(_url(ministerio, f"/membros/{ativo_id}")).status_code == 409


def test_remover_pendente_recusa_pedido(client_lider, fabrica_client, ministerio):
    c = _pendente(fabrica_client, ministerio)
    pendente_id = _membro_id(client_lider, ministerio, "novo@x.com")
    assert client_lider.delete(_url(ministerio, f"/membros/{pendente_id}")).status_code == 204
    assert c.get("/api/eu").json()["ministerios"] == []
    assert client_lider.get(_url(ministerio, "/membros?status=pendente")).json() == []


def test_link_senha_do_lider_vale_24h(
    client_lider, client_membro, fabrica_client, ministerio, monkeypatch
):
    membro_id = _membro_id(client_lider, ministerio, "membro@x.com")
    base = relogio.agora()
    resposta = client_lider.post(_url(ministerio, f"/membros/{membro_id}/link-senha"))
    assert resposta.status_code == 201
    url = resposta.json()["url"]
    assert "/redefinir-senha?token=" in url
    token = url.split("token=")[1]

    monkeypatch.setattr(relogio, "agora", lambda: base + timedelta(hours=25))
    outro = fabrica_client()
    assert (
        outro.post(
            "/api/auth/redefinir-senha", json={"token": token, "senha": "novaSenha9"}
        ).status_code
        == 400
    )

    monkeypatch.setattr(relogio, "agora", lambda: base)
    url = client_lider.post(_url(ministerio, f"/membros/{membro_id}/link-senha")).json()["url"]
    token = url.split("token=")[1]
    monkeypatch.setattr(relogio, "agora", lambda: base + timedelta(hours=23))
    assert (
        outro.post(
            "/api/auth/redefinir-senha", json={"token": token, "senha": "novaSenha9"}
        ).status_code
        == 204
    )
    assert login(outro, "membro@x.com", "novaSenha9").status_code == 200


def test_link_senha_de_removido_404(client_lider, client_membro, ministerio):
    membro_id = _membro_id(client_lider, ministerio, "membro@x.com")
    client_lider.delete(_url(ministerio, f"/membros/{membro_id}"))
    assert (
        client_lider.post(_url(ministerio, f"/membros/{membro_id}/link-senha")).status_code == 404
    )


def test_link_senha_de_pendente_404(client_lider, fabrica_client, ministerio):
    _pendente(fabrica_client, ministerio)
    pendente_id = _membro_id(client_lider, ministerio, "novo@x.com")
    resposta = client_lider.post(_url(ministerio, f"/membros/{pendente_id}/link-senha"))
    assert resposta.status_code == 404
    assert resposta.json()["detail"] == "Membro não encontrado."


def test_criar_funcao(client_lider, ministerio):
    resposta = client_lider.post(_url(ministerio, "/funcoes"), json={"nome": "  Violino "})
    assert resposta.status_code == 201
    assert resposta.json()["nome"] == "Violino"
    assert client_lider.post(_url(ministerio, "/funcoes"), json={"nome": "   "}).status_code == 422
    assert (
        client_lider.post(_url(ministerio, "/funcoes"), json={"nome": "x" * 61}).status_code == 422
    )


def test_criar_funcao_repetida_409(client_lider, ministerio):
    assert (
        client_lider.post(_url(ministerio, "/funcoes"), json={"nome": "Baixo"}).status_code == 409
    )
    assert (
        client_lider.post(_url(ministerio, "/funcoes"), json={"nome": " Baixo "}).status_code == 409
    )


def test_listar_funcoes_lider_membro_e_estranho(
    client_lider, client_membro, client_outro_lider, ministerio
):
    for c in (client_lider, client_membro):
        resposta = c.get(_url(ministerio, "/funcoes"))
        assert resposta.status_code == 200
        assert sorted(f["nome"] for f in resposta.json()) == sorted(
            ["Baixo", "Violão", "Teclado", "Bateria", "Vocal", "Ministração"]
        )
    assert client_outro_lider.get(_url(ministerio, "/funcoes")).status_code == 403


def test_pendente_nao_lista_funcoes(client_lider, fabrica_client, ministerio):
    c = _pendente(fabrica_client, ministerio)
    assert c.get(_url(ministerio, "/funcoes")).status_code == 403


def test_nome_de_funcao_vazio_diz_o_que_corrigir(client_lider, ministerio):
    resposta = client_lider.post(_url(ministerio, "/funcoes"), json={"nome": "  "})
    assert resposta.status_code == 422
    assert resposta.json() == {"detail": "Escreva o nome da função (até 60 letras)."}
