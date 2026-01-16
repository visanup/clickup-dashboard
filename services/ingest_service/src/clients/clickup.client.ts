const baseUrl = "https://api.clickup.com/api/v2";

type ClickUpList = {
  id: string;
  name: string;
  folder?: {
    id: string;
    name: string;
  } | null;
};

type ClickUpFolder = {
  id: string;
  name: string;
};

type ClickUpTask = {
  id: string;
  name: string;
  assignees?: Array<{ id: string; username?: string; email?: string; profilePicture?: string }>;
  status?: { status?: string; type?: string };
  priority?: { priority?: string; name?: string } | null;
  date_created?: string;
  start_date?: string | null;
  due_date?: string | null;
  date_closed?: string | null;
  time_estimate?: number | null;
  time_in_status?: number | null;
  parent?: string | null;
  list?: { id: string; name: string } | null;
  custom_fields?: Array<{ name?: string; value?: unknown }>; 
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const requestTimeoutMs = Number(process.env.CLICKUP_REQUEST_TIMEOUT_MS ?? "20000");

const fetchWithRetry = async (url: string, token: string, attempt = 0): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), requestTimeoutMs);

  try {
    const response = await fetch(url, {
      headers: {
        Authorization: token
      },
      signal: controller.signal
    });

    if ((response.status === 429 || response.status >= 500) && attempt < 5) {
      const retryAfter = Number(response.headers.get("retry-after") ?? "");
      const waitMs = Number.isFinite(retryAfter) ? retryAfter * 1000 : 500 * (attempt + 1);
      await sleep(waitMs);
      return fetchWithRetry(url, token, attempt + 1);
    }

    return response;
  } catch (error) {
    if (attempt < 5) {
      const waitMs = 500 * (attempt + 1);
      await sleep(waitMs);
      return fetchWithRetry(url, token, attempt + 1);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
};

const requestJson = async <T>(path: string, token: string, query?: Record<string, string>) => {
  const url = new URL(`${baseUrl}${path}`);
  if (query) {
    Object.entries(query).forEach(([key, value]) => url.searchParams.set(key, value));
  }

  const response = await fetchWithRetry(url.toString(), token);
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`ClickUp API ${response.status}: ${text}`);
  }
  return (await response.json()) as T;
};

export const getLists = async (spaceId: string, token: string) => {
  const data = await requestJson<{ lists: ClickUpList[] }>(`/space/${spaceId}/list`, token);
  return data.lists ?? [];
};

export const getFolders = async (spaceId: string, token: string) => {
  const data = await requestJson<{ folders: ClickUpFolder[] }>(`/space/${spaceId}/folder`, token);
  return data.folders ?? [];
};

export const getListsInFolder = async (folderId: string, token: string) => {
  const data = await requestJson<{ lists: ClickUpList[] }>(`/folder/${folderId}/list`, token);
  return data.lists ?? [];
};

export const getTasksForList = async (listId: string, token: string) => {
  const all: ClickUpTask[] = [];
  let page = 0;

  while (true) {
    const data = await requestJson<{ tasks: ClickUpTask[] }>(`/list/${listId}/task`, token, {
      page: String(page),
      include_closed: "true",
      subtasks: "true"
    });

    const tasks = data.tasks ?? [];
    if (tasks.length === 0) {
      break;
    }

    all.push(...tasks);
    page += 1;
  }

  return all;
};

export type { ClickUpFolder, ClickUpList, ClickUpTask };
