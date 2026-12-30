"""repertorio

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-29 12:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "musicas",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("ministerio_id", sa.Integer(), nullable=False),
        sa.Column("titulo", sa.String(length=200), nullable=False),
        sa.Column("titulo_normalizado", sa.String(length=200), nullable=False),
        sa.Column("artista", sa.String(length=120), nullable=True),
        sa.Column("tom_original", sa.String(length=4), nullable=False),
        sa.Column("cifra_chordpro", sa.Text(), nullable=False),
        sa.Column(
            "criado_em", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.Column(
            "atualizado_em",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["ministerio_id"], ["ministerios.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("ministerio_id", "titulo_normalizado"),
    )


def downgrade() -> None:
    op.drop_table("musicas")
