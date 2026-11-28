export type ApplicationStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'INVITATION_SENT'
  | 'FAILED'
  | 'ACCEPTED';

export interface Application {
  id: string;
  name: string;
  phone: string;
  githubUsername: string;
  email: string;
  department: string;
  status: ApplicationStatus;
  teamSlug: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StatusResult {
  id: string;
  name: string;
  phone: string;
  githubUsername: string;
  department: string;
  status: ApplicationStatus;
  teamSlug: string | null;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminInfo {
  login: string;
  avatarUrl?: string;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// 运行时配置：public/config.js 可在不改动构建产物的前提下覆盖后端地址
const runtimeApiBase = (
  window as unknown as { __ALB_CONFIG__?: { apiBase?: string } }
).__ALB_CONFIG__?.apiBase;

const API_BASE = (
  (import.meta.env.VITE_API_BASE as string | undefined) ||
  runtimeApiBase ||
  ''
).replace(/\/+$/, '');

export function apiBase(): string {
  return API_BASE;
}

const TOKEN_KEY = 'alb_admin_token';

export function getAdminToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token: string): void {
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearAdminToken(): void {
  sessionStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, init: RequestInit = {}, auth = false): Promise<T> {
  if (!API_BASE) {
    throw new ApiError('前端尚未配置后端地址（VITE_API_BASE）', 0);
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  };

  if (auth) {
    const token = getAdminToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  } catch {
    throw new ApiError('网络异常，请检查网络后重试', 0);
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (!res.ok) {
    const message =
      typeof data.error === 'string' ? data.error : `请求失败（${res.status}）`;
    throw new ApiError(message, res.status);
  }

  return data as T;
}

export interface ApplicationPayload {
  name: string;
  phone: string;
  githubUsername: string;
  /** 选填 */
  email?: string;
  department: string;
  turnstileToken?: string;
}

export interface SubmitResult {
  id: string;
  status: ApplicationStatus;
  createdAt: string;
}

export function submitApplication(payload: ApplicationPayload) {
  return request<SubmitResult>('/api/applications', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function queryStatus(phone: string, githubUsername: string) {
  return request<StatusResult>('/api/applications/status', {
    method: 'POST',
    body: JSON.stringify({ phone, githubUsername }),
  });
}

export function adminLoginUrl(): string {
  const redirect = `${window.location.origin}/albert-robotics-application/admin/callback`;
  return `${API_BASE}/api/auth/github/login?redirect_uri=${encodeURIComponent(redirect)}`;
}

export function fetchAdminMe() {
  return request<AdminInfo>('/api/admin/me', {}, true);
}

export function listApplications(params: { status?: string; q?: string } = {}) {
  const search = new URLSearchParams();
  if (params.status) search.set('status', params.status);
  if (params.q) search.set('q', params.q);
  const qs = search.toString();
  return request<{ items: Application[]; total: number }>(
    `/api/admin/applications${qs ? `?${qs}` : ''}`,
    {},
    true
  );
}

export function approveApplication(id: string, teamSlug: string, note?: string) {
  return request<Application>(
    `/api/admin/applications/${id}/approve`,
    { method: 'POST', body: JSON.stringify({ teamSlug, note }) },
    true
  );
}

export function rejectApplication(id: string, note?: string) {
  return request<Application>(
    `/api/admin/applications/${id}/reject`,
    { method: 'POST', body: JSON.stringify({ note }) },
    true
  );
}

export function inviteApplication(id: string) {
  return request<{ ok: boolean; status: ApplicationStatus; message?: string }>(
    `/api/admin/applications/${id}/invite`,
    { method: 'POST' },
    true
  );
}

export function syncApplication(id: string) {
  return request<{ ok: boolean; status: ApplicationStatus }>(
    `/api/admin/applications/${id}/sync`,
    { method: 'POST' },
    true
  );
}

export const DEPARTMENTS: { value: string; label: string }[] = [
  { value: 'application-services-team', label: '应用服务组 · application-services-team' },
  { value: 'decision-team', label: '决策组 · decision-team' },
  { value: 'motion-team', label: '运动控制组 · motion-team' },
  { value: 'perception-team', label: '感知组 · perception-team' },
  { value: 'platform-team', label: '平台组 · platform-team' },
];

export const STATUS_META: Record<
  ApplicationStatus,
  { label: string; tone: string; description: string }
> = {
  PENDING: {
    label: '待审批',
    tone: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
    description: '申请已提交，等待组织管理员审核。',
  },
  APPROVED: {
    label: '已通过',
    tone: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
    description: '申请已通过，邀请即将发出。',
  },
  REJECTED: {
    label: '未通过',
    tone: 'border-rose-400/30 bg-rose-400/10 text-rose-300',
    description: '很遗憾，本次申请未通过。',
  },
  INVITATION_SENT: {
    label: '邀请已发送',
    tone: 'border-cyan-400/30 bg-cyan-400/10 text-cyan-300',
    description: 'GitHub 邀请已发送，请在邮箱或 GitHub 通知中确认。',
  },
  FAILED: {
    label: '邀请失败',
    tone: 'border-orange-400/30 bg-orange-400/10 text-orange-300',
    description: '邀请发送失败，管理员会尽快重试。',
  },
  ACCEPTED: {
    label: '已加入',
    tone: 'border-indigo-400/30 bg-indigo-400/10 text-indigo-300',
    description: '你已成功加入 Albert-Robotics 组织。',
  },
};
