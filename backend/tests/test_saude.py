def test_saude_responde_ok_e_banco_acessivel(client):
    r = client.get("/api/saude")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "banco": "ok"}
