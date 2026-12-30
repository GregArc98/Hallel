import base64

from tests.repertorio.apoio import docx_de

MUSICA = {"titulo": "Teste", "artista": "Cantor Cristão", "tom": "E", "cifra": "E\nLá"}


def url(m, resto):
    return f"/api/ministerios/{m.id}{resto}"


def criar(client, m, **campos):
    r = client.post(url(m, "/musicas"), json={**MUSICA, **campos})
    assert r.status_code == 201, r.text
    return r.json()


def arq(nome, linhas):
    return {
        "nome": nome,
        "conteudo_base64": base64.b64encode(docx_de([[linha] for linha in linhas])).decode(),
    }


def test_lider_cria_membro_le(client_lider, client_membro, ministerio):
    r = client_lider.post(
        url(ministerio, "/musicas"),
        json={"titulo": "Noite de Paz", "artista": "", "tom": "a#", "cifra": "E\nLá"},
    )
    assert r.status_code == 201 and r.json()["tom_original"] == "Bb" and r.json()["artista"] is None
    lista = client_membro.get(url(ministerio, "/musicas")).json()
    assert [m["titulo"] for m in lista] == ["Noite de Paz"]
    assert client_membro.get(f"/api/musicas/{lista[0]['id']}").json()["cifra"] == "E\nLá"


def test_lista_ordenada_ignorando_acento_e_caixa(client_lider, ministerio):
    for titulo in ["Zebra", "árvore", "Banco"]:
        criar(client_lider, ministerio, titulo=titulo)
    lista = client_lider.get(url(ministerio, "/musicas")).json()
    assert [m["titulo"] for m in lista] == ["árvore", "Banco", "Zebra"]


def test_membro_nao_escreve(client_membro, ministerio):
    assert client_membro.post(url(ministerio, "/musicas"), json=MUSICA).status_code == 403
    assert (
        client_membro.post(url(ministerio, "/musicas/importar"), json={"arquivos": []}).status_code
        == 403
    )


def test_membro_nao_edita_nem_exclui(client_lider, client_membro, ministerio):
    mid = criar(client_lider, ministerio)["id"]
    assert client_membro.put(f"/api/musicas/{mid}", json=MUSICA).status_code == 403
    assert client_membro.delete(f"/api/musicas/{mid}").status_code == 403


def test_outro_ministerio_nao_le(client_lider, client_outro_lider, ministerio):
    mid = criar(client_lider, ministerio)["id"]
    assert client_outro_lider.get(f"/api/musicas/{mid}").status_code == 403
    assert client_outro_lider.get(url(ministerio, "/musicas")).status_code == 403


def test_titulo_repetido_ignora_acento_e_caixa(client_lider, ministerio):
    criar(client_lider, ministerio, titulo="Noite de Paz")
    r = client_lider.post(url(ministerio, "/musicas"), json={**MUSICA, "titulo": "  noite DE paz "})
    assert r.status_code == 409 and r.json()["detail"] == "Já existe uma música com esse título"
    r = client_lider.post(url(ministerio, "/musicas"), json={**MUSICA, "titulo": "Noíte de Páz"})
    assert r.status_code == 409


def test_mesmo_titulo_em_outro_ministerio(
    client_lider, client_outro_lider, ministerio, outro_ministerio
):
    criar(client_lider, ministerio, titulo="Noite de Paz")
    criar(client_outro_lider, outro_ministerio, titulo="Noite de Paz")


def test_importar(client_lider, ministerio):
    criar(client_lider, ministerio, titulo="Já Existe")
    arquivos = [
        arq("A - TOM E.docx", ["Tom: E", "[Intro] E"]),
        arq("B.docx", ["[Intro] E"]),
        arq("X - TOM E.docx", ["[Intro] E"]),
        arq("x - TOM G.docx", ["[Intro] G"]),
        arq("Já Existe - TOM D.docx", ["[Intro] D"]),
    ]
    r = client_lider.post(url(ministerio, "/musicas/importar"), json={"arquivos": arquivos}).json()
    assert [m["titulo"] for m in r["salvas"]] == ["A"]
    motivos = {f["nome"]: f["motivo"] for f in r["falhas"]}
    assert motivos["B.docx"] == "Não achei a linha “Tom:”"
    assert (
        motivos["X - TOM E.docx"]
        == motivos["x - TOM G.docx"]
        == "Veio em mais de um tom (E e G). Envie só o do tom original."
    )
    assert motivos["Já Existe - TOM D.docx"] == "Já existe uma música com esse título"
    assert next(f for f in r["falhas"] if f["nome"] == "B.docx")["cifra"] == "[Intro] E"
    falha = next(f for f in r["falhas"] if f["nome"] == "Já Existe - TOM D.docx")
    assert (falha["titulo"], falha["tom"], falha["cifra"]) == ("Já Existe", "D", "[Intro] D")


def test_importar_lista_de_tons_com_virgula(client_lider, ministerio):
    arquivos = [arq(f"X - TOM {t}.docx", [f"[Intro] {t}"]) for t in ["E", "G", "A"]]
    r = client_lider.post(url(ministerio, "/musicas/importar"), json={"arquivos": arquivos}).json()
    assert {f["motivo"] for f in r["falhas"]} == {
        "Veio em mais de um tom (E, G e A). Envie só o do tom original."
    }
    assert r["salvas"] == []


def test_importar_arquivo_ilegivel_ou_grande(client_lider, ministerio):
    grande = base64.b64encode(b"0" * (2 * 1024 * 1024 + 1)).decode()
    arquivos = [
        {"nome": "Ruim - TOM E.docx", "conteudo_base64": "isto não é base64!"},
        {"nome": "Grande - TOM E.docx", "conteudo_base64": grande},
    ]
    r = client_lider.post(url(ministerio, "/musicas/importar"), json={"arquivos": arquivos}).json()
    assert r["salvas"] == []
    assert [(f["titulo"], f["motivo"], f["cifra"]) for f in r["falhas"]] == [
        ("Ruim", "Não consegui ler este arquivo. Ele é um .docx?", None),
        ("Grande", "Não consegui ler este arquivo. Ele é um .docx?", None),
    ]


