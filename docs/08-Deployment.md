# Deployment

### Local Development
```bash
# backend
npm run dev

# frontend
npm run dev
```

## Deployment Model
- Docker Compose
- Local / On-Premise

## Containers
- postgres
- ingest-service
- data-service
- frontend

## Basic Startup
docker compose up -d --build

## Database Requirements
- PostgreSQL database: `clickup_dashboard`
- Required schemas: `raw`, `core`
- SQL scripts (manual setup):
  - `database/init/001_init_schema.sql`
  - `database/migrations/001_create_tables.sql`
- Docker Compose will auto-run these scripts on first init when the DB is empty

## Prisma (Database Schema)
```bash
cd database/prisma
npm install
cp .env.example .env

# Create schema without migrations (development)
npm run db:push

# Or create a migration
npm run migrate
```

## Monitoring (Recommended)
- Logs per service
- Last sync timestamp
- API response time
