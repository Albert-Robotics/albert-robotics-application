import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ApiError,
  DEPARTMENTS,
  STATUS_META,
  adminLoginUrl,
  approveApplication,
  clearAdminToken,
  fetchAdminMe,
  getAdminToken,
  inviteApplication,
  listApplications,
  rejectApplication,
  syncApplication,
  type AdminInfo,
  type Application,
  type ApplicationStatus,
} from '../lib/api';

const FILTERS: { value: 'ALL' | ApplicationStatus; label: string }[] = [
  { value: 'ALL', label: '全部' },
  { value: 'PENDING', label: '待审批' },
  { value: 'APPROVED', label: '已通过' },
  { value: 'INVITATION_SENT', label: '邀请已发送' },
  { value: 'ACCEPTED', label: '已加入' },
  { value: 'REJECTED', label: '未通过' },
  { value: 'FAILED', label: '邀请失败' },
];

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('zh-CN', { hour12: false });
}

export default function Admin() {
  const [token, setToken] = useState<string | null>(() => getAdminToken());
  const [me, setMe] = useState<AdminInfo | null>(null);
  const [checking, setChecking] = useState(Boolean(token));
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!token) {
      setChecking(false);
      setMe(null);
      return;
    }
    let alive = true;
    setChecking(true);
    fetchAdminMe()
      .then((info) => {
        if (alive) setMe(info);
      })
      .catch((err) => {
        if (!alive) return;
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          clearAdminToken();
          setToken(null);
          setAuthError(err.status === 403 ? '当前账号不是组织管理员，无权访问。' : '登录已过期，请重新登录。');
        } else {
          setAuthError(err instanceof ApiError ? err.message : '无法连接后端服务');
        }
      })
      .finally(() => {
        if (alive) setChecking(false);
      });
    return () => {
      alive = false;
    };
  }, [token]);

  if (!token) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col justify-center px-5 py-24">
        <div className="card p-8 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-line bg-white/[0.04]">
            <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-200" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49l-.01-1.72c-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.9-.63.07-.62.07-.62 1 .07 1.53 1.05 1.53 1.05.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05a9.4 9.4 0 0 1 5 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.94.68 1.9l-.01 2.81c0 .27.18.6.69.49A10.03 10.03 0 0 0 22 12.23C22 6.58 17.52 2 12 2Z" />
            </svg>
          </span>
          <h1 className="mt-5 text-xl font-semibold text-white">管理员登录</h1>
          <p className="mt-2 text-sm text-slate-400">
            使用 GitHub 账号登录，仅 Albert-Robotics 组织管理员可进入。
          </p>
          {authError && (
            <div className="mt-4 rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">
              {authError}
            </div>
          )}
          <a href={adminLoginUrl()} className="btn-primary mt-6 w-full">
            使用 GitHub 登录
          </a>
          <p className="mt-4 text-xs text-slate-600">仅用于身份校验，不会获取仓库写权限。</p>
        </div>
      </div>
    );
  }

  if (checking) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <span className="font-mono text-sm text-slate-500">正在校验身份…</span>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="mx-auto max-w-md px-5 py-24 text-center">
        <p className="text-sm text-rose-300">{authError || '身份校验失败'}</p>
        <button
          onClick={() => {
            clearAdminToken();
            setToken(null);
          }}
          className="btn-ghost mt-5"
        >
          重新登录
        </button>
      </div>
    );
  }

  return (
    <Dashboard
      me={me}
      onLogout={() => {
        clearAdminToken();
        setToken(null);
      }}
    />
  );
}

interface DialogState {
  app: Application;
  mode: 'approve' | 'reject';
}

