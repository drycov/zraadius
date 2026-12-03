"""Allow NAS endpoint as host or CIDR (management subnets)."""
from pathlib import Path
p = Path("main.py")
t = p.read_text()
if "def normalize_nas_endpoint" not in t:
    helper = '''
def normalize_nas_endpoint(value:str)->str:
    """Accept host IP or non-zero prefix CIDR; reject loopback/unspecified/multicast/link-local."""
    import ipaddress
    raw=(value or "").strip()
    try:
        if "/" in raw:
            network=ipaddress.ip_network(raw,strict=True)
            if network.prefixlen==0 or network.is_loopback or network.is_unspecified or network.is_multicast or network.is_link_local:
                raise ValueError
            return str(network)
        host=ipaddress.ip_address(raw)
        if host.is_loopback or host.is_unspecified or host.is_multicast or host.is_link_local:
            raise ValueError
        return str(host)
    except ValueError:
        raise HTTPException(422,"Use host IP or CIDR with nonzero prefix (e.g. 10.216.0.0/16)")
'''
    anchor = "class NAS(BaseModel):"
    if anchor not in t:
        raise SystemExit("NAS model missing")
    t = t.replace(anchor, helper + "\n" + anchor, 1)

i = t.find("class NAS(BaseModel):")
j = t.find("address: IPvAnyAddress", i if i >= 0 else 0)
if i >= 0 and j > 0 and j < i + 250:
    t = t[:j] + "address: str = Field(min_length=3,max_length=64)" + t[j + len("address: IPvAnyAddress"):]

old_create = """def create_nas(body: NAS):
    address=str(body.address)
    if body.address.is_loopback or body.address.is_unspecified or body.address.is_multicast or body.address.is_link_local:
        raise HTTPException(422,"Invalid NAS address")
    secret=body.secret.get_secret_value()"""
new_create = """def create_nas(body: NAS):
    address=normalize_nas_endpoint(body.address)
    secret=body.secret.get_secret_value()"""
if "normalize_nas_endpoint(body.address)" not in t:
    if old_create not in t:
        raise SystemExit("create_nas block not found")
    t = t.replace(old_create, new_create, 1)
p.write_text(t)
print("nas cidr inject ok")
