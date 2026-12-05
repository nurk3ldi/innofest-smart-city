# Snappo на VPS (nginx + Docker)

Основной хостинг — Railway. Эта папка — готовая альтернатива на своём сервере (Ubuntu 22.04/24.04), если потребуется уйти с Railway или развернуть в инфраструктуре акимата.

```
Интернет ──► nginx :443 (TLS Let's Encrypt, HTTP/2, gzip, rate limit, кэш статики)
                │
                └──► 127.0.0.1:8000  app (Docker: FastAPI + собранный web)
                                         │
                                         └──► db (Docker: PostgreSQL 16, volume pgdata)
                     bot (Docker, профиль "bot") ──► app:8000
```

| Файл | Назначение |
|---|---|
| `docker-compose.yml` | `db` (PostgreSQL 16 + healthcheck), `app` (корневой `Dockerfile`, порт только на 127.0.0.1), `bot` (профиль `bot`) |
| `nginx/snappo.conf` | HTTP → HTTPS, ACME webroot, TLS 1.2/1.3, лимиты: вход 10 запр./мин, API 20 запр./с, таймаут 120 с для запросов с ИИ, загрузка до 60 MB, кэш `/assets` и `/api/v1/media` |
| `setup.sh` | Первичная установка: Docker, nginx, certbot, ufw (22/80/443), запуск контейнеров, сертификат, автообновление сертификата |
| `update.sh` | `git pull` → пересборка → проверка `/api/health` |
| `backup.sh` | `pg_dump` в `backups/`, хранение 14 дней (для cron) |

## Установка

```bash
git clone https://github.com/nurk3ldi/innofest-smart-city.git /opt/snappo
cd /opt/snappo/deploy/vps
cp .env.example .env          # POSTGRES_PASSWORD, ANTHROPIC_API_KEY, DEMO_PASSWORD, CORS_ORIGINS, EMAIL_*
sudo ./setup.sh snappo.example.kz admin@example.kz
```

DNS-запись `A` домена должна указывать на IP сервера до запуска `setup.sh`.

Бот (опционально): `cp .env.bot.example .env.bot`, затем `docker compose --profile bot up -d`.

## Обслуживание

```bash
./update.sh                                         # обновление
docker compose logs -f app                          # логи
echo "0 3 * * * /opt/snappo/deploy/vps/backup.sh" | crontab -   # ежедневный бэкап
```

`uvicorn` запускается с `--proxy-headers`, поэтому за nginx корректно работают `X-Forwarded-Proto` (флаг `Secure` у cookie, HSTS) и реальный IP клиента.
