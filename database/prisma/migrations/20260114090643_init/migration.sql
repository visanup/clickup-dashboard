-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "core";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "raw";

-- CreateTable
CREATE TABLE "core"."sync_state" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sync_state_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "raw"."clickup_lists" (
    "list_id" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "fetched_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clickup_lists_pkey" PRIMARY KEY ("list_id")
);

-- CreateTable
CREATE TABLE "raw"."clickup_tasks" (
    "task_id" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "fetched_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clickup_tasks_pkey" PRIMARY KEY ("task_id")
);

-- CreateTable
CREATE TABLE "core"."tasks" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "status_type" TEXT,
    "priority" TEXT,
    "created_date" TIMESTAMP(3),
    "start_date" TIMESTAMP(3),
    "due_date" TIMESTAMP(3),
    "completed_date" TIMESTAMP(3),
    "time_estimate" BIGINT,
    "total_time_in_status" BIGINT,
    "parent_id" TEXT,
    "list_id" TEXT NOT NULL,
    "list_name" TEXT NOT NULL,
    "folder_name" TEXT,
    "work_type" TEXT,
    "business_name" TEXT,
    "department_name" TEXT,
    "project_code" TEXT,
    "project_name" TEXT,
    "customer_name" TEXT,
    "phase" TEXT,
    "workstream" TEXT,
    "assignees" JSONB NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "core"."holidays" (
    "id" BIGSERIAL NOT NULL,
    "holiday_date" DATE NOT NULL,
    "holiday_type" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "assignee_name" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "holidays_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tasks_status_idx" ON "core"."tasks"("status");

-- CreateIndex
CREATE INDEX "tasks_work_type_idx" ON "core"."tasks"("work_type");

-- CreateIndex
CREATE INDEX "tasks_business_name_idx" ON "core"."tasks"("business_name");

-- CreateIndex
CREATE INDEX "tasks_created_date_idx" ON "core"."tasks"("created_date");

-- CreateIndex
CREATE INDEX "holidays_holiday_date_idx" ON "core"."holidays"("holiday_date");

-- CreateIndex
CREATE INDEX "holidays_scope_idx" ON "core"."holidays"("scope");

-- CreateIndex
CREATE INDEX "holidays_assignee_name_idx" ON "core"."holidays"("assignee_name");
