# Warehouse Management System

Spring Boot 4 backend (Java 25) + Next.js frontend + PostgreSQL.

The team shares one **Supabase** database with a full year of demo data (about 4,300 customer orders, 660 purchase orders, 200 products). A local Docker database is still available as an offline option.

## What you need

- JDK 25 (the project uses the Maven wrapper, so no separate Maven install)
- Node.js (for the frontend)
- Docker Desktop only if you want the optional local database

## First-time setup (shared Supabase database)

```bash
git clone https://github.com/tolgabyk/Warehouse-Management-System.git
cd Warehouse-Management-System

# 1. settings
cp .env.example .env
#    open .env: set DB_PASSWORD (ask the team) and JWT_SECRET (e.g. `openssl rand -base64 48`)

# 2. start the backend
./mvnw spring-boot:run

# 3. start the frontend (second terminal)
cd frontend
npm install
npm run dev
```

The API is on http://localhost:8080 and the app on http://localhost:3000.

The Supabase database already contains the tables and demo data. Do not run `schema.sql` or `seed.sql` against it, and announce any `ALTER TABLE` to the team first, because everyone shares the same data.

## Optional: local Docker database

Use this to work offline or to test destructive changes without touching the shared data. In `.env`, switch to the commented "Local Docker database" block, then:

```bash
docker compose up -d
#    first start creates all tables and loads the (smaller) demo data from seed.sql
./mvnw spring-boot:run
```

## How Docker and the database fit together

- `docker-compose.yml` starts one container, `wms-db` (PostgreSQL 17), and publishes it on **localhost:5433**.
- On the **first** start, when the data volume is empty, Postgres runs `database/schema.sql` (creates the 18 tables) and then `database/seed.sql` (demo products, suppliers, customers, orders and login accounts).
- Your data lives in the Docker volume `wms-data`. Stopping or restarting the container keeps it. The init scripts do **not** run again.
- The backend reads its connection from `.env` (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSLMODE`). Hibernate only validates the schema; it never changes it.
- To start from scratch with fresh demo data: `docker compose down -v && docker compose up -d`.
- To look inside: `docker exec -it wms-db psql -U postgres -d wms`.

## Demo logins

These work on both the Supabase and the local Docker database.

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
