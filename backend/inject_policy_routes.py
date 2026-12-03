from pathlib import Path
p = Path("main.py")
t = p.read_text()
old = """@app.get("/api/v1/dictionaries", dependencies=[Depends(auth)])
def dictionaries():
    return [
        {"name":"Mikrotik-Rate-Limit","vendor":14988,"type":"string","list":"reply"},
        {"name":"Framed-Pool","vendor":0,"type":"string","list":"reply"},
        {"name":"Acct-Interim-Interval","vendor":0,"type":"integer","list":"reply"},
        {"name":"Idle-Timeout","vendor":0,"type":"integer","list":"reply"},
        {"name":"Simultaneous-Use","vendor":0,"type":"integer","list":"control"}
    ]
"""
new = """@app.get("/api/v1/dictionaries", dependencies=[Depends(auth)])
def dictionaries():
    from radius_attributes import catalog
    return catalog()

class RadiusAttributeValidation(BaseModel):
    name:str=Field(min_length=1,max_length=64)
    attribute_list:Literal["check","control","reply"]
    operator:str=Field(min_length=1,max_length=2)
    value:str=Field(min_length=1,max_length=253)
    model_config={"extra":"forbid"}

@app.post("/api/v1/dictionaries/validate")
def validate_radius_attribute(body:RadiusAttributeValidation,principal=Depends(auth)):
    personal_admin(principal)
    from radius_attributes import validate
    try:
        return validate(body.name,body.attribute_list,body.operator,body.value)
    except ValueError as exc:
        raise HTTPException(422,str(exc))
"""
if "from radius_attributes import catalog" not in t:
    if old not in t:
        raise SystemExit("dictionaries block not found")
    t = t.replace(old, new, 1)
old_lock = """def assign_group(username: str, group: str):
    with db() as conn:
        if not conn.execute("SELECT 1 FROM radcheck WHERE username=%s",(username,)).fetchone() or not conn.execute("SELECT 1 FROM zradius_groups WHERE name=%s",(group,)).fetchone():
"""
new_lock = """def assign_group(username: str, group: str):
    with db() as conn:
        lock_user(conn,username)
        if not conn.execute("SELECT 1 FROM radcheck WHERE username=%s",(username,)).fetchone() or not conn.execute("SELECT 1 FROM zradius_groups WHERE name=%s",(group,)).fetchone():
"""
if "lock_user(conn,username)" not in t[t.find("def assign_group"):t.find("def assign_group")+300]:
    if old_lock not in t:
        raise SystemExit("assign_group block not found")
    t = t.replace(old_lock, new_lock, 1)
if "class PolicyAttributeEntry" not in t:
    snippet = Path("policy_routes_snippet.py").read_text()
    if not t.endswith("\n"):
        t += "\n"
    t += snippet
    if not t.endswith("\n"):
        t += "\n"
p.write_text(t)
print("policy inject ok")
