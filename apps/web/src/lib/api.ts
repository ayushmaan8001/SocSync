export const apiBaseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1').replace(/\/$/, '');

export type User = {
  id: string;
  displayName: string;
  email: string;
  society: { id: string; name: string };
  roles: string[];
  sessionExpiresAt: string;
};

let csrfToken: string | null = null;

export function setCsrfToken(token: string | null) {
  csrfToken = token;
  if (typeof window !== 'undefined') {
    if (token) sessionStorage.setItem('socsync.csrf', token);
    else sessionStorage.removeItem('socsync.csrf');
  }
}

export function getCsrfToken() {
  if (csrfToken) return csrfToken;
  if (typeof window !== 'undefined') csrfToken = sessionStorage.getItem('socsync.csrf');
  return csrfToken;
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (options.body) headers.set('Content-Type', 'application/json');
  if (options.method && !['GET', 'HEAD', 'OPTIONS'].includes(options.method.toUpperCase())) {
    const token = getCsrfToken();
    if (token && !headers.has('X-CSRF-Token')) headers.set('X-CSRF-Token', token);
  }
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });
  const body: unknown = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const envelope = body && typeof body === 'object' ? body as Record<string, unknown> : {};
    const record = envelope.error && typeof envelope.error === 'object' ? envelope.error as Record<string, unknown> : envelope;
    throw new ApiError(
      typeof record.message === 'string' ? record.message : `Request failed (${response.status})`,
      response.status,
      typeof record.code === 'string' ? record.code : undefined,
    );
  }
  return body as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, payload?: unknown, idempotent = false) => request<T>(path, {
    method: 'POST',
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
    ...(idempotent ? { headers: { 'Idempotency-Key': crypto.randomUUID() } } : {}),
  }),
  patch: <T>(path: string, payload: unknown) => request<T>(path, { method: 'PATCH', body: JSON.stringify(payload) }),
};

export function societyPath(user: User, suffix: string) {
  return `/societies/${user.society.id}/${suffix.replace(/^\//, '')}`;
}

export async function login(email: string, password: string) {
  const bootstrap = await request<{ csrfToken: string }>('/auth/csrf');
  const result = await request<{ user: User; csrfToken: string }>('/auth/login', {
    method: 'POST',
    headers: { 'X-CSRF-Token': bootstrap.csrfToken },
    body: JSON.stringify({ email, password }),
  });
  setCsrfToken(result.csrfToken);
  return result.user;
}

export async function finishPasswordSetup(token: string, password: string) {
  const bootstrap = await request<{ csrfToken: string }>('/auth/csrf');
  return request<{ status: string }>('/auth/password-setup', {
    method: 'POST',
    headers: { 'X-CSRF-Token': bootstrap.csrfToken },
    body: JSON.stringify({ token, password }),
  });
}

export async function readSession() {
  const result = await request<{ user: User; csrfToken: string }>('/auth/session');
  setCsrfToken(result.csrfToken);
  return result.user;
}

export async function logout() {
  await api.post('/auth/logout');
  setCsrfToken(null);
}

export const queryString = (values: Record<string, string | number | undefined>) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) if (value !== undefined) params.set(key, String(value));
  return params.size ? `?${params.toString()}` : '';
};

export const money = (paise?: number | null) => paise == null
  ? '—'
  : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(paise / 100);

export const dateLabel = (value?: string | Date | null, withTime = false) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', withTime
    ? { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }
    : { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
};

export const roles = {
  manager: 'Society Manager',
  owner: 'Owner',
  tenant: 'Tenant',
  family_member: 'Family Member',
  security_guard: 'Security Guard',
  security_supervisor: 'Security Supervisor',
  treasurer: 'Treasurer',
  maintenance_manager: 'Maintenance Manager',
  committee_member: 'Committee Member',
  vendor: 'Vendor / Contractor',
} as const;

export function roleLabel(codes: string[]) {
  return codes.map((code) => roles[code as keyof typeof roles] ?? code.replaceAll('_', ' ')).join(' · ');
}
