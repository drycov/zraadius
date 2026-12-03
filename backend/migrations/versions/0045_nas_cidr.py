"""NAS endpoints as host or CIDR: resolve a source address to the most specific registered NAS."""
from alembic import op
revision="0045_nas_cidr"
down_revision="0044_policy_attributes"
branch_labels=None
depends_on=None

def upgrade():
    # Mirrors FreeRADIUS client selection: the narrowest matching network wins (a /32 host beats a /24 beats a /8).
    # SECURITY INVOKER: callers still need SELECT on nas, so no privilege is widened.
    op.execute("""CREATE FUNCTION public.zradius_nas_id(src text) RETURNS bigint
        LANGUAGE sql STABLE PARALLEL SAFE
        SET search_path=pg_catalog,public
        AS $$
            SELECT n.id FROM public.nas n
            WHERE CASE WHEN pg_input_is_valid(src,'inet') AND pg_input_is_valid(n.nasname,'inet')
                       THEN src::inet <<= n.nasname::inet ELSE false END
            ORDER BY masklen(n.nasname::inet) DESC, n.id
            LIMIT 1
        $$""")

def downgrade():
    op.execute("DROP FUNCTION IF EXISTS public.zradius_nas_id(text)")