def test_importar_mais_de_60(client_lider, ministerio):
    r = client_lider.post(
        url(ministerio, "/musicas/importar"),
        json={"arquivos": [arq(f"{i}.docx", ["x"]) for i in range(61)]},
    )
    assert r.status_code == 422 and r.json()["detail"] == "Envie no máximo 60 arquivos por vez."


def test_importar_60_de_uma_vez(client_lider, ministerio):
    arquivos = [arq(f"M{i} - TOM E.docx", ["[Intro] E"]) for i in range(60)]
    r = client_lider.post(url(ministerio, "/musicas/importar"), json={"arquivos": arquivos})
    assert r.status_code == 200 and len(r.json()["salvas"]) == 60


def test_editar_e_excluir(client_lider, ministerio):
    mid = criar(client_lider, ministerio)["id"]
    r = client_lider.put(
        f"/api/musicas/{mid}", json={**MUSICA, "titulo": "Novo", "artista": "Diante do Trono"}
    )
    assert (r.json()["titulo"], r.json()["artista"]) == ("Novo", "Diante do Trono")
    assert client_lider.delete(f"/api/musicas/{mid}").status_code == 204
    r = client_lider.get(f"/api/musicas/{mid}")
    assert r.status_code == 404 and r.json()["detail"] == "Música não encontrada."


def test_editar_mantendo_o_proprio_titulo_e_conflito_com_outra(client_lider, ministerio):
    a = criar(client_lider, ministerio, titulo="A")["id"]
    criar(client_lider, ministerio, titulo="B")
    assert client_lider.put(f"/api/musicas/{a}", json={**MUSICA, "titulo": "a"}).status_code == 200
    r = client_lider.put(f"/api/musicas/{a}", json={**MUSICA, "titulo": "b"})
    assert r.status_code == 409 and r.json()["detail"] == "Já existe uma música com esse título"


def test_422_campos(client_lider, ministerio):
    def detalhe(**campos):
        return client_lider.post(url(ministerio, "/musicas"), json={**MUSICA, **campos}).json()[
            "detail"
        ]

    assert detalhe(tom="H") == "Confira o tom (ex.: E, F#m, Bb)."
    assert detalhe(titulo="  ") == "Escreva o título (até 200 letras)."
    assert detalhe(titulo="x" * 201) == "Escreva o título (até 200 letras)."
    assert detalhe(cifra="  \n") == "Escreva a cifra."
    assert detalhe(cifra="E" * 50_001) == "Escreva a cifra."
    assert detalhe(artista="x" * 121) == "O artista pode ter até 120 letras."


def test_importar_salva_o_artista_do_nome(client_lider, ministerio):
    arquivos = [
        arq("Primeiro Amor - Eli Soares.docx", ["Tom: A", "[Intro] A"]),
        arq("Sossegai - CC 328.docx", ["Tom: A", "[Intro] A"]),
        arq("Seu Sangue - Fernandinho.docx", ["[Intro] Em"]),
    ]
    r = client_lider.post(url(ministerio, "/musicas/importar"), json={"arquivos": arquivos}).json()
    assert [(m["titulo"], m["artista"]) for m in r["salvas"]] == [
        ("Primeiro Amor", "Eli Soares"),
        ("Sossegai (CC 328)", None),
    ]
    assert [(f["titulo"], f["artista"]) for f in r["falhas"]] == [("Seu Sangue", "Fernandinho")]


def test_importar_artista_grande_demais(client_lider, ministerio):
    arquivos = [arq(f"X - {'a' * 121}.docx", ["Tom: A", "[Intro] A"])]
    r = client_lider.post(url(ministerio, "/musicas/importar"), json={"arquivos": arquivos}).json()
    assert r["salvas"] == []
    assert [f["motivo"] for f in r["falhas"]] == ["O artista pode ter até 120 letras."]


def test_importar_ignora_copias_repetidas(client_lider, ministerio):
    arquivos = [
        arq("Todo Som - Resgate.docx", ["Tom: A", "[Intro] A"]),
        arq("Todo Som - Resgate(1).docx", ["Tom: A", "[Intro] A"]),
        arq("todo som - Resgate (2).docx", ["Tom: a", "[Intro] A"]),
        arq("Outra - TOM E.docx", ["[Intro] E"]),
    ]
    r = client_lider.post(url(ministerio, "/musicas/importar"), json={"arquivos": arquivos}).json()
    assert [m["titulo"] for m in r["salvas"]] == ["Todo Som", "Outra"]
    assert r["falhas"] == []
    assert r["ignoradas"] == ["Todo Som - Resgate(1).docx", "todo som - Resgate (2).docx"]


def test_importar_copia_em_outro_tom_continua_falha(client_lider, ministerio):
    arquivos = [
        arq("X - TOM E.docx", ["[Intro] E"]),
        arq("X - TOM E (1).docx", ["[Intro] E"]),
        arq("X - TOM G.docx", ["[Intro] G"]),
    ]
    r = client_lider.post(url(ministerio, "/musicas/importar"), json={"arquivos": arquivos}).json()
    assert r["ignoradas"] == ["X - TOM E (1).docx"]
    assert [f["nome"] for f in r["falhas"]] == ["X - TOM E.docx", "X - TOM G.docx"]
    assert {f["motivo"] for f in r["falhas"]} == {
        "Veio em mais de um tom (E e G). Envie só o do tom original."
    }
