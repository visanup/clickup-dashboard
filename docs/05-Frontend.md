# Frontend Dashboard

## Technology
- React + TypeScript
- Chart Library (Recharts / Chart.js)
- REST API integration
- Data refresh cadence: daily (ingest_service)

### รูปแบบโครงสร้างข้อมูล
## รูปแบบโครงสร้าง Folders Name แบ่งตาม Work Type เป็น 5
    1. AU = Automation
    2. AI = AI
    3. AUI = AI + Automation
    4. App = Application
    5. Other_Service = Other_Service

## รูปแบบโครงสร้าง List Name มีโครงสร้างชื่อดังนี้
    Example 1
        BSC-All-001-ThemoSense-BSC
    1. BSC    #Business Name  
    2. All    #Department 
    3. 001    #Running
    4. ThemoSense    #Project Name
    5. BSC    #Customer Name

    Example 2
        BTG-PD-001-Safety Detection-Agro
    1. BTG    #Business Name
    2. PD    #Department
    3. 001    #Running
    4. Safety Detection    #Project Name
    5. Agro    #Customer Name

    Example 3
        BP-QM-003-SPC Batching Data-AHB
    1. BP    #Business Name
    2. QM    #Department
    3. 003    #Running
    4. SPC Batching Data    #Project Name
    5. AHB    #Customer Name

## รูปแบบโครงสร้าง Task คือ Drop list 3 Level
    - Level 1 คือ Phase / Stage    #ภาพใหญ่ของโครงการ (ใช้กำหนด Roadmap)
    - Level 2 คือ Workstream / Epic    #กลุ่มงานหลักที่ต้องส่งมอบผลลัพธ์
    - Level 3 คือ Task / Activity    # งานที่ “ลงมือทำจริง” และ Assign ให้คนทำได้

## รูปแบบ Team Assignee จะมีอยู่ 4 คน (ปัจจุบัน)
    - AmnadTaowsoam
    - voravitc
    - visanup
    - Unassignee

## Governance & RACI
Stage	Responsible (R)	Accountable (A)	Consulted (C)	Informed (I)
G1: Intake & Clarify	AI-BA	AI-Lead	BU Expert	BU Head
G2: Discovery	AI-BA	AI-Lead	Finance/Strategy, BU Expert	BU Sponsor
G3: Solution Design	AI-Dev	AI-Lead	AI-BA, BU Expert	BU Head
G4: PoC	AI-Dev	AI-Lead	AI-BA, BU Expert	BU Head
G5: Prototype	AI-Dev	AI-Lead	AI-BA, BU Expert	BU Head
G6: Committee	AI-Lead	BU Sponsor	IT Liaison, Finance	All
Project Charter	BU Owner	BU Sponsor	GTD, AI-Lead, BU Expert	All
GP1: Design Production	AI-Dev	AI-Lead	AI-BA, BU Expert	All
GP2: Procurement	BU Owner	AI-Lead	AI-BA, BU Expert	All
GP3: Assemble & Dev	AI-Dev	AI-Lead	GTD, AI-BA, BU Expert	All
GP4: FAT & Testing	AI-Dev	AI-Lead	GTD, AI-BA, BU Expert	All
GP5: Installation & Testing	AI-Dev	AI-Lead	GTD, AI-BA, BU Expert	All
GP6: UAT & User Training	AI-BA	AI-Lead	GTD, AI-BA, BU Expert	All
GP7: Production Golive	AI-BA	AI-Lead	GTD, AI-BA, BU Expert	All

---------------------------------------------------

## Project Root Structure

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
│   │   │   ├── Executive_Pulse.tsx
│   │   │   ├── Execution_&_Delivery.tsx
│   │   │   ├── Mandays_&_Capacity.tsx
│   │   │   ├── Cost_&_ROI.tsx
│   │   │   ├── Risk & Dependency
│   │   │   ├── Portfolio & Strategy
│   │   │   └── Knowledge Hub (Optional)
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

-------------------------------------------------

### Side Bar คือ Menu ดูแต่ละ Dashboard
📊 Executive Pulse
⚙️ Execution & Delivery
👥 Mandays & Capacity
💰 Cost & ROI
⚠️ Risk & Dependency
🗺️ Portfolio & Strategy
📚 Knowledge Hub (Optional)

Side Bar Behavior (Coming Soon)
- Reports: Cost & ROI, Risk & Dependency, Portfolio & Strategy, Knowledge Hub
- Cursor changes to not-allowed on hover
- Click shows alert "Report is Coming Soon." and logs console error with same message
- Navigation is blocked (stay on current report)

-------------------------------------------------

## รูปแบบ 📊 Executive Pulse ที่ต้องการ
🧱 โครงสร้าง Dashboard (Recommended Layout)
## 0️⃣ Global Filter Bar – Executive Control Layer

### Purpose
Provide a **single, unified executive control layer** for filtering the entire Pulseboard.
This filter bar must feel lightweight, intentional, and visually premium.

All dashboard zones MUST consume this shared filter state.

---

### Placement
- Positioned directly **below the dashboard title**
- Full-width container
- Visually separated from content zones
- Sticky on scroll (always visible at top)
- No filters are allowed inside individual zones

---

## Layout Design (Premium Standard)

### Row 1 – Primary Controls (Always Visible)
Used for **90% of interactions**

| Group | Filters |
|-----|--------|
| TIME | Date Range |
| SCOPE | Work Type · Business Name |
| PEOPLE | Assignee |
| STATE | Status |

- Single horizontal row
- No wrapping on desktop
- Compact spacing
- Visually dominant row

---

### Row 2 – Advanced Controls (Secondary)
Used for **structural drill-down only**

| Group | Filters |
|-----|--------|
| STRUCTURE | Phase / Workstream · Project Name |

