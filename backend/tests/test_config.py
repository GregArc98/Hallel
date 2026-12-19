import pytest

from hallel.config import Settings


@pytest.mark.parametrize("prefixo", ["postgres://", "postgresql://"])
def test_url_generica_do_neon_vira_driver_psycopg(prefixo):
    s = Settings(database_url=f"{prefixo}u:p@host/db?sslmode=require")
    assert s.database_url == "postgresql+psycopg://u:p@host/db?sslmode=require"


def test_url_com_driver_nao_e_alterada():
    url = "postgresql+psycopg://u:p@host/db"
    assert Settings(database_url=url).database_url == url
