import type { ClickUpFolder, ClickUpList, ClickUpTask } from "../clients/clickup.client";
import { getFolders, getLists, getListsInFolder, getTasksForList } from "../clients/clickup.client";
import type { CoreTask } from "../db/repository";
import { upsertCoreTask, upsertRawList, upsertRawTask, updateSyncState } from "../db/repository";

const workTypeTokens = ["AU", "AI", "AUI", "App", "Other_Service"];

const toDate = (value: string | null | undefined) => {
  if (!value) {
    return null;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return new Date(parsed);
};

const normalizeAssignees = (assignees: ClickUpTask["assignees"]) => {
  if (!assignees || assignees.length === 0) {
    return [];
  }
  return assignees.map((assignee) => ({
    id: String(assignee.id),
    name: assignee.username || assignee.email || String(assignee.id),
    email: assignee.email ?? null,
    avatarUrl: assignee.profilePicture ?? null
  }));
};

const deriveWorkType = (folderName: string | null | undefined) => {
  if (!folderName) {
    return null;
  }
  const normalized = folderName.replace(/\s+/g, "").toLowerCase();
  const matched = workTypeTokens.find((token) => {
    const tokenNormalized = token.replace(/_/g, "").toLowerCase();
    return normalized.includes(tokenNormalized);
  });
  return matched ?? null;
};

const parseListStructure = (listName: string) => {
  const parts = listName
    .split("-")
    .map((part) => part.trim())
    .filter(Boolean);

  const businessName = parts[0] ?? null;
  const departmentName = parts[1] ?? null;
  const projectCode = parts[2] ?? null;
  let projectName: string | null = null;
  let customerName: string | null = null;

  if (parts.length >= 5) {
    customerName = parts[parts.length - 1];
    projectName = parts.slice(3, -1).join("-") || null;
  } else if (parts.length === 4) {
    projectName = parts[3];
  }

  return {
    businessName,
    departmentName,
    projectCode,
    projectName,
    customerName
  };
};

const extractCustomField = (task: ClickUpTask, keywords: string[]) => {
  const fields = task.custom_fields ?? [];
  const field = fields.find((item) => {
    const name = item.name?.toLowerCase() ?? "";
    return keywords.some((keyword) => name.includes(keyword));
  });
  if (!field || field.value === undefined || field.value === null) {
    return null;
  }
  if (typeof field.value === "string" || typeof field.value === "number") {
    return String(field.value);
  }
  if (typeof field.value === "object") {
    const value = field.value as Record<string, unknown>;
    if (typeof value.name === "string") {
      return value.name;
    }
    if (typeof value.label === "string") {
      return value.label;
    }
    if (typeof value.value === "string" || typeof value.value === "number") {
      return String(value.value);
    }
  }
  return null;
};

const normalizeTask = (task: ClickUpTask, list: ClickUpList): CoreTask => {
  const listInfo = parseListStructure(list.name);
  const status = task.status?.status ?? "TO DO";
  const statusType = task.status?.type ?? null;
  const priority = task.priority?.priority ?? task.priority?.name ?? null;
  const phase = extractCustomField(task, ["phase", "stage"]);
  const workstream = extractCustomField(task, ["workstream", "epic"]);

  return {
    id: task.id,
    name: task.name,
    status,
    statusType,
    priority,
    createdDate: toDate(task.date_created),
    startDate: toDate(task.start_date),
    dueDate: toDate(task.due_date),
    completedDate: toDate(task.date_closed),
    timeEstimate: task.time_estimate ?? null,
    totalTimeInStatus: task.time_in_status ?? null,
    parentId: task.parent ?? null,
    listId: list.id,
    listName: list.name,
    folderName: list.folder?.name ?? null,
    workType: deriveWorkType(list.folder?.name ?? null),
    businessName: listInfo.businessName,
    departmentName: listInfo.departmentName,
    projectCode: listInfo.projectCode,
    projectName: listInfo.projectName,
    customerName: listInfo.customerName,
    phase,
    workstream,
    assignees: normalizeAssignees(task.assignees)
  };
};

const mergeLists = (baseLists: ClickUpList[], folderLists: ClickUpList[]) => {
  const map = new Map<string, ClickUpList>();
  baseLists.forEach((list) => map.set(list.id, list));
  folderLists.forEach((list) => {
    const existing = map.get(list.id);
    map.set(list.id, existing ? { ...list, folder: list.folder ?? existing.folder } : list);
  });
  return Array.from(map.values());
};

const applyFolder = (list: ClickUpList, folder: ClickUpFolder): ClickUpList => {
  if (list.folder?.name) {
    return list;
  }
  return { ...list, folder: { id: folder.id, name: folder.name } };
};

export const syncSpace = async (spaceId: string, token: string) => {
  const baseLists = await getLists(spaceId, token);
  const folders = await getFolders(spaceId, token);
  const folderListsNested = await Promise.all(
    folders.map(async (folder) => {
      const lists = await getListsInFolder(folder.id, token);
      return lists.map((list) => applyFolder(list, folder));
    })
  );
  const folderLists = folderListsNested.flat();
  const lists = mergeLists(baseLists, folderLists);
  let taskCount = 0;

  for (const list of lists) {
    await upsertRawList(list.id, list);
    const tasks = await getTasksForList(list.id, token);

    for (const task of tasks) {
      taskCount += 1;
      await upsertRawTask(task.id, task);
      const normalized = normalizeTask(task, list);
      await upsertCoreTask(normalized);
    }
  }

  await updateSyncState("last_sync", {
    spaceId,
    taskCount,
    syncedAt: new Date().toISOString()
  });

  return { listCount: lists.length, taskCount };
};
