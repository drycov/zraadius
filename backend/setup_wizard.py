"""First-boot setup status and bootstrap helpers. No runtime RADIUS changes."""
import os
import re

ADMIN_USERNAME = re.compile(r"^[a-zA-Z0-9_.-]{1,64}$")
SERVICES_HINT = ("device-aaa", "l2tp", "pppoe", "hotspot", "ipoe")


def _flag(name: str, default: str = "false") -> bool:
    return os.getenv(name, default).strip().lower() in ("1", "true", "yes", "on")


def env_flags() -> dict:
    return {
        "radius_enable_nas": _flag("RADIUS_ENABLE_NAS"),
        "coa_enabled": _flag("COA_ENABLED"),
        "radius_enable_sqlippool": _flag("RADIUS_ENABLE_SQLIPPOOL"),
        "legacy_token_enabled": _flag("ZRADIUS_LEGACY_TOKEN_ENABLED"),
        "radius_bind_ip": os.getenv("RADIUS_BIND_IP", "127.0.0.1"),
        "coa_allowed_networks": os.getenv("COA_ALLOWED_NETWORKS", ""),
    }


def collect_status(conn, schema_ready: bool) -> dict:
    admin_count = 0
    nas_count = 0
    nas_with_services = 0
    identity_count = 0
    group_count = 0
    if schema_ready and conn is not None:
        admin_count = conn.execute(
            "SELECT count(*) AS n FROM zradius_admin_users WHERE role='admin' AND enabled"
        ).fetchone()["n"]
        nas_count = conn.execute("SELECT count(*) AS n FROM nas").fetchone()["n"]
        nas_with_services = conn.execute(
            """SELECT count(DISTINCT nas_id) AS n FROM zradius_nas_services"""
        ).fetchone()["n"]
        identity_count = conn.execute(
            "SELECT count(*) AS n FROM zradius_identities"
        ).fetchone()["n"]
        group_count = conn.execute(
            "SELECT count(*) AS n FROM zradius_identity_groups"
        ).fetchone()["n"]
    admin_exists = admin_count > 0
    if not schema_ready:
        next_step = "wait_schema"
    elif not admin_exists:
        next_step = "bootstrap_admin"
    elif nas_count == 0:
        next_step = "add_nas"
    elif nas_with_services == 0:
        next_step = "assign_services"
    else:
        next_step = "complete"
    return {
        "schema_ready": schema_ready,
        "admin_exists": admin_exists,
        "admin_count": admin_count,
        "nas_count": nas_count,
        "nas_with_services": nas_with_services,
        "identity_count": identity_count,
        "group_count": group_count,
        "bootstrap_available": schema_ready and not admin_exists,
        "setup_complete": schema_ready and admin_exists and nas_count > 0 and nas_with_services > 0,
        "next_step": next_step,
        "flags": env_flags(),
        "recommended_services": list(SERVICES_HINT),
    }


def checklist(conn, status: dict) -> list[dict]:
    """Ordered guided steps for the management console wizard."""
    flags = status["flags"]
    steps = [
        {
            "id": "schema",
            "title": "Схема базы данных",
            "done": status["schema_ready"],
            "required": True,
            "hint": "migrate должен завершиться успешно до старта API",
        },
        {
            "id": "admin",
            "title": "Администратор консоли",
            "done": status["admin_exists"],
            "required": True,
            "hint": "Первый admin создаётся один раз (CLI или мастер)",
        },
        {
            "id": "nas",
            "title": "Первый NAS в реестре",
            "done": status["nas_count"] > 0,
            "required": True,
            "hint": "IP или подсеть, shortname, shared secret ≥32 alphanumeric",
        },
        {
            "id": "nas_services",
            "title": "Сервисы на NAS",
            "done": status["nas_with_services"] > 0,
            "required": True,
            "hint": "Назначьте l2tp / device-aaa / hotspot и т.д.",
        },
        {
            "id": "runtime_nas",
            "title": "RADIUS_ENABLE_NAS",
            "done": flags["radius_enable_nas"],
            "required": False,
            "hint": "Без флага клиенты NAS не попадут в FreeRADIUS clients",
        },
        {
            "id": "bind",
            "title": "Привязка UDP 1812/1813",
            "done": flags["radius_bind_ip"] != "127.0.0.1" or not flags["radius_enable_nas"],
            "required": False,
            "hint": f"Сейчас RADIUS_BIND_IP={flags['radius_bind_ip']}",
        },
        {
            "id": "identities",
            "title": "Учётные записи (identities)",
            "done": status["identity_count"] > 0,
            "required": False,
            "hint": "Создайте unified identity после NAS",
        },
    ]
    return steps


def validate_bootstrap_username(username: str) -> str:
    username = username.strip()
    if not ADMIN_USERNAME.fullmatch(username):
        raise ValueError("Invalid username")
    return username
