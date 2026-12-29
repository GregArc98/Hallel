"""contas e ministerios

Revision ID: 0001
Revises:
Create Date: 2026-12-19 00:22:59.542245
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "ministerios",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("nome", sa.String(length=120), nullable=False),
        sa.Column("codigo_convite", sa.String(length=8), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("codigo_convite"),
    )
    op.create_table(
        "pessoas",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("nome", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=254), nullable=False),
        sa.Column("senha_hash", sa.String(), nullable=False),
        sa.Column("nascimento", sa.Date(), nullable=False),
        sa.Column(
            "criado_em", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email"),
    )
    op.create_table(
        "tentativas_login",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("email", sa.String(length=254), nullable=False),
        sa.Column("sucesso", sa.Boolean(), nullable=False),
        sa.Column(
            "criado_em", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_tentativas_login_criado_em"), "tentativas_login", ["criado_em"], unique=False
    )
    op.create_index(op.f("ix_tentativas_login_email"), "tentativas_login", ["email"], unique=False)
    op.create_table(
        "funcoes",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("ministerio_id", sa.Integer(), nullable=False),
        sa.Column("nome", sa.String(length=60), nullable=False),
        sa.ForeignKeyConstraint(
            ["ministerio_id"],
            ["ministerios.id"],
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("ministerio_id", "nome"),
    )
    op.create_table(
        "membros",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("pessoa_id", sa.Integer(), nullable=False),
        sa.Column("ministerio_id", sa.Integer(), nullable=False),
        sa.Column("papel", sa.Enum("lider", "membro", name="papel"), nullable=False),
        sa.Column(
            "status", sa.Enum("pendente", "ativo", "removido", name="status_membro"), nullable=False
        ),
        sa.Column(
            "criado_em", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.ForeignKeyConstraint(
            ["ministerio_id"],
            ["ministerios.id"],
        ),
        sa.ForeignKeyConstraint(
            ["pessoa_id"],
            ["pessoas.id"],
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("pessoa_id", "ministerio_id"),
    )
    op.create_table(
        "sessoes",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("pessoa_id", sa.Integer(), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column(
            "criado_em", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.Column("expira_em", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["pessoa_id"], ["pessoas.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("token_hash"),
    )
    op.create_table(
        "tokens_senha",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("pessoa_id", sa.Integer(), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("expira_em", sa.DateTime(timezone=True), nullable=False),
        sa.Column("usado_em", sa.DateTime(timezone=True), nullable=True),
        sa.Column("origem", sa.String(length=10), nullable=False),
        sa.ForeignKeyConstraint(["pessoa_id"], ["pessoas.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("token_hash"),
    )
    op.create_table(
        "membro_funcoes",
        sa.Column("membro_id", sa.Integer(), nullable=False),
        sa.Column("funcao_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["funcao_id"], ["funcoes.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["membro_id"], ["membros.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("membro_id", "funcao_id"),
    )


def downgrade() -> None:
    op.drop_table("membro_funcoes")
    op.drop_table("tokens_senha")
    op.drop_table("sessoes")
    op.drop_table("membros")
    op.drop_table("funcoes")
    op.drop_index(op.f("ix_tentativas_login_email"), table_name="tentativas_login")
    op.drop_index(op.f("ix_tentativas_login_criado_em"), table_name="tentativas_login")
    op.drop_table("tentativas_login")
    op.drop_table("pessoas")
    op.drop_table("ministerios")
    # Os enums nativos do Postgres não caem junto com a tabela.
    sa.Enum(name="status_membro").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="papel").drop(op.get_bind(), checkfirst=True)