- May wrap to multiple lines
- Reduced visual weight
- Clearly separated by subtle divider

---

## Filter Specifications

### 📅 TIME – Date Range (Primary)
- Style: range scale (between)
- Range: 0–365 days ago (auto-extends when default start date exceeds 365)
- Default: 01/10/2025 → Today
- Period Dropdown: Year · Month · Week (separate control)
- UI: Power BI-style date range slicer (From/To boxes + slider)
- Logic:
  - Match if any of Due Date / Created Date / Start Date is within range

---

### 🧱 SCOPE – Work Type (Primary)
- Style: dropdown multi-select + Select All
- Default: Select All
- Values:
  - AU · AI · AUI · App · Other_Service

---

### 🏢 SCOPE – Business Name (Primary)
- Style: dropdown multi-select + Select All
- Default: Select All
- Values:
  - BP · BSC · BTG · CUS (extendable)

---

### 🧾 STRUCTURE – Project Name (Secondary)
- Style: dropdown multi-select + Select All
- Default: Select All
- Values:
  - Project Name (derived from `projectName`, fallback to list name/code)

---

### 👤 PEOPLE – Assignee (Primary)
- Style: dropdown multi-select + Select All
- Default: Select All
- Values:
  - AmnadTaowsoam
  - voravitc
  - visanup
  - Unassigned

---

### 🔄 STATE – Status (Primary)
- Style: dropdown multi-select + Select All
- Visual Grouping:
  - Not Started → TO DO
  - Active → PLANNING · ON HOLD · IN PROGRESS · AT RISK · UPDATE REQUIRED
  - Done → COMPLETE
  - Closed → CANCELLED
- Default:
  - Active + Done

---

### 🧩 STRUCTURE – Phase / Workstream (Secondary)
- Style: dropdown multi-select + Select All
- Default: Select All
- Phase Values:
  - PoC = G1 – G6
  - Production = GP1 – GP7
  - 
- Workstream:
  - Optional dropdown or pill
- Rule:
  - Hidden behind Row 2 visual hierarchy
  - Must not visually compete with Row 1

---

## Global Behavior Rules
- All dashboard cards MUST respect Global Filter Bar
- No card may introduce local filters
- Filter state persists across dashboard interactions
- Filter interaction must not trigger full-page reload
- Select All button toggles: first click selects all, next click clears all

---

## Visual & UX Rules (Executive SaaS Grade)

- Container:
  - Soft neutral background (lighter than content cards)
  - Rounded corners (12–16px)
- Pills:
  - Height: 28–32px
  - Rounded (20–24px)
  - Inactive: outline / soft fill
  - Active: filled with primary color
- Typography:
  - Group labels: small caps or muted uppercase
- Spacing:
  - Horizontal rhythm > vertical density
  - Avoid visual clutter


1️⃣ Header Zone – Executive Snapshot
Purpose
Provide an executive-level snapshot of current task execution health.
Layout
1 Row
3 KPI Cards (equal width)

KPI Cards
Card 1: Open Tasks
Status NOT IN ["COMPLETE", "CANCELLED"]

Card 2: Overdue Tasks
Due Date < Today
Status NOT IN ["COMPLETE", "CANCELLED"]

Card 3: Total Tasks
All tasks
Data Scope
Source: data-service API `/dashboards/executive-pulse` (reads from Postgres `clickup_dashboard`)
Scope:
All Lists (Projects)
Must respect:
Global Date Range
Work Type
Business Name
Assignee
Status
UI Rules
No charts
No icons
Large numeric value
Equal spacing

2️⃣ Task Execution Zone – Operational View
Purpose
Provide clear visibility into execution workload, bottlenecks, and planned effort hours using the Time Estimate field.
This zone is intended for team leads and delivery managers.

📐 Layout Specification
- Grid layout: 2 Columns × 2 Rows
- Each card uses:
  - rounded-2xl
  - border border-slate-200
  - bg-white
  - p-5
  - shadow-sm
- Section title aligned left, metric legend aligned right

UI Notes
- Card header uses left title + right legend (same row)
- Table columns (left → right):
  - Assignee
  - Total Est. (hrs)
  - Avg Est / Task (hrs)
  - Avg Hrs / Workday (Mon-Fri)
  - Tasks

2.1 WorkTime by Status × Assignee
Chart Type
- Stacked Bar Chart
Axes
- X-axis: Assignee
- Y-axis: Task Count
Stack Groups (Status Normalization)
Map raw task statuses into the following logical groups:
- Not Started
  - TO DO
- Active
  - PLANNING
  - IN PROGRESS
  - AT RISK
  - UPDATE REQUIRED
- Done
  - COMPLETE
- Cancelled
  - CANCELLED
  - ON HOLD
Data Rules
- Task set follows Global Filters
- Count all tasks, regardless of Time Estimate presence
- Status mapping must be done at data-transform layer (not UI)
Purpose
Visualize execution distribution by assignee, and distinguish between idle, active, and completed work.

2.2 Bottleneck Status
Chart Type
- Bar Chart
Axes
- X-axis: Status
- Y-axis: Task Count
Status Inclusion Rules
- INCLUDE:
  - PLANNING
  - IN PROGRESS
  - AT RISK
  - UPDATE REQUIRED
  - TO DO
- EXCLUDE:
  - COMPLETE
  - CANCELLED
  - ON HOLD
Purpose
Identify workflow bottlenecks caused by tasks that are active, stalled, or waiting.
This chart must clearly highlight statuses with abnormal accumulation.

2.3 WorkTime by Assignee (Time Estimate–Driven)
Type
- Data Table
Rows
- Assignee
Metrics (Columns)
1. Total Estimated Time (hrs)
  - Sum of Time Estimate
  - Converted and normalized to hours
