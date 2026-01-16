# System Architecture

## High-level Architecture

                 (1) Refresh ทุก 1 ชม.
ClickUp API  <-----------------------------  Ingest_Service
   |                                             |
   | (Pull: Tasks/Lists/Spaces/Teams)            | (Normalize + Upsert)
   v                                             v
+---------------------------------------------------------------+
|                 PostgreSQL (Docker)                           |
|  - raw_clickup_* (เก็บดิบ)  - mart_* (ข้อมูล clean สำหรับ BI) |
+---------------------------------------------------------------+
                          ^
                          | (Query/Read only)
                          |
                    Data_Service  <------->  Frontend Dashboard
                    (API ชั้นกลาง)          (Web UI)


## Key Principles
- Microservice-based
- Separation of Read / Write
- Secure Token Handling
- Scalable & Observable

## Service Responsibilities
1) Ingest_Service Node.js + TypeScript
หน้าที่หลัก
- เรียก ClickUp API ด้วย Token
- Refresh / Sync ทุก 1 ชั่วโมง
- แปลง + Normalize + Upsert ลง Postgres
สิ่งที่แนะนำให้ทำ
- เก็บทั้ง Raw และ Normalized
- ทำ Idempotent Upsert (รันซ้ำไม่พัง)
- เก็บ last_synced_at, cursor/page, rate_limit_state

2) PostgreSQL (Docker)
2 ชั้นข้อมูล
- Raw Layer: เก็บ payload ดิบจาก ClickUp (audit/debug)
- Clean/Mart Layer: ตารางที่พร้อมใช้กับ Dashboard (เร็ว + stable)

3) Data_Service (Port 7002): Node.js + TypeScript
หน้าที่หลัก
- เป็น API ชั้นกลางระหว่าง Frontend กับ DB
- Query จาก mart/clean tables
- ทำ “Data Cleaning/Transform” เฉพาะที่จำเป็นต่อการแสดงผล
- ส่ง JSON ที่พร้อม render ให้ Frontend
หลักการ
- Read-only ต่อ DB (ลดความเสี่ยง)
- มี Cache ได้ (เช่น 1–5 นาที) เพื่อ performance

4) Frontend Dashboard (Port 7000): React + TypeScript + Vite
หน้าที่หลัก
- แสดงผล Dashboard
- เรียก Data_Service API เท่านั้น (ไม่คุยกับ DB ตรง)
- ใช้ Global Filters (เช่น date range, project, assignee, work type)

## Data Flow (ตาม Step ของคุณ)
Flow A: User เปิด Dashboard
1. User เปิด Dashboard
2. Frontend → Data_Service_API
3. Data_Service
    - Query จาก Postgres (mart/clean)
    - Transform/Clean (เช่น status mapping, SLA overdue, aggregation)
    - ส่งผลกลับเป็น JSON ให้ Frontend render

Flow B: Background Sync (ทุก 1 ชั่วโมง)
4. Ingest_Service
    - เรียก ClickUp API ด้วย Token
    - ดึงข้อมูลล่าสุด (incremental ถ้าได้)
    - Upsert ลง Postgres

## Recommended API Contracts (ตัวอย่าง)
Data_Service
    - GET /health
    - GET /dashboards/executive-pulse?from=...&to=...&team=...
    - GET /dashboards/mandays?...
    - GET /dashboards/progress-tasks?...
    - GET /dashboards/cost-roi?...

## Recommended Database Layers (แนวคิด)
- raw.clickup_tasks (jsonb, fetched_at)
- raw.clickup_lists
- core.tasks (normalized columns)
- mart.dashboard_executive_pulse_daily
- mart.dashboard_workload_by_assignee
- mart.dashboard_overdue_by_assignee
(mart จะช่วยให้ query หน้า dashboard เร็วมาก และไม่ต้องคำนวณซ้ำทุกครั้ง)

## Reliability & Security (ควรมีตั้งแต่แรก)
- Token เก็บใน ENV / Secret เท่านั้น (ไม่ลง DB)
- Ingest มี retry/backoff + handle rate limit
- Logging + Metrics (sync duration, rows upserted, last success)
- Data_Service ทำ RBAC ได้ในอนาคต (ถ้าต้องล็อกอิน)

## Project Root Structure
CLICKUP_DASHBOARD_R2/
│
├── docs/
│   ├── 00-Docs-Index.md
│   ├── 01-Overview.md
│   ├── 02-Architecture.md
│   ├── 03-Backend-Services.md
│   ├── 04-API.md
│   ├── 05-Frontend.md
│   ├── 06-Environment-Config.md
│   ├── 07-Security.md
│   └── 08-Deployment.md
│
├── frontend/
│   ├── public/
│   │   └── index.html
│   │
│   ├── src/
│   │   ├── api/
│   │   │   ├── client.ts          # Axios / fetch wrapper
│   │   │   └── dashboard.api.ts   # Call Data_Service
│   │   │
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   ├── Topbar.tsx
│   │   │   │   └── PageLayout.tsx
│   │   │   │
│   │   │   ├── charts/
│   │   │   │   ├── StackedBar.tsx
│   │   │   │   ├── BarChart.tsx
│   │   │   │   └── KPIStatCard.tsx
│   │   │   │
│   │   │   └── tables/
│   │   │       └── TaskTable.tsx
│   │   │
│   │   ├── pages/
│   │   │   ├── ExecutivePulse.tsx
│   │   │   ├── ExecutionDelivery.tsx
│   │   │   ├── Mandays.tsx
│   │   │   └── CostROI.tsx
│   │   │
│   │   ├── hooks/
│   │   │   └── useDashboardData.ts
│   │   │
│   │   ├── types/
│   │   │   └── dashboard.ts
│   │   │
│   │   ├── utils/
│   │   │   └── formatters.ts
│   │   │
│   │   ├── App.tsx
│   │   └── main.tsx
│   │
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── services/
│   ├── ingest_service/
│   │   ├── src/
│   │   │   ├── clients/
│   │   │   │   └── clickup.client.ts
│   │   │   │
│   │   │   ├── jobs/
│   │   │   │   └── sync-clickup.job.ts
│   │   │   │
│   │   │   ├── services/
│   │   │   │   └── ingest.service.ts
│   │   │   │
│   │   │   ├── db/
│   │   │   │   └── repository.ts
│   │   │   │
│   │   │   ├── config/
│   │   │   │   └── env.ts
│   │   │   │
│   │   │   ├── index.ts
│   │   │   └── scheduler.ts
│   │   │
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── .env.example
│   │
│   ├── data-service/
│   │   ├── src/
│   │   │   ├── controllers/
│   │   │   │   └── dashboard.controller.ts
│   │   │   │
│   │   │   ├── routes/
│   │   │   │   └── dashboard.routes.ts
│   │   │   │
│   │   │   ├── services/
│   │   │   │   └── dashboard.service.ts
│   │   │   │
│   │   │   ├── db/
│   │   │   │   └── query.ts
│   │   │   │
│   │   │   ├── config/
│   │   │   │   └── env.ts
│   │   │   │
│   │   │   ├── app.ts
│   │   │   └── server.ts
│   │   │
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── .env.example
│
├── database/
│   ├── init/
│   │   └── 001_init_schema.sql
│   │
│   └── migrations/
│       └── 001_create_tables.sql
│
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
