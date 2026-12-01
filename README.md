# Warehouse Management System

Spring Boot 4 backend (Java 25) + PostgreSQL. The database runs in Docker, so nobody has to install or configure Postgres by hand.

## What you need

- Docker Desktop (running)
- JDK 25 (the project uses the Maven wrapper, so no separate Maven install)

## First-time setup

```bash
git clone https://github.com/tolgabyk/Warehouse-Management-System.git
cd Warehouse-Management-System

# 1. settings (defaults already match docker-compose.yml)
cp .env.example .env
#    open .env and replace JWT_SECRET (e.g. `openssl rand -base64 48`)

# 2. start the database
docker compose up -d
#    first start creates all tables and loads demo data (takes a few seconds)

# 3. start the backend
./mvnw spring-boot:run
```

The API is now on http://localhost:8080.

## How Docker and the database fit together

- `docker-compose.yml` starts one container, `wms-db` (PostgreSQL 17), and publishes it on **localhost:5433**.
- On the **first** start, when the data volume is empty, Postgres runs `database/schema.sql` (creates the 18 tables) and then `database/seed.sql` (demo products, suppliers, customers, orders and login accounts).
- Your data lives in the Docker volume `wms-data`. Stopping or restarting the container keeps it. The init scripts do **not** run again.
- The backend reads its connection from `.env` (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSLMODE`). Hibernate only validates the schema; it never changes it.
- To start from scratch with fresh demo data: `docker compose down -v && docker compose up -d`.
- To look inside: `docker exec -it wms-db psql -U postgres -d wms`.

## Demo logins

| Email | Password | Role |
|---|---|---|
| admin@wms.local | Admin123! | ADMIN |
| manager@wms.local | Manager123! | MANAGER |
| worker01@wms.local … worker10@wms.local | Worker123! | OPERATOR |

Demo accounts only. Managers and admins can create, confirm and cancel orders and edit master data. Operators can pick, pack, receive and count stock.

## Changing the database structure

Edit `database/schema.sql` (and `seed.sql` if the demo data needs the new column), then run `docker compose down -v && docker compose up -d`. If you already have data you care about, write the `ALTER TABLE` by hand instead and tell the team.

## Troubleshooting

- **Port already in use**: change `DB_PORT` in `.env` (for example to 5434) and run `docker compose up -d` again.
- **`password authentication failed`**: you changed `DB_PASSWORD` after the first start. Either put the old password back or run `docker compose down -v && docker compose up -d`.
- **Backend says it cannot connect**: check `docker compose ps` shows `wms-db` as healthy.