2. Average Estimated Time per Task (hrs)
  - Average of Time Estimate
  - Use only tasks that have Time Estimate
3. Average Hours per Workday (Mon–Fri)
  - Total Estimated Time ÷ Number of working days
  - Working days:
    - Monday–Friday
    - Derived from selected Date Range
    - Exclude weekends
4. Task Count
  - Count of all tasks (with or without Time Estimate)

⏱ Time Estimate Handling Rules (CRITICAL)
- Supported input formats:
  - Native ClickUp Time Estimate (milliseconds)
  - Manual hour input (normalized to hours)
- Conversion rule:
  - 1 hour = 3,600,000 ms
- Tasks without Time Estimate:
  - EXCLUDED from:
    - Total Estimated Time
    - Average Estimated Time
    - Average Hours per Workday
  - INCLUDED in:
    - Task Count
- If an assignee has:
  - 0 tasks with Time Estimate
  - Display – (dash) for all time-based metrics

Filtering Rules
- Table respects Global Filters only
- DO NOT exclude any status at table level
- Time-based metrics are calculated after filtering

Example (for validation)
- Task:
  - Due Date: 2026-01-05
  - Assignee: visanup
  - Time Estimate: 7 hours
→ Output:
- Total Estimated Time = 7.0 hrs
- Task Count = 1
- Average Estimated Time = 7.0 hrs

Purpose
Provide executives and team leads with a clear, quantitative view of planned workload, not just task volume.
This table answers:
- “Who is overloaded?”
- “How many hours are we committing?”
- “Is the workload balanced per workday?”

3️⃣ Portfolio Zone – By Project
Concept

1 List = 1 Project Name
Required Project-Level Fields
Work Type
Business Name
Project Name
(Optional) Customer Name

Cards
4.1 Project Portfolio Table
Grouped by Project Name
Metrics:
% Done
In Progress
Blocked
Overdue

Portfolio Ordering & Pagination
- Paginate all 3 cards together: 5 projects per page
- Bottom pagination bar shows record range, total records, and prev/next controls
- Highlight projects pinned to top (in order):
  - FarmIQ
  - Microplate AI System
  - Oocyst
  - Histopath
- Highlighted projects show a gold star
- Remaining projects sorted by Total Est. (hrs) desc

4.2 Progress by Project
Bar Chart
Order follows Portfolio Ordering & Pagination
Label: Project Name + Project Code
4.3 Bottleneck by Project
Stacked Bar
X-axis: Project
Stack: Status
Order follows Portfolio Ordering & Pagination
Label: Project Name + Project Code

Rules
Must respect Global Filters
Portfolio metrics roll up from Tasks
🎨 Visual Style Guide
(unchanged – applies globally)


---

## ✅ ผลลัพธ์หลังแก้ไฟล์นี้
- Filter ชุดเดียว คุมทั้ง Dashboard
- Codex เข้าใจว่า:
  - Filter อยู่บนสุด
  - ไม่มี Filter แยกตาม Zone
- ลด Bug เรื่อง “ตัวเลขไม่ตรงกัน”
- Dashboard ดู **Enterprise / Premium** ขึ้นทันที

---

ถ้าคุณต้องการ  
👉 ผมสามารถเขียน **Prompt สำหรับ Codex โดยตรง** (1 prompt = generate dashboard ทั้งหน้า)  
หรือแยกเป็น
- Prompt: Global Filter
- Prompt: Header Zone
- Prompt: Phase Zone

บอกผมได้เลยครับว่าคุณจะให้ Codex เขียนด้วย **ภาษา/Framework อะไร** (ClickUp Dashboard / React / Internal Tool)


----------------------------------


## รูปแบบ ⚙️ Execution & Delivery ที่ต้องการ
🧱 Overall Layout (โครงสร้างหน้า)
┌──────────────────────────────────────────────┐
│ Global Filters (Sticky Top Bar)               │
├──────────────────────────────────────────────┤
│ KPI Summary Strip                             │
├──────────────────────────────────────────────┤
│ Workload & Bottleneck Zone (2 Columns)        │
├──────────────────────────────────────────────┤
│ Task Aging & Execution Detail                 │
└──────────────────────────────────────────────┘
1️⃣ Global Filter Bar (Sticky – ใช้ร่วมทั้งหน้า)
ตำแหน่ง: ด้านบนสุด (fixed / sticky)

Filter ที่ควรมี
- Date Range
- Project Name
- Assignee
- Work Type (AI / Automation / AUI / App)
- Status (Multi-select)

Design
- Background: White / Very light gray
- Filter เป็น Pill / Dropdown
- มี Reset Filters
- Default Date Range: 01/10/2025 → Today
- Select All toggles (click again clears all)
- Work Type filters Project Name options
- Default Status: Active only

📌 Rule:
❌ ไม่มี filter ซ่อนในแต่ละ chart
✅ ทุก chart ต้อง respond ต่อ filter ชุดนี้

2️⃣ KPI Summary Strip (Quick Signal)
แถวการ์ดสั้น ๆ ใต้ Filter
| KPI              | Meaning                 |
| ---------------- | ----------------------- |
| 🔴 Overdue Tasks | งานเกินกำหนด            |
| 🟠 At Risk       | ใกล้ Due + Progress ต่ำ |
| 🟢 On Track      | งานปกติ                 |
| ⏱ Avg Cycle Time | วันเฉลี่ยต่อ Task       |

Design
- Card แนวนอน
- ตัวเลขใหญ่ / Label เล็ก
- สีตามสถานะ (ไม่ฉูดฉาด)

3️⃣ Workload & Bottleneck Zone (Core Insight)
3.1 Workload by Status × Assignee
Type: Stacked Bar
- X-axis: Assignee
- Stack:
    - TO DO
    - IN PROGRESS
    - AT RISK
    - ON HOLD
