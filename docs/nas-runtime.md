# NAS runtime and CoA

## Defaults

- RADIUS clients: **loopback only**
- `RADIUS_ENABLE_NAS=false`
- `COA_ENABLED=false`

## Enabling external NAS

1. Register NAS in management API/UI (secret sealed in DB)
2. Set in `.env`:

```env
RADIUS_ENABLE_NAS=true
RADIUS_BIND_IP=<trusted host address>
```

3. Firewall UDP 1812/1813 to trusted sources only
4. **Recreate** the radius container so entrypoint re-renders clients from DB snapshot

There is no hot reload. Message-Authenticator is required on Access-Request.

## NAS address: host or subnet

A NAS is registered by a host IP (`10.216.0.5`) or a CIDR network (`10.216.0.0/24`), so one entry
with one shared secret can cover a whole management subnet of routers.

- Canonical form is stored: host bits must be zero (`10.216.0.5/24` is rejected), `/32` and `/128` are stored as the bare host. `/0`, loopback, unspecified, multicast and link-local are rejected.
- The address is part of the secret's sealing context (`nas:<address>`); it cannot be edited — delete and re-register to change it.
- **Most specific match wins**, as in FreeRADIUS client selection: a request from `10.216.0.5` uses the `/32` entry if one exists, otherwise the narrowest matching network. All site SQL, accounting joins and CoA resolve the NAS with `zradius_nas_id(source)` (migration `0045_nas_cidr`), so grants, services and secrets of a narrower entry are never mixed with a wider one.
- Grants and services are per NAS entry: every router in a subnet entry shares them. Register a router separately (host or narrower subnet) when it needs different grants or its own secret.
- CoA/Disconnect is sent to the session's `NAS-IP-Address`, signed with the secret of the matching entry.
- RouterOS PPP generator: for a subnet NAS, pass `nas_source_ip` (the router's own address inside that subnet).
- NAS groups: a subnet NAS is a member of a group network only when the whole subnet lies inside it.

## CoA / Disconnect (RFC 5176)

```env
COA_ENABLED=true
COA_ALLOWED_NETWORKS=10.0.0.0/8,192.168.0.0/16
```

- Explicit CIDR allowlist only
- API sends only to registered NAS with open accounting context as coded
- UDP **3799** from Docker egress; MikroTik `/radius incoming set accept=yes port=3799`
- ACK does not close accounting rows

## Security

Do not expose NAS-enabled RADIUS to the Internet. Secrets in rendered client files are plaintext inside the container.
