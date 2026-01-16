# ClickUp Dashboard

Microservice dashboard for ingesting ClickUp data and serving a frontend UI.

## Quick Start (Docker)
1) Copy env files
   - `cp env.example .env`
   - `cp frontend/env.example frontend/.env`
2) Update values in `.env` and `frontend/.env`
3) Build and run
   - `docker compose up -d --build`

## Services
- Frontend: `http://<server-ip>:7000`
- API: `http://<server-ip>:7103`
- PgAdmin: `http://<server-ip>:5052`

## Docs
See `docs/00-Docs-Index.md`

## Notes
- Do not commit `.env` files; use the example files instead.