- Tooltip แสดง:
    - Task count
    - Avg days
Why สำคัญ
เห็นทันทีว่า “ใคร overload”

3.2 Bottleneck Status
Type: Bar Chart
- X-axis: Status
- Y-axis: Task count
- Exclude: COMPLETE / CANCELLED
Highlight
- Status ที่ task ค้างนานผิดปกติ (สีเข้มขึ้น)
📌 PM ใช้ถามทีมได้ทันที:
“ทำไม AT RISK เยอะตรงนี้?”

4️⃣ Task Aging & Execution Detail (Action Zone)
4.1 Average Workload Time by Assignee
(ที่คุณตั้งใจแก้จาก Overdue Heatmap 👍)
Type: Horizontal Bar
- Assignee
- Avg Time Estimate (days)
- Benchmark line (เช่น SLA 7 วัน)
📌 ใช้คุยเรื่อง Capacity / Mandays
4.2 Execution Task Table
Table (Interactive)
Columns:
- Project Name (highlight + gold star for FarmIQ, Microplate AI System, Oocyst, Histopath)
- Task Name
- Project
- Assignee
- Status
- Days in Status
- Total Time Est. (hrs)
- Due Date
- Risk Flag 🔴🟠🟢
Features:
- Sort
- Drill-through (Click → ClickUp)
- Highlight Overdue / Aging
- Pagination: 5 tasks per page with bottom bar showing record range + prev/next
- Due Date column must show full date (no clipping)
- Pagination bar spans full report width (same as Global Filters)
- Project Name + Assignee wrap text
- Default order: high risk → low risk

🎨 Visual Style Guideline (Automation Intelligence)
- Font: Clean / Corporate
- Color:
    - Primary: Dark Blue / Teal
    - Status Color: Green / Amber / Red
- Spacing: โปร่ง อ่านง่าย
- ไม่ใช้กราฟซ้อนเกิน 2 ชั้น

🧠 PM Insight (สำคัญ)
หน้า Execution & Delivery
- ❌ ไม่ใช่หน้า “โชว์กราฟสวย”
- ✅ เป็นหน้า “ตัดสินใจ + Action”
ถ้าเปิดแล้ว ไม่รู้ว่าจะจัดการงานยังไง = ดีไซน์ล้มเหลว

ถ้าคุณต้องการขั้นต่อไป ผมช่วยได้ทันที:
1. 🔧 Mapping → ClickUp Fields → Metric
2. 📊 ชี้ว่าแต่ละ Chart ใช้ Query / Mart ไหน
3. 🧩 Wireframe (ระดับเอาไปทำ Power BI / React ได้เลย)
บอกผมได้เลยครับ ว่าจะ ลงลึกที่ Chart ไหนก่อน 👍

------------------------------

## 👥 Mandays & Capacity
🎯 Design Objective (Mandays & Capacity)
หน้า Mandays & Capacity ต้องตอบคำถามเหล่านี้ให้ได้
👥 ทีมใช้ Manday ไปเท่าไหร่แล้ว
🧑‍💻 ใคร Over / Under Capacity
📅 แผนที่วางไว้ vs สิ่งที่ใช้จริง
⚠️ ถ้ารับงานเพิ่ม จะกระทบใคร

🧱 Overall Layout (หน้าเดียวครบ)
┌──────────────────────────────────────────────┐
│ Global Filter Bar (Date / Project / Team)    │
├──────────────────────────────────────────────┤
│ Manday KPI Summary                            │
├──────────────────────────────────────────────┤
│ Team Capacity & Utilization                   │
├──────────────────────────────────────────────┤
│ Individual Manday Analysis                    │
├──────────────────────────────────────────────┤
│ Manday Trend & Forecast                       │
└──────────────────────────────────────────────┘

1️⃣ Global Filter Bar (ใช้ร่วมทั้งหน้า)
Filters
- Date Range
- Period: Year · Month · Week · Customer
- Scope: Work Type (top) + Project Name (below)
- Team / Squad
- Status (Multi-select)
📌 Rule: Filter เดียว คุมทั้งหน้า (เหมือน Execution & Delivery)
Default
- Date Range: 01/10/2025 → Today
- Select All toggles (click again clears all)
- Work Type filters Project Name options
Calculation Rules
- All Mandays & Capacity metrics (KPIs, charts, tables) respect active filters
- Date Range matches tasks when Due Date / Created Date / Start Date is within range
- Capacity per person uses working days within the selected date range
- Holiday/Leave entries reduce working days for capacity (company = all, personal = assignee)

2️⃣ Manday KPI Summary (Executive Friendly)
Card KPIs
| KPI                   | Meaning                    |
| --------------------- | -------------------------- |
| 👥 Total Mandays Used | Manday รวมช่วงเวลาที่เลือก |
| 📅 Planned Mandays    | Manday ตามแผน              |
| ⚠️ Variance           | + / - จากแผน               |
| 🧑‍💻 Team Capacity   | % Utilization              |

Design
- Card เรียงแนวนอน
- Variance ใช้สี Red / Green

3️⃣ Team Capacity & Utilization (Big Picture)
3.1 Capacity Utilization by Team
Type: Stacked Bar / Gauge
- Team / Squad
- Planned vs Actual Mandays
- % Utilization
📌 Executive ดูแล้วรู้เลย:
ทีมไหนเริ่ม “ตึง”

3.2 Mandays by Work Type
Type: Donut / Pie
- AI
- Automation
- AUI
- App
- Other
📌 ช่วยตอบ: ทีมใช้แรงไปกับอะไร

4️⃣ Individual Manday Analysis (หัวใจของหน้านี้)
4.1 Manday by Assignee
Type: Horizontal Bar
- Assignee
- Mandays Used
- Capacity Line (เช่น 20 mandays / เดือน)
📌 เห็นทันทีว่าใคร overload

