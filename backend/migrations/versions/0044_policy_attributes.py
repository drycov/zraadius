"""Typed policy attributes storage for planning (no runtime enforce by default)."""
from alembic import op

revision = "0044_policy_attributes"
down_revision = "0043"
branch_labels = None
depends_on = None

def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS zradius_policy_attributes (
            id bigserial PRIMARY KEY,
            policy_id bigint NOT NULL REFERENCES zradius_policies(id) ON DELETE CASCADE,
            name text NOT NULL,
            attribute_list text NOT NULL CHECK (attribute_list IN ('check','control','reply')),
            operator text NOT NULL,
            value text NOT NULL,
            service text NOT NULL,
            nas_id integer REFERENCES nas(id) ON DELETE CASCADE,
            priority integer NOT NULL DEFAULT 100,
            enabled boolean NOT NULL DEFAULT true,
            runtime_apply boolean NOT NULL DEFAULT false,
            created_at timestamptz NOT NULL DEFAULT now()
        )
        """
    )
    op.execute(
        "CREATE INDEX IF NOT EXISTS zradius_policy_attributes_policy_idx ON zradius_policy_attributes(policy_id)"
    )

def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS zradius_policy_attributes")