function Dashboard({ me, onLogout }: { me: AdminInfo; onLogout: () => void }) {
  const [items, setItems] = useState<Application[]>([]);
  const [filter, setFilter] = useState<'ALL' | ApplicationStatus>('ALL');
  const [keyword, setKeyword] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [dialog, setDialog] = useState<DialogState | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listApplications();
      setItems(data.items);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        onLogout();
        return;
      }
      setError(err instanceof ApiError ? err.message : '加载失败');
    } finally {
      setLoading(false);
    }
  }, [onLogout]);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const counter: Record<string, number> = {};
    for (const item of items) counter[item.status] = (counter[item.status] ?? 0) + 1;
    return counter;
  }, [items]);

  const visible = useMemo(() => {
    const q = query.toLowerCase();
    return items.filter((item) => {
      if (filter !== 'ALL' && item.status !== filter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.githubUsername.toLowerCase().includes(q) ||
        item.phone.includes(q) ||
        item.email.toLowerCase().includes(q)
      );
    });
  }, [items, filter, query]);

  const patchItem = (next: Application) => {
    setItems((prev) => prev.map((item) => (item.id === next.id ? next : item)));
  };

  const handleInvite = async (app: Application) => {
    setBusyId(app.id);
    setError('');
    try {
      const res = await inviteApplication(app.id);
      patchItem({ ...app, status: res.status });
      if (!res.ok && res.message) setError(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '发送邀请失败');
    } finally {
      setBusyId('');
    }
  };

  const handleSync = async (app: Application) => {
    setBusyId(app.id);
    setError('');
    try {
      const res = await syncApplication(app.id);
      patchItem({ ...app, status: res.status });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '同步失败');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Admin Console</p>
          <h1 className="mt-2 text-2xl font-semibold text-white">加入申请管理</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            当前登录：<span className="font-mono text-slate-300">@{me.login}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => void load()} className="btn-ghost">
            刷新
          </button>
          <button onClick={onLogout} className="btn-ghost">
            退出登录
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: '待审批', value: stats.PENDING ?? 0, tone: 'text-amber-300' },
          { label: '已通过', value: stats.APPROVED ?? 0, tone: 'text-emerald-300' },
          { label: '邀请已发送', value: stats.INVITATION_SENT ?? 0, tone: 'text-cyan-300' },
          { label: '已加入', value: stats.ACCEPTED ?? 0, tone: 'text-indigo-300' },
        ].map((card) => (
          <div key={card.label} className="card p-4">
            <p className="text-xs text-slate-500">{card.label}</p>
            <p className={`mt-2 font-mono text-2xl font-semibold ${card.tone}`}>{card.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              onClick={() => setFilter(item.value)}
              className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                filter === item.value
                  ? 'border-accent/40 bg-accent/10 text-accent'
                  : 'border-line text-slate-400 hover:border-white/20 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery(keyword.trim());
          }}
        >
          <input
            className="field-input h-9 w-48 py-1.5 text-sm"
            placeholder="搜索姓名 / 用户名 / 邮箱"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <button type="submit" className="btn-ghost h-9">
            搜索
          </button>
        </form>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="card mt-4 overflow-hidden">
        <div className="hidden grid-cols-[1.6fr_1.1fr_0.9fr_1fr_auto] gap-4 border-b border-line px-5 py-3 text-xs uppercase tracking-wider text-slate-500 md:grid">
          <span>申请人</span>
          <span>团队</span>
          <span>状态</span>
          <span>提交时间</span>
          <span className="text-right">操作</span>
        </div>

        {loading ? (
          <div className="px-5 py-16 text-center font-mono text-sm text-slate-500">加载中…</div>
        ) : visible.length === 0 ? (
          <div className="px-5 py-16 text-center text-sm text-slate-500">暂无符合条件的申请</div>
        ) : (
          <ul className="divide-y divide-line">
            {visible.map((app) => {
              const meta = STATUS_META[app.status];
              const isBusy = busyId === app.id;
              return (
                <li
                  key={app.id}
                  className="grid gap-3 px-5 py-4 transition hover:bg-white/[0.02] md:grid-cols-[1.6fr_1.1fr_0.9fr_1fr_auto] md:items-center md:gap-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-200">
                      {app.name}
                      <span className="ml-2 font-mono text-xs text-slate-500">
                        @{app.githubUsername}
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {app.phone}
                      {app.email ? ` · ${app.email}` : ''}
                    </p>
                  </div>

                  <div className="text-xs text-slate-400">
                    <span className="font-mono">{app.teamSlug || app.department}</span>
                  </div>

                  <div>
                    <span className={`badge ${meta.tone}`}>
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      {meta.label}
                    </span>
                  </div>

                  <div className="font-mono text-xs text-slate-500">{formatTime(app.updatedAt)}</div>

                  <div className="flex justify-start gap-1.5 md:justify-end">
                    {app.status === 'PENDING' && (
                      <>
                        <button
                          onClick={() => setDialog({ app, mode: 'approve' })}
                          className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1.5 text-xs text-emerald-300 transition hover:bg-emerald-400/20"
                        >
                          通过
                        </button>
                        <button
                          onClick={() => setDialog({ app, mode: 'reject' })}
                          className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-2.5 py-1.5 text-xs text-rose-300 transition hover:bg-rose-400/20"
                        >
                          拒绝
                        </button>
                      </>
                    )}
                    {(app.status === 'APPROVED' || app.status === 'FAILED') && (
                      <button
                        onClick={() => void handleInvite(app)}
                        disabled={isBusy}
                        className="rounded-lg border border-accent/30 bg-accent/10 px-2.5 py-1.5 text-xs text-accent transition hover:bg-accent/20 disabled:opacity-50"
                      >
                        {isBusy ? '发送中…' : app.status === 'FAILED' ? '重试邀请' : '发送邀请'}
                      </button>
                    )}
                    {app.status === 'INVITATION_SENT' && (
                      <button
                        onClick={() => void handleSync(app)}
                        disabled={isBusy}
                        className="rounded-lg border border-line px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-white/25 hover:text-white disabled:opacity-50"
                      >
                        {isBusy ? '同步中…' : '同步状态'}
                      </button>
                    )}
                    {app.status === 'ACCEPTED' && (
                      <span className="px-1 text-xs text-slate-600">已加入</span>
                    )}
                    {app.status === 'REJECTED' && (
                      <span className="px-1 text-xs text-slate-600">—</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {dialog && (
        <ActionDialog
          state={dialog}
          onClose={() => setDialog(null)}
          onUpdated={(next) => {
            patchItem(next);
            setDialog(null);
          }}
          onError={(message) => setError(message)}
        />
      )}
    </div>
  );
}

function ActionDialog({
  state,
  onClose,
  onUpdated,
  onError,
}: {
  state: DialogState;
  onClose: () => void;
  onUpdated: (app: Application) => void;
  onError: (message: string) => void;
}) {
  const { app, mode } = state;
  const [team, setTeam] = useState(app.teamSlug || app.department);
  const [note, setNote] = useState(app.note || '');
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const next =
        mode === 'approve'
          ? await approveApplication(app.id, team, note.trim() || undefined)
          : await rejectApplication(app.id, note.trim() || undefined);
      onUpdated(next);
    } catch (err) {
      onError(err instanceof ApiError ? err.message : '操作失败');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-ink/80 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div className="card relative w-full max-w-lg p-6">
        <h3 className="text-lg font-semibold text-white">
          {mode === 'approve' ? '通过申请' : '拒绝申请'}
        </h3>
        <p className="mt-1 text-sm text-slate-500">
          {app.name} · <span className="font-mono">@{app.githubUsername}</span>
        </p>

        <div className="mt-4 grid gap-2 rounded-xl border border-line bg-white/[0.02] p-3.5 text-sm">
          <p className="text-xs text-slate-500">联系方式</p>
          <p className="font-mono text-slate-300">{app.phone || '未填写'}</p>
          <p className="truncate text-xs text-slate-500">{app.email || '未填写邮箱'}</p>
          <p className="mt-1 text-xs text-slate-500">
            意向团队：<span className="font-mono text-slate-300">{app.department}</span>
          </p>
        </div>

        <form onSubmit={submit} className="mt-5 space-y-4">
          {mode === 'approve' ? (
            <div>
              <label htmlFor="team" className="field-label">
                加入团队
              </label>
              <select
                id="team"
                className="field-input"
                value={team}
                onChange={(e) => setTeam(e.target.value)}
              >
                {DEPARTMENTS.map((dep) => (
                  <option key={dep.value} value={dep.value} className="bg-panel">
                    {dep.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label htmlFor="note" className="field-label">
                拒绝原因（将展示给申请人）
              </label>
              <textarea
                id="note"
                className="field-input min-h-[90px]"
                placeholder="请简要说明原因，便于申请人了解结果。"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={300}
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="btn-ghost">
              取消
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? '提交中…' : mode === 'approve' ? '确认通过' : '确认拒绝'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