4.2 Individual Utilization Heatmap
Type: Heatmap / Table
- Rows: Assignee
- Columns: Week / Month
- Color: % Utilization
- Minimum display range: 1 month
📌 เหมาะกับการวางแผนล่วงหน้า

5️⃣ Manday Trend & Forecast (Advanced แต่ Powerful)
Type: Line Chart (combined)
- Actual
- Projected
- Minimum display range: 1 month
📌 เห็น pattern ใช้งานคน + มองล่วงหน้าเดือนหน้า

6️⃣ Manday Detail Table (PM Mode)
Columns
- Assignee
- Project (Code + Name)
- Task Count
- Mandays Used
- Planned Mandays
- Variance
- Utilization %

Features
- Sort / Filter
- Drill-down → Task level
- Export CSV

🎨 Visual Style (ให้เข้ากับ Execution & Delivery)
- ใช้สีเดียวกันทั้งระบบ
- Red = Over Capacity
- Green = Healthy
- ไม่ใช้ Pie เยอะเกินไป (1–2 พอ)

🧠 PM Insight (สำคัญมาก)
Mandays Dashboard ไม่ใช่ Timesheet
แต่คือ Decision Tool
ถ้าดูแล้ว:
- รู้ว่าจะรับงานเพิ่มได้หรือไม่
- รู้ว่าจะโยกงานให้ใคร
แปลว่าดีไซน์ผ่าน ✅

👉 ถัดไปผมช่วยได้ทันที
- 📊 Mapping Metric → ClickUp Field
- 🧮 Formula คำนวณ Manday / Capacity
- 🧩 Wireframe (ระดับเอาไปทำ Power BI / React)
บอกผมเลยครับว่าจะ ลงลึก Chart ไหนก่อน 💪

-----------------------------

## 🗓️ Holiday & Leave
🎯 Design Objective (Holiday & Leave)
ใช้จัดการวันหยุดบริษัทและวันลาของแต่ละคน เพื่อให้ Mandays & Capacity คำนวณได้แม่นยำ

🧱 Layout
┌──────────────────────────────────────────────┐
│ Sidebar (left-bottom): Holiday & Leave       │
├──────────────────────────────────────────────┤
│ Form: Add Holiday Entry                      │
├──────────────────────────────────────────────┤
│ Preview Table (DB)                           │
└──────────────────────────────────────────────┘

1️⃣ Sidebar Menu
- เพิ่มเมนู “Holiday & Leave” อยู่ด้านล่างของ Sidebar

2️⃣ Holiday Entry Form
Fields
- Date (YYYY-MM-DD)
- Holiday Type: Company Holiday · Sick Leave · Vacation Leave · Other Leave
- Scope: All Employees / Specific Employee
- Employee (แสดงเมื่อเลือก Specific Employee)
- Notes (optional)
Action
- Save Holiday → POST ไปยัง Table `core.holidays`

3️⃣ Preview Table
Columns
- Date
- Type
- Scope
- Employee (ถ้า Scope = All แสดง “—”)
- Notes
- Created At

4️⃣ Calculation Impact (Mandays & Capacity)
- Company Holiday: หัก capacity ของทุกคนในวันนั้น
- Personal Leave: หัก capacity เฉพาะคนที่เลือก
- ใช้ข้อมูลจาก Table `core.holidays` สำหรับทุก KPI/Chart ที่คำนวณ utilization

5️⃣ Database
Table: `core.holidays`
Fields
- holiday_date (DATE)
- holiday_type (TEXT)
- scope (all/assignee)
- assignee_name (TEXT, nullable)
- notes (TEXT, nullable)
- created_at (TIMESTAMPTZ)

💰 Cost & ROI

🎯 Design Objective (Cost & ROI)
หน้า Cost & ROI ต้องตอบคำถามเชิงบริหารให้ได้ชัดเจน
- 💸 ใช้เงินไปเท่าไหร่ (Cost)
- 📈 ได้อะไรกลับมา (Return / Benefit)
- ⏳ คุ้มไหม และคุ้มเมื่อไหร่ (ROI / Payback)
- 🚦 ควรลงทุนต่อ หรือหยุด

🧱 Overall Layout (Executive-first)
┌──────────────────────────────────────────────┐
│ Global Filter Bar (Date / Project / BU)      │
├──────────────────────────────────────────────┤
│ Cost & ROI KPI Summary (Executive Strip)     │
├──────────────────────────────────────────────┤
│ Project Investment & Return Overview         │
├──────────────────────────────────────────────┤
│ ROI & Payback Analysis                       │
├──────────────────────────────────────────────┤
│ Cost Breakdown & Efficiency                  │
├──────────────────────────────────────────────┤
│ Project Comparison & Decision Table          │
└──────────────────────────────────────────────┘
1️⃣ Global Filter Bar (ใช้ร่วมทั้งหน้า)
Filters
- Date Range
- Project
- Business Unit
- Work Type (AI / Automation / AUI)
- Project Status (Active / Complete)
📌 Rule: Filter เดียว คุมทุก KPI / Chart

2️⃣ Cost & ROI KPI Summary (ผู้บริหารชอบมาก)
KPI Cards
| KPI                 | Meaning                    |
| ------------------- | -------------------------- |
| 💸 Total Investment | เงินลงทุนทั้งหมด           |
| 📈 Total Return     | ผลตอบแทนสะสม               |
| 🔁 ROI (%)          | (Return − Invest) / Invest |
| ⏳ Payback Period    | เดือน / ปี ที่คืนทุน       |
| 🚦 Project Status   | Healthy / Watch / Stop     |
Design
- ตัวเลขใหญ่
- ROI & Payback ใช้สีสัญญาณ
- Status เป็น Badge

