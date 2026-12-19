import argparse
import sys

from sqlalchemy import select
from sqlalchemy.orm import Session

from hallel.contas.modelos import Pessoa
from hallel.contas.servico import normalizar_email
from hallel.db import SessionLocal
from hallel.ministerios.servico import criar_ministerio


def _criar_ministerio(db: Session, nome: str, lider_email: str) -> None:
    lider = db.scalar(select(Pessoa).where(Pessoa.email == normalizar_email(lider_email)))
    if lider is None:
        print("Crie a conta do líder no app antes.", file=sys.stderr)
        raise SystemExit(1)
    ministerio = criar_ministerio(db, nome, lider)
    print(f"Ministério criado. Código de convite: {ministerio.codigo_convite}")


def main(argv: list[str], db: Session | None = None) -> None:
    parser = argparse.ArgumentParser(prog="hallel.cli")
    sub = parser.add_subparsers(dest="comando", required=True)
    cmd = sub.add_parser("criar-ministerio", help="Cria um ministério e seu líder")
    cmd.add_argument("--nome", required=True)
    cmd.add_argument("--lider-email", required=True)
    args = parser.parse_args(argv)

    if db is not None:
        _criar_ministerio(db, args.nome, args.lider_email)
        return
    with SessionLocal() as sessao:
        _criar_ministerio(sessao, args.nome, args.lider_email)
        sessao.commit()


if __name__ == "__main__":
    main(sys.argv[1:])
