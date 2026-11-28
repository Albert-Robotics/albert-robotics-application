import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ApiError,
  STATUS_META,
  queryStatus,
  type StatusResult,
} from '../lib/api';

const FLOW = ['提交申请', '审核完成', '邀请已发送', '加入成功'];

function flowIndex(status: StatusResult['status']): number {
  switch (status) {
    case 'PENDING':
      return 0;
    case 'APPROVED':
    case 'REJECTED':
      return 1;
    case 'INVITATION_SENT':
    case 'FAILED':
      return 2;
    case 'ACCEPTED':
      return 3;
    default:
      return 0;
  }
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('zh-CN', { hour12: false });
}

export default function Status() {
  const [email, setEmail] = useState('');
  const [github, setGithub] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<StatusResult | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    if (!email.trim() || !github.trim()) {
      setError('请填写提交申请时使用的邮箱与 GitHub 用户名');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await queryStatus(email.trim().toLowerCase(), github.trim());
      setResult(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '查询失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const meta = result ? STATUS_META[result.status] : null;
  const step = result ? flowIndex(result.status) : 0;

  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-14 sm:py-20">
      <div className="mb-8 text-center">
        <div className="badge mx-auto border-accent/25 bg-accent/10 text-accent">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          申请进度查询
        </div>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-white">
          查询你的申请状态
        </h1>
        <p className="mt-3 text-sm text-slate-400">
          输入提交申请时使用的公司邮箱与 GitHub 用户名。
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 sm:p-7" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="q-email" className="field-label">
              公司邮箱
            </label>
            <input
              id="q-email"
              type="email"
              className="field-input"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError('');
              }}
              autoComplete="email"
            />
          </div>
          <div>
            <label htmlFor="q-github" className="field-label">
              GitHub 用户名
            </label>
            <input
              id="q-github"
              className="field-input font-mono"
              placeholder="octocat"
              value={github}
              onChange={(e) => {
                setGithub(e.target.value);
                setError('');
              }}
              spellCheck={false}
            />
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <button type="submit" className="btn-primary mt-5 w-full" disabled={loading}>
          {loading ? '查询中…' : '查询状态'}
        </button>
      </form>

      {result && meta && (
        <div className="card mt-6 overflow-hidden">
          <div className="border-b border-line p-6 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-slate-500">当前状态</p>
                <div className="mt-2 flex items-center gap-3">
                  <span className={`badge ${meta.tone}`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {meta.label}
                  </span>
                  <span className="font-mono text-xs text-slate-500">
                    @{result.githubUsername}
                  </span>
                </div>
                <p className="mt-3 max-w-md text-sm text-slate-400">{meta.description}</p>
              </div>
              <div className="text-right">
                <p className="font-mono text-[11px] text-slate-600">{result.id}</p>
                <p className="mt-1 text-xs text-slate-500">提交于 {formatTime(result.createdAt)}</p>
              </div>
            </div>

            {result.note && (
              <div className="mt-5 rounded-xl border border-line bg-white/[0.02] px-4 py-3">
                <p className="text-xs font-medium text-slate-400">管理员备注</p>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">{result.note}</p>
              </div>
            )}
          </div>

          <div className="p-6 sm:p-7">
            <div className="flex items-center">
              {FLOW.map((label, index) => {
                const active = index <= step;
                const isRejected = result.status === 'REJECTED';
                return (
                  <div key={label} className="flex flex-1 items-center last:flex-none">
                    <div className="flex flex-col items-center gap-2">
                      <span
                        className={`grid h-7 w-7 place-items-center rounded-full border text-[11px] font-semibold ${
                          isRejected && index === 1
                            ? 'border-rose-400/40 bg-rose-400/15 text-rose-300'
                            : active
                              ? 'border-accent/40 bg-accent/15 text-accent'
                              : 'border-line bg-white/[0.02] text-slate-600'
                        }`}
                      >
                        {isRejected && index === 1 ? '×' : index + 1}
                      </span>
                      <span
                        className={`whitespace-nowrap text-[11px] ${
                          active ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {label}
                      </span>
                    </div>
                    {index < FLOW.length - 1 && (
                      <span
                        className={`mx-2 mb-5 h-px flex-1 ${
                          index < step ? 'bg-accent/40' : 'bg-line'
                        }`}
                        aria-hidden
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-xs text-slate-500">
              <span>最后更新：{formatTime(result.updatedAt)}</span>
              <Link to="/" className="text-accent/90 underline-offset-4 hover:underline">
                返回申请页
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