3️⃣ Project Investment & Return Overview (ภาพรวมโครงการ)
3.1 Investment vs Return by Project
Type: Grouped Bar
- X-axis: Project
- Bars: Investment | Return
- Label: Project Code + Project Name
📌 เห็นทันทีว่า “โครงการไหนให้ผลตอบแทนจริง”
3.2 Cumulative Investment vs Return
Type: Line / Area
- Timeline
- เส้น Investment (สะสม)
- เส้น Return (สะสม)
📌 จุดตัด = Payback

4️⃣ ROI & Payback Analysis (Decision Zone)
4.1 ROI Matrix (Impact × Effort)
Type: Scatter / Bubble
- X-axis: Investment
- Y-axis: ROI %
- Bubble Size: Return
- Color: Project Status
📌 ใช้จัดลำดับโครงการ
4.2 Payback Period Distribution
Type: Bar / Histogram
- Project
- Payback (months)
- Label: Project Code + Project Name
📌 โครงการที่ Payback ยาว = สัญญาณเตือน

5️⃣ Cost Breakdown & Efficiency (Finance + PM)
5.1 Cost Breakdown
Type: Stacked Bar / Donut
- Manpower
- Infrastructure
- Software / License
- Vendor
📌 เห็นว่าต้นทุนหนักที่ไหน
5.2 Cost Efficiency Metrics
- KPI / Small Charts
- Cost per Manday
- Cost per Automation
- Cost per Use Case
📌 ใช้ benchmark ระหว่างโปรเจ็ค

6️⃣ Project Comparison & Decision Table (Actionable)
Table Columns
- Project Code + Project Name
- Investment
- Return
- ROI %
- Payback (months)
- Strategic Impact (High / Medium / Low)
- Decision Flag (GO / HOLD / STOP)
Features
- Sort by ROI / Payback
- Highlight Low ROI / Long Payback
- Export CSV / Excel
📌 ใช้เป็นเอกสารตัดสินใจได้จริง

🎨 Visual Style (Finance-friendly)
- สีหลัก: Dark Blue / Teal
- เงิน = Neutral (Gray / Blue)
- ROI ดี = Green / ROI แย่ = Red
- หลีกเลี่ยง Pie มากเกินไป (1–2 พอ)

🧠 PM & Executive Insight (สำคัญ)
Cost & ROI Dashboard ไม่ใช่ Accounting Report
แต่คือ Strategic Investment Board
ถ้าหน้านี้:
- ใช้ประชุม Steering Committee ได้
- ใช้ตอบคำถาม “คุ้มไหม” ได้ใน 1 หน้า
แปลว่าดีไซน์สำเร็จ ✅

----------------------------

⚠️ Risk & Dependency

🎯 Design Objective (Risk & Dependency)
หน้า Risk & Dependency ต้องตอบคำถามเหล่านี้ให้ได้
- ⚠️ ตอนนี้เสี่ยงอะไรอยู่บ้าง (Risk)
- 🔗 งานไหนพึ่งพาใคร / อะไร (Dependency)
- 💥 ถ้า delay จะกระทบ Cost / ROI / Payback แค่ไหน
- 🚦 ต้องจัดการก่อน–หลังอย่างไร

🧱 Overall Layout (Executive + PM Friendly)
┌──────────────────────────────────────────────┐
│ Global Filter Bar (Project / Date / Owner)   │
├──────────────────────────────────────────────┤
│ Risk & Dependency KPI Summary                │
├──────────────────────────────────────────────┤
│ Risk Heatmap & Exposure                      │
├──────────────────────────────────────────────┤
│ Dependency Map & Bottleneck                  │
├──────────────────────────────────────────────┤
│ Financial Impact (Cost / ROI / Payback)      │
├──────────────────────────────────────────────┤
│ Risk & Dependency Action Table               │
└──────────────────────────────────────────────┘

1️⃣ Global Filter Bar
Filters
- Project
- Risk Owner
- Risk Category (Tech / Resource / Vendor / Business)
- Dependency Type (Internal / External)
- Status (Open / Mitigated / Closed)
📌 Filter เดียว คุมทั้งหน้า (เหมือนทุก Dashboard)

2️⃣ Risk & Dependency KPI Summary (Executive Strip)
KPI Cards
| KPI                    | Meaning                      |
| ---------------------- | ---------------------------- |
| 🔴 High Risks          | Risk ระดับสูง                |
| 🟠 Medium Risks        | Risk ระดับกลาง               |
| 🔗 Open Dependencies   | Dependency ที่ยังไม่ resolve |
| 💥 Financial Exposure  | มูลค่าความเสี่ยง (฿)         |
| 🚦 Overall Risk Status | Healthy / Watch / Critical   |
📌 ผู้บริหารดู 5 วินาทีรู้เรื่อง

3️⃣ Risk Heatmap & Exposure (หัวใจของหน้านี้)
3.1 Risk Heatmap (Impact × Probability)
Type: Heatmap / Matrix
- X-axis: Probability (Low → High)
- Y-axis: Impact (Low → High)
- Color: Green → Amber → Red
- Click cell → Drill-down risk list
📌 Classic แต่จำเป็นมาก

3.2 Risk Exposure by Category
Type: Bar / Stacked Bar
- Tech
- Resource
- Vendor
- Business
- Compliance
📌 รู้ว่าความเสี่ยงหนักมาจากอะไร

4️⃣ Dependency Map & Bottleneck (Advanced แต่ทรงพลัง)
4.1 Dependency Network Map
Type: Network / Flow Diagram
- Node: Project / Team / External Party
- Edge: Dependency
- Highlight: Critical Path / Bottleneck
📌 เห็นทันทีว่า “ถ้าจุดนี้พัง → พังทั้งระบบ”

