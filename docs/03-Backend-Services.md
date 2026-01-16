# Backend Services

## 1. Ingest_Service

### Responsibility
- Fetch data from ClickUp API
- Refresh every 1 day
- Normalize & upsert into database

### Key Features
- Token-based authentication
- Retry & rate-limit handling
- Incremental sync

### Implementation Notes
- Fetches both folderless lists and lists inside folders within the Space ID
- Upserts raw payloads to `raw.clickup_lists` / `raw.clickup_tasks`
- Normalizes tasks into `core.tasks` with work type + list name parsing
- Stores last sync metadata in `core.sync_state`

---

## 2. Data_Service

### Responsibility
- Serve clean data to Frontend
- Query from mart / clean tables
- No direct write to database

### Design
- Read-only DB access
- Stateless service
- Optional caching layer

### Implementation Notes
- Exposes `/dashboards/*` endpoints and `/health`
- Shares a single response shape consumed by the frontend dashboard
