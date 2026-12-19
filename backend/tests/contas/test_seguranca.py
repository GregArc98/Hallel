from hallel.contas.seguranca import (
    hash_senha,
    hash_token,
    novo_token,
    verificar_senha,
    verificar_senha_ficticia,
)


def test_hash_e_verificacao():
    h = hash_senha("louvor123")
    assert h.startswith("$argon2") and verificar_senha("louvor123", h)
    assert not verificar_senha("louvor124", h)


def test_tokens_sao_unicos_e_hash_deterministico():
    a, b = novo_token(), novo_token()
    assert a != b and len(a) >= 43
    assert hash_token(a) == hash_token(a) and len(hash_token(a)) == 64 and hash_token(a) != a


def test_verificacao_ficticia_nao_levanta_erro():
    assert verificar_senha_ficticia("qualquer coisa") is None