4.2 Dependency Bottleneck List
Type: Bar / Table
- Dependency Owner
- Number of blocked tasks
- Avg delay days
📌 ใช้คุยกับ Vendor / IT / BU ได้ชัด

5️⃣ Financial Impact Analysis (เชื่อม Cost & ROI)

จุดที่ทำให้หน้านี้ “ไม่ธรรมดา”

5.1 Risk Impact on Cost
Type: Bar / Waterfall
- Base Cost
- Risk Impact Cost
- Total Expected Cost
📌 แสดง Cost ที่ “อาจเกิด”

5.2 ROI Sensitivity Analysis
Type: Scenario Chart
- Best Case
- Expected Case
- Worst Case (ถ้า Risk เกิด)
📌 ผู้บริหารเห็นผลกระทบทันที

5.3 Payback Delay Risk
Type: Bar / Timeline
- Planned Payback
- Risk-adjusted Payback
📌 Risk = เงินคืนช้าลง

6️⃣ Risk & Dependency Action Table (PM Mode)
Table Columns
- Risk / Dependency Name
- Project (Code + Name)
- Owner
- Impact
- Probability
- Financial Impact (฿)
- Mitigation Plan
- Status
- Due Date
Features
- Sort by Impact / Exposure
- Highlight Overdue Mitigation
- Drill-through → Task / ClickUp
📌 นี่คือ To-do list ของ PM

🎨 Visual Style (Risk Board)
- Red = Critical
- Amber = Watch
- Green = Controlled
- ใช้ Icon + Color คู่กัน (อ่านง่าย)

🧠 PM & Executive Insight (สำคัญมาก)
Risk Dashboard ที่ดี = ทำให้ปัญหาไม่กลายเป็น Surprise
ถ้าหน้านี้:
- ผู้บริหารใช้ถามคำถามได้ถูก
- PM ใช้ prioritize งานได้
- Finance เห็นผลกระทบล่วงหน้า
แปลว่าดีไซน์ “ผ่านระดับองค์กร” ✅

----------------------------

🗺️ Portfolio & Strategy

🎯 Design Objective (Portfolio & Strategy)
หน้า Portfolio & Strategy ต้องตอบคำถามเชิงกลยุทธ์ให้ได้
- 🧭 โครงการทั้งหมดสอดคล้อง Strategy แค่ไหน
- 💰 เงินถูกลงไปตรงไหน (Invest)
- 📈 ผลตอบแทนรวมเป็นอย่างไร (Return / ROI)
- ⏳ เงินจะคืนเมื่อไหร่ (Payback)
-🚦 ควรเร่ง / ชะลอ / ยุติโครงการใด

🧱 Overall Layout (Strategy-first)
┌──────────────────────────────────────────────┐
│ Global Strategy Filters (Year / BU / Theme)  │
├──────────────────────────────────────────────┤
│ Portfolio Executive KPI Strip                │
├──────────────────────────────────────────────┤
│ Strategic Alignment & Value Map              │
├──────────────────────────────────────────────┤
│ Portfolio Investment & Return Overview       │
├──────────────────────────────────────────────┤
│ Portfolio Risk & Maturity                    │
├──────────────────────────────────────────────┤
│ Strategic Decision Table                     │
└──────────────────────────────────────────────┘

1️⃣ Global Strategy Filters

Filters
- Year / Quarter
- Business Unit
- Strategy Pillar(Cost Reduction / Quality / Speed / Compliance / Innovation)
Project Stage (Idea / PoC / Prototype / Production)
📌 ใช้คุมมุมมองระดับ Portfolio

2️⃣ Portfolio Executive KPI Strip (Board-level)
KPI Cards

| KPI                      | Meaning                |
| ------------------------ | ---------------------- |
| 📦 Total Projects        | โครงการทั้งหมด         |
| 💸 Total Investment      | เงินลงทุนรวม           |
| 📈 Total Expected Return | ผลตอบแทนรวม            |
| 🔁 Portfolio ROI         | ROI รวม                |
| ⏳ Avg Payback            | ระยะคืนทุนเฉลี่ย       |
| 🚦 Portfolio Health      | Healthy / Watch / Risk |

📌 ใช้เปิดประชุม Steering Committee

3️⃣ Strategic Alignment & Value Map (หัวใจของหน้านี้)
3.1 Strategy Alignment Matrix
Type: Heatmap / Bubble Matrix
- X-axis: Strategy Pillar
- Y-axis: Project
- Bubble Size: Investment
- Color: ROI / Impact
Label: Project Code + Project Name
📌 เห็นทันทีว่า Strategy ไหนได้รับการลงทุน

3.2 Value vs Effort Map
Type: Scatter / Bubble
- X-axis: Investment / Effort
- Y-axis: Business Value
- Bubble Size: Return
- Quadrants:
  - Quick Wins
  - Strategic Bets
  - Low Value
  - Avoid
📌 ใช้ตัดสินใจเชิงกลยุทธ์

4️⃣ Portfolio Investment & Return Overview (เงินทั้งก้อน)
4.1 Investment vs Return by Strategy
Type: Stacked / Grouped Bar
- Strategy Pillar
- Investment vs Return
📌 รู้ว่า Strategy ไหนคุ้ม

4.2 Cumulative Portfolio Cashflow
Type: Line / Area
- Time
- Cumulative Investment
- Cumulative Return
📌 จุดตัด = Portfolio Payback

5️⃣ Portfolio Risk & Maturity (Sustainability)
5.1 Project Maturity Distribution
Type: Funnel / Bar
- Idea
- PoC
- Prototype
- Production
📌 รู้ว่าพอร์ตโตจริงหรือยัง

