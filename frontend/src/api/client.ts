const baseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "http://localhost:7103";

const normalizeBaseUrl = (url: string) => (url.endsWith("/") ? url.slice(0, -1) : url);

export const apiGet = async <T>(path: string): Promise<T> => {
  const response = await fetch(`${normalizeBaseUrl(baseUrl)}${path}`);
  if (!response.ok) {
    throw new Error(`Backend error ${response.status}`);
  }
  return response.json() as Promise<T>;
};

export const apiPost = async <T>(path: string, payload: unknown): Promise<T> => {
  const response = await fetch(`${normalizeBaseUrl(baseUrl)}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    throw new Error(`Backend error ${response.status}`);
  }
  return response.json() as Promise<T>;
};
