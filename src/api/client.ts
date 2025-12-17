const BASE_URL = 'http://localhost:5000';

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(opts?.headers || {}) },
    ...opts,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<{ status: string }>('/api/health'),
  echo: (payload: unknown) =>
    request<{ received: unknown }>('/api/echo', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  addItem: (name: string) =>
    request<{ id: number, name: string }>('/api/items', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  getItems: () =>
    request<{ id: number, name: string }[]>('/api/items')
};
