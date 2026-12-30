from typing import Annotated

from fastapi import Depends, FastAPI
from sqlalchemy import text
from sqlalchemy.orm import Session

from hallel.contas.rotas import router as contas_router
from hallel.db import get_db
from hallel.ministerios.rotas import router as ministerios_router
from hallel.repertorio.rotas import router as repertorio_router
from hallel.validacao import registrar as registrar_validacao


def create_app() -> FastAPI:
    app = FastAPI(
        title="Hallel", docs_url="/api/docs", openapi_url="/api/openapi.json", redoc_url=None
    )

    @app.get("/api/saude")
    def saude(db: Annotated[Session, Depends(get_db)]) -> dict[str, str]:
        db.execute(text("SELECT 1"))
        return {"status": "ok", "banco": "ok"}

    registrar_validacao(app)
    app.include_router(contas_router)
    app.include_router(ministerios_router)
    app.include_router(repertorio_router)

    return app


app = create_app()
