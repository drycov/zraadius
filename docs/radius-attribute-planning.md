# RADIUS attribute planning

Typed catalog and persistent policy attributes for management-plane design.

- Validation is strict against an explicit catalog (`backend/radius_attributes.py`).
- Conflict resolution is deterministic and identity-scoped wins over group, NAS-scoped over global.
- Runtime FreeRADIUS application remains **opt-in** and limited; destructive PPPoE migration stays preview-first until isolated verification.
