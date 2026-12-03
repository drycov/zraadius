# Мастер настройки системы

Пошаговый first-boot контур management plane. **Не** включает автоматическое применение клиентов FreeRADIUS и не меняет runtime без флагов в `.env`.

## Публичные эндпоинты

| Метод | Путь | Назначение |
|-------|------|------------|
| `GET` | `/api/v1/setup/status` | Статус схемы, admin, NAS, сервисов, env-флагов (без секретов) |
| `POST` | `/api/v1/setup/bootstrap-admin` | Создание **первого** enabled admin, только если admin ещё нет |

Ограничения bootstrap:

- username: `[a-zA-Z0-9_.-]{1,64}`
- password: 8–128 символов, только `A–Z a–z 0–9`, без спецсимволов (Argon2id)
- advisory lock `7281192202` (тот же, что у `bootstrap_admin.py`)
- rate limit через `zradius_login_limits` (bucket `setup-bootstrap`)
- при существующем admin → `409`

## После входа

| Метод | Путь | Роль |
|-------|------|------|
| `GET` | `/api/v1/setup/checklist` | Любая авторизованная; чеклист шагов |

UI: раздел **Мастер настройки** (`#/setup`). До первого admin экран логина заменяется формой bootstrap.

## Шаги мастера

1. Обзор статуса и чеклиста  
2. Первый NAS (IP, shortname, secret ≥32 alphanumeric)  
3. Назначение сервисов NAS (`PUT /api/v1/nas/{id}/services`)  
4. Просмотр runtime-флагов (`RADIUS_ENABLE_NAS`, bind, CoA)  
5. Ссылки на users / services / overview  

`setup_complete` = schema ready ∧ admin ∧ ≥1 NAS ∧ ≥1 NAS с сервисами.

## CLI-эквивалент

```bash
docker compose exec api python bootstrap_admin.py
```

Мастер и CLI взаимоисключающие по факту «уже есть admin».

## Безопасность

- Публичный status не отдаёт секреты и хэши.
- Bootstrap отключается сам после появления admin.
- Применение NAS в FreeRADIUS по-прежнему только при `RADIUS_ENABLE_NAS=true` и recreate `radius`.
