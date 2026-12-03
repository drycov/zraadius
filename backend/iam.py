"""Management authentication, independent of RADIUS identities."""
import hashlib
import re
import secrets
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError, InvalidHashError

hasher=PasswordHasher(time_cost=3,memory_cost=65536,parallelism=2)
# fullmatch anchors the whole string; Latin letters and digits only, 8–128 chars.
MANAGEMENT_PASSWORD_RE=re.compile(r"^[A-Za-z0-9]{8,128}$")
def validate_management_password(password):
    """Console password policy: 8-128 characters, Latin letters and digits only."""
    if not MANAGEMENT_PASSWORD_RE.fullmatch(password or ""):
        raise ValueError(
            "Password must contain 8–128 characters: Latin letters A–Z, a–z and digits 0–9 only (no spaces or special characters)"
        )
    return password
def hash_password(password):
    validate_management_password(password)
    return hasher.hash(password)
def verify_password(encoded,password):
    try:
        return hasher.verify(encoded,password)
    except (VerificationError,InvalidHashError):
        return False
def token_digest(token):
    return hashlib.sha256(token.encode()).hexdigest()
def new_token():
    token=secrets.token_urlsafe(32)
    return token,token_digest(token)
# Explicit resource/action allowlist; unknown endpoints deny non-admin roles.
READ_RESOURCES=frozenset({"identities","dashboard","users","groups","nas","accounting","coa","services","dictionaries","audit","ipoe","ipam","hotspot","device-aaa","ppp","eap","pki","proxy"})
def permission(method,path):
    parts=path.strip("/").split("/")
    if len(parts)<3 or parts[:2]!=["api","v1"]:
        return None
    resource=parts[2]
    if method=="GET" and resource in READ_RESOURCES:
        return resource+":read"
    if method=="POST" and len(parts)==5 and resource=="sessions" and parts[3].isdigit() and parts[4] in ("disconnect","rate"):
        return "sessions:"+parts[4]
    if method=="POST" and len(parts)==6 and resource=="ppp" and parts[3]=="sessions" and parts[4].isdigit() and parts[5]=="disconnect":
        return "sessions:disconnect"
    return None
def permitted(role,method,path):
    if role=="admin":
        return True
    code=permission(method,path)
    if role not in ("operator","auditor") or code is None:
        return False
    return code.endswith(":read") or (role=="operator" and code in ("sessions:disconnect","sessions:rate"))
