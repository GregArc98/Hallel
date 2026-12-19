from fastapi import Depends, FastAPI
from sqlalchemy import text
from sqlalchemy.orm import Session

from hallel.db import get_db


def create_app() -> FastAPI:
    app = FastAPI(title="Hallel", docs_url="/api/docs", openapi_url="/api/openapi.json")

    @app.get("/api/saude")
    def saude(db: Session = Depends(get_db)) -> dict[str, str]:
        db.execute(text("SELECT 1"))
        return {"status": "ok", "banco": "ok"}

    return app


app = create_app()
