import hashlib
import secrets

from pwdlib import PasswordHash

_hasher = PasswordHash.recommended()
_HASH_FICTICIO = _hasher.hash("senha-ficticia-para-tempo-constante")


def hash_senha(senha: str) -> str:
    return _hasher.hash(senha)


def verificar_senha(senha: str, senha_hash: str) -> bool:
    return _hasher.verify(senha, senha_hash)


def verificar_senha_ficticia(senha: str) -> None:
    _hasher.verify(senha, _HASH_FICTICIO)


def novo_token() -> str:
    return secrets.token_urlsafe(32)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()
