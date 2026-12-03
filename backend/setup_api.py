"""Setup wizard HTTP routes mounted onto the FastAPI app."""
from fastapi import Depends, HTTPException, Request
from pydantic import BaseModel, Field, SecretStr, field_validator
from setup_wizard import collect_status, checklist as setup_checklist, validate_bootstrap_username
from iam import hash_password, token_digest, validate_management_password

class SetupBootstrap(BaseModel):
    username: str = Field(min_length=1, max_length=64, pattern=r"^[a-zA-Z0-9_.-]+$")
    password: SecretStr = Field(min_length=8, max_length=128)

    @field_validator("password")
    @classmethod
    def _password_policy(cls, value: SecretStr) -> SecretStr:
        validate_management_password(value.get_secret_value())
        return value

def mount(app, auth, db, require_schema):
    @app.get("/api/v1/setup/status")
    def setup_status():
        """Public first-boot status. No secrets, no credentials."""
        try:
            with db() as conn:
                require_schema(conn)
                return collect_status(conn, True)
        except Exception:
            return collect_status(None, False)

    @app.post("/api/v1/setup/bootstrap-admin", status_code=201)
    def setup_bootstrap_admin(body: SetupBootstrap, request: Request):
        """Create the first enabled admin only when none exists. Rate-limited."""
        try:
            username = validate_bootstrap_username(body.username)
        except ValueError:
            raise HTTPException(422, "Invalid username")
        password = body.password.get_secret_value()
        buckets = sorted([token_digest("global-login"), token_digest("setup-bootstrap")])
        with db() as conn:
            require_schema(conn)
            for bucket in buckets:
                row = conn.execute(
                    """INSERT INTO zradius_login_limits(bucket,attempts) VALUES (%s,1)
                    ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN zradius_login_limits.window_start<now()-interval '5 minutes' THEN 1 ELSE zradius_login_limits.attempts+1 END,
                    window_start=CASE WHEN zradius_login_limits.window_start<now()-interval '5 minutes' THEN now() ELSE zradius_login_limits.window_start END
                    RETURNING attempts""",
                    (bucket,),
                ).fetchone()
                if row["attempts"] > (50 if bucket == token_digest("global-login") else 5):
                    conn.commit()
                    raise HTTPException(429, "Too many bootstrap attempts")
            conn.execute("SELECT pg_advisory_xact_lock(7281192202)")
            if conn.execute("SELECT 1 FROM zradius_admin_users WHERE role='admin' AND enabled").fetchone():
                raise HTTPException(409, "Active administrator already exists; use IAM")
            try:
                digest = hash_password(password)
            except ValueError as exc:
                raise HTTPException(422, str(exc)) from exc
            conn.execute(
                "INSERT INTO zradius_admin_users(username,password_hash,role) VALUES (%s,%s,'admin')",
                (username, digest),
            )
            conn.execute(
                "INSERT INTO zradius_audit(action,subject,actor) VALUES ('setup.bootstrap_admin',%s,%s)",
                (username, username),
            )
        return {"status": "created", "username": username, "role": "admin", "next": "login"}

    @app.get("/api/v1/setup/checklist", dependencies=[Depends(auth)])
    def setup_checklist_api(principal=Depends(auth)):
        with db() as conn:
            require_schema(conn)
            status = collect_status(conn, True)
            return {"status": status, "steps": setup_checklist(conn, status), "actor": principal["username"]}
