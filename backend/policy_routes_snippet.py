class PolicyAttributeEntry(RadiusAttributeValidation):
    service:Literal["device-aaa","l2tp","pppoe","hotspot","dot1x","wpa-enterprise"]
    nas_id:int|None=Field(default=None,gt=0)
    priority:int=Field(default=100,ge=0,le=1000)
    enabled:bool=True
    runtime_apply:bool=False

class PolicyAttributesReplace(BaseModel):
    entries:list[PolicyAttributeEntry]=Field(max_length=100)
    expected_revision:int=Field(gt=0)
    confirm:bool=False
    model_config={"extra":"forbid"}

@app.get("/api/v1/identities/policy-catalog/{policy_id}/attributes")
def get_policy_attributes(policy_id:int,principal=Depends(auth)):
    personal_admin(principal)
    with db() as conn:
        conn.execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY")
        p=conn.execute("SELECT revision FROM zradius_policies WHERE id=%s",(policy_id,)).fetchone()
        if not p:
            raise HTTPException(404,"Policy not found")
        return {"revision":p["revision"],"items":conn.execute("SELECT * FROM zradius_policy_attributes WHERE policy_id=%s ORDER BY id",(policy_id,)).fetchall(),"runtime_enforced":False}

@app.put("/api/v1/identities/policy-catalog/{policy_id}/attributes")
def replace_policy_attributes(policy_id:int,body:PolicyAttributesReplace,principal=Depends(auth)):
    personal_admin(principal)
    if not body.confirm:
        raise HTTPException(422,"Confirmation required")
    from radius_attributes import validate
    with db() as conn:
        lock_reusable_policy(conn,policy_id,body.expected_revision)
        keys=set(); values=[]
        for e in body.entries:
            key=(e.service,e.nas_id,e.name,e.attribute_list)
            if key in keys:
                raise HTTPException(422,"Duplicate attribute scope")
            keys.add(key)
            try:
                v=validate(e.name,e.attribute_list,e.operator,e.value)
            except ValueError as exc:
                raise HTTPException(422,str(exc))
            if e.nas_id is not None and not conn.execute("SELECT 1 FROM zradius_nas_services WHERE nas_id=%s AND service_code=%s",(e.nas_id,e.service)).fetchone():
                raise HTTPException(409,"Service is not assigned to NAS")
            if e.runtime_apply and (e.service!="pppoe" or e.name not in ("Idle-Timeout","Session-Timeout") or e.attribute_list!="reply" or e.operator!=":="):
                raise HTTPException(422,"Runtime supports only PPPoE reply timeouts")
            values.append((policy_id,e.service,e.nas_id,e.name,e.attribute_list,e.operator,v["value"],e.priority,e.enabled,e.runtime_apply))
        conn.execute("DELETE FROM zradius_policy_attributes WHERE policy_id=%s",(policy_id,))
        if values:
            conn.executemany("INSERT INTO zradius_policy_attributes(policy_id,service,nas_id,name,attribute_list,operator,value,priority,enabled,runtime_apply) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)",values)
        bump_reusable_policy(conn,policy_id)
        audit(conn,"policy.attributes.replace",str(policy_id))
        return {"status":"replaced","count":len(values)}