5.2 Risk-adjusted ROI
Type: Scatter
- ROI
- Risk Score
📌 คัดโครงการที่ “ดูดีแต่เสี่ยง”

6️⃣ Strategic Decision Table (Board Action)
Table Columns
- Project Code + Project Name
- Strategy Pillar
- Stage
- Investment
- Return
- ROI %
- Payback (months)
- Risk Level
- Strategic Priority
- Decision (GO / HOLD / STOP)
Features
- Sort by ROI / Strategic Priority
- Highlight Misalignment
- Export Board Pack (PDF / Excel)
📌 ตารางนี้คือ “มติที่ประชุม”

🎨 Visual Style (Executive Strategy Board)
สีสุภาพ (Navy / Teal / Gray)
ใช้ Icon น้อย แต่ชัด
ไม่แออัด (White space สำคัญ)

🧠 Executive Insight (Key Takeaway)
Portfolio & Strategy Dashboard = เครื่องมือบริหารเงิน + ทิศทาง
ถ้าหน้านี้:
- ใช้ประชุมผู้บริหารได้
- ใช้ตัดโครงการได้จริง
- ใช้ justify budget ปีถัดไปได้
แปลว่า Dashboard นี้ “ระดับองค์กร” แล้ว ✅

----------------------------

📚 Knowledge Hub (Optional)

🎯 Design Objective (Knowledge Hub)
หน้า Knowledge Hub ต้องตอบคำถามเหล่านี้ให้ได้
- 📦 เรามีอะไรที่ “ใช้ซ้ำได้” บ้าง
- 🧠 บทเรียนจากโครงการที่ผ่านมา คืออะไร
- ⚙️ Automation / AI ตัวไหนควร reuse
- 🚀 ทีมใหม่เข้ามา เรียนรู้ได้เร็วแค่ไหน

🧱 Overall Layout (Library + Intelligence)
┌──────────────────────────────────────────────┐
│ Global Knowledge Filters                     │
├──────────────────────────────────────────────┤
│ Knowledge KPI Summary                        │
├──────────────────────────────────────────────┤
│ Reusable Assets & Templates                  │
├──────────────────────────────────────────────┤
│ Project Lessons Learned                      │
├──────────────────────────────────────────────┤
│ Automation / AI Catalog                      │
├──────────────────────────────────────────────┤
│ Knowledge Detail & Search                    │
└──────────────────────────────────────────────┘

1️⃣ Global Knowledge Filters
Filters
- Category (Template / Automation / AI Model / SOP / Lesson Learned)
- Work Type (AI / Automation / AUI)
- Technology (Python / Node / Power BI / RPA / Vision)
- Project
- Owner / Team
📌 Search + Filter คือหัวใจของหน้านี้

2️⃣ Knowledge KPI Summary (Value Indicator)
KPI Cards
| KPI                | Meaning                  |
| ------------------ | ------------------------ |
| 📦 Total Assets    | Knowledge ทั้งหมด        |
| ♻️ Reuse Count     | จำนวนการนำไปใช้ซ้ำ       |
| 🚀 Avg Time Saved  | เวลาที่ประหยัดได้        |
| ⭐ Top Rated Assets | Asset คุณภาพสูง          |
| 🧠 Coverage Score  | ครอบคลุม Use Case แค่ไหน |
📌 ทำให้ Knowledge วัดค่าได้ ไม่ใช่แค่เก็บ

3️⃣ Reusable Assets & Templates (Quick Win Zone)
3.1 Reusable Templates Gallery
Type: Card Grid
- Automation Templates
- Dashboard Templates
- Code Snippets
- Data Pipeline Templates
Card Info
- Name
- Type
- Reuse Count
- Rating ⭐
- Last Updated
📌 กดแล้วใช้ได้ทันที

3.2 Most Reused Assets
Type: Bar / List
- Top 5–10 Assets
- ใช้กี่ครั้ง
- ประหยัด Manday เท่าไหร่
📌 แสดง ROI ของ Knowledge

4️⃣ Project Lessons Learned (Wisdom Zone)
4.1 Lessons Learned by Category
Type: Tag / List View
- What worked
- What failed
- Risk & Mitigation
- Cost / Effort Reality
📌 ลดการพลาดซ้ำ

4.2 Lessons Impact Map
Type: Heatmap
- Project
- Impact Area (Cost / Time / Quality)
📌 บทเรียนไหนสำคัญจริง

5️⃣ Automation & AI Catalog (Core Asset)
5.1 Automation / AI Inventory
Type: Table / Card
Columns:
- Name
- Type (RPA / AI / Vision / Data)
- Maturity (PoC / Prod)
- Owner
- Reuse Potential
- ROI (Estimated)
📌 เหมือน App Store ภายในองค์กร

5.2 Automation Impact Summary
Type: KPI / Bar
- Manday Saved
- Cost Reduction
- Error Reduction
📌 เชื่อม Knowledge กับ Business Value

6️⃣ Knowledge Detail & Search (Deep Dive)
6.1 Knowledge Detail Page
- Description
- Use Cases
- Setup / How to Use
- Dependencies
- Related Assets
- Linked Projects
📌 Onboarding คนใหม่ได้จากหน้านี้

6.2 Smart Search
- Keyword + Tag
- Recommend Similar Assets
- “Used in Project X”
📌 ค้นหาแล้ว “ได้คำตอบ” ไม่ใช่แค่ไฟล์

🎨 Visual Style (Library + Tech)
- Clean / Calm
- ใช้ Card + White Space
- ไม่ overload chart
- เน้น Readability

🧠 Strategic Insight (สำคัญมาก)
Knowledge Hub = Competitive Advantage
ทีมที่:
- Reuse ได้
- เรียนรู้จากอดีต
- วัดค่า Knowledge ได้
👉 จะ Scale ได้เร็วกว่า 2–3 เท่า
