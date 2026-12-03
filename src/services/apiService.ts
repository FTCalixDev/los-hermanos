import { AppData, Category, Dish, RestaurantConfig, Review } from '../types';

export interface AdminAuthStatus {
  configured: boolean;
  envManaged: boolean;
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let parsed: unknown = {};
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    throw new Error('Respuesta inesperada del servidor.');
  }
  if (!res.ok) {
    const msg =
      typeof (parsed as { error?: string })?.error === 'string'
        ? (parsed as { error: string }).error
        : `Error del servidor (${res.status})`;
    const err = new Error(msg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return parsed as T;
}

function authHeaders(token: string): HeadersInit {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchRestaurantData(): Promise<AppData> {
  const res = await fetch('/api/data', { cache: 'no-store' });
  return parseJsonResponse<AppData>(res);
}

export function subscribeToLiveUpdates(onData: (data: AppData) => void): () => void {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
    return () => {};
  }
  let es: EventSource | null = null;
  try {
    es = new EventSource('/api/events');
    es.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as { type?: string; data?: AppData };
        if (msg?.data && Array.isArray(msg.data.dishes) && Array.isArray(msg.data.categories)) {
          onData(msg.data);
        }
      } catch {
        // ignore malformed keepalive
      }
    };
  } catch {
    // fallback if EventSource unavailable
  }
  return () => {
    es?.close();
  };
}

export async function fetchAdminStatus(): Promise<AdminAuthStatus> {
  const res = await fetch('/api/admin/status', { cache: 'no-store' });
  return parseJsonResponse<AdminAuthStatus>(res);
}

export async function setupInitialAdminPassword(
  password: string
): Promise<{ token: string; envManaged: boolean }> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  return parseJsonResponse<{ token: string; envManaged: boolean }>(res);
}

export async function loginAdminWithPassword(
  password: string
): Promise<{ token: string; envManaged: boolean }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  return parseJsonResponse<{ token: string; envManaged: boolean }>(res);
}

export async function changeAdminPassword(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; token: string }> {
  const res = await fetch('/api/admin/change-password', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  return parseJsonResponse<{ ok: boolean; token: string }>(res);
}

export async function apiSaveConfig(token: string, config: RestaurantConfig): Promise<AppData> {
  const res = await fetch('/api/admin/config', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(config),
  });
  return parseJsonResponse<AppData>(res);
}

export async function apiSaveDish(token: string, dish: Dish): Promise<AppData> {
  const res = await fetch(`/api/admin/dishes/${encodeURIComponent(dish.id)}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(dish),
  });
  return parseJsonResponse<AppData>(res);
}

export async function apiDeleteDish(token: string, dishId: string): Promise<AppData> {
  const res = await fetch(`/api/admin/dishes/${encodeURIComponent(dishId)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  return parseJsonResponse<AppData>(res);
}

export async function apiSaveCategory(token: string, category: Category): Promise<AppData> {
  const res = await fetch(`/api/admin/categories/${encodeURIComponent(category.id)}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(category),
  });
  return parseJsonResponse<AppData>(res);
}

export async function apiSaveCategoriesOrder(
  token: string,
  categories: Category[]
): Promise<AppData> {
  const res = await fetch('/api/admin/categories-order', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify({ categories }),
  });
  return parseJsonResponse<AppData>(res);
}

export async function apiDeleteCategory(token: string, catId: string): Promise<AppData> {
  const res = await fetch(`/api/admin/categories/${encodeURIComponent(catId)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  return parseJsonResponse<AppData>(res);
}

export async function apiSaveReview(token: string, review: Review): Promise<AppData> {
  const res = await fetch(`/api/admin/reviews/${encodeURIComponent(review.id)}`, {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(review),
  });
  return parseJsonResponse<AppData>(res);
}

export async function apiDeleteReview(token: string, reviewId: string): Promise<AppData> {
  const res = await fetch(`/api/admin/reviews/${encodeURIComponent(reviewId)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  return parseJsonResponse<AppData>(res);
}

export async function apiReplaceAllData(token: string, data: AppData): Promise<AppData> {
  const res = await fetch('/api/admin/replace-all', {
    method: 'PUT',
    headers: authHeaders(token),
    body: JSON.stringify(data),
  });
  return parseJsonResponse<AppData>(res);
}
