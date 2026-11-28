import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, DEPARTMENTS, submitApplication } from '../lib/api';
import Turnstile from '../components/Turnstile';

interface FormState {
  name: string;
  githubUsername: string;
  email: string;
  department: string;
  reason: string;
}

type Errors = Partial<Record<keyof FormState, string>>;

const GITHUB_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const initialForm: FormState = {
  name: '',
  githubUsername: '',
  email: '',
  department: '',
  reason: '',
};

export default function Apply() {
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<Errors>({});
  const [turnstileToken, setTurnstileToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const update = (key: keyof FormState) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setServerError('');
  };

  const handleToken = useCallback((token: string) => setTurnstileToken(token), []);

  const validate = (): boolean => {
    const next: Errors = {};
    if (form.name.trim().length < 2) next.name = '请输入真实姓名（至少 2 个字符）';
    if (form.name.trim().length > 40) next.name = '姓名不能超过 40 个字符';

    if (!form.githubUsername.trim()) next.githubUsername = '请输入 GitHub 用户名';
    else if (!GITHUB_RE.test(form.githubUsername.trim()))
      next.githubUsername = 'GitHub 用户名格式不正确（不含 @，1-39 位字母、数字或连字符）';

    if (!form.email.trim()) next.email = '请输入公司邮箱';
    else if (!EMAIL_RE.test(form.email.trim())) next.email = '邮箱格式不正确';

    if (!form.department) next.department = '请选择申请加入的团队';

    const reason = form.reason.trim();
    if (reason.length < 20) next.reason = '请至少填写 20 个字符，说明你的背景与加入意愿';
    if (reason.length > 1000) next.reason = '申请原因不能超过 1000 个字符';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!validate()) return;

    setSubmitting(true);
    setServerError('');
    try {
      const result = await submitApplication({
        name: form.name.trim(),
        githubUsername: form.githubUsername.trim(),
        email: form.email.trim().toLowerCase(),
        department: form.department,
        reason: form.reason.trim(),
        turnstileToken: turnstileToken || undefined,
      });
      navigate('/success', {
        state: {
          id: result.id,
          name: form.name.trim(),
          githubUsername: form.githubUsername.trim(),
          email: form.email.trim().toLowerCase(),
        },
      });
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : '提交失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:py-20">
      <section className="lg:pt-6">
        <div className="badge border-accent/25 bg-accent/10 text-accent">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          Albert-Robotics · 成员招募
        </div>

        <h1 className="mt-6 text-4xl font-semibold leading-[1.15] tracking-tight text-white sm:text-5xl">
          加入 Albert Robotics
          <br />
          <span className="bg-gradient-to-r from-accent to-accent2 bg-clip-text text-transparent">
            一起构建下一代机器人系统
          </span>
        </h1>

        <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-slate-400">
          提交申请后，组织管理员将在 1-3 个工作日内完成审核。审核通过后，系统会向你的
          GitHub 账号发送组织邀请，确认即可开始协作。
        </p>

        <ul className="mt-9 space-y-4">
          {[
            { title: '统一入口', desc: '一次填写，自动进入审批队列，全程可追踪。' },
            { title: '透明进度', desc: '随时通过邮箱 + GitHub 用户名查询当前状态。' },
            { title: '自动邀请', desc: '审核通过后自动发送 GitHub 组织邀请，无需人工转达。' },
          ].map((item) => (
            <li key={item.title} className="flex gap-3.5">
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-accent/25 bg-accent/10">
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-accent" fill="none">
                  <path
                    d="M3 8.5 6.2 11.7 13 4.9"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <div>
                <p className="text-sm font-medium text-slate-200">{item.title}</p>
                <p className="mt-0.5 text-sm text-slate-500">{item.desc}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap items-center gap-3 text-xs text-slate-500">
          <span className="rounded-full border border-line px-3 py-1 font-mono">5 个技术团队</span>
          <span className="rounded-full border border-line px-3 py-1 font-mono">1-3 个工作日</span>
          <Link to="/status" className="text-accent/90 underline-offset-4 hover:underline">
            已提交？查询进度 →
          </Link>
        </div>
      </section>

      <section className="card p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">加入申请表</h2>
            <p className="mt-1 text-sm text-slate-500">所有字段均为必填项</p>
          </div>
          <span className="font-mono text-[11px] text-slate-600">FORM / 01</span>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="name" className="field-label">
              姓名 <span className="text-rose-400">*</span>
            </label>
            <input
              id="name"
              className="field-input"
              placeholder="请输入真实姓名"
              value={form.name}
              onChange={update('name')}
              autoComplete="name"
              maxLength={40}
            />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="github" className="field-label">
              GitHub 用户名 <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-mono text-sm text-slate-500">
                @
              </span>
              <input
                id="github"
                className="field-input pl-9 font-mono"
                placeholder="octocat"
                value={form.githubUsername}
                onChange={update('githubUsername')}
                autoComplete="off"
                spellCheck={false}
                maxLength={39}
              />
            </div>
            {errors.githubUsername && <p className="field-error">{errors.githubUsername}</p>}
          </div>

          <div>
            <label htmlFor="email" className="field-label">
              公司邮箱 <span className="text-rose-400">*</span>
            </label>
            <input
              id="email"
              type="email"
              className="field-input"
              placeholder="you@company.com"
              value={form.email}
              onChange={update('email')}
              autoComplete="email"
            />
            {errors.email && <p className="field-error">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="department" className="field-label">
              申请加入团队 <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <select
                id="department"
                className="field-input appearance-none pr-10"
                value={form.department}
                onChange={update('department')}
              >
                <option value="" disabled className="bg-panel">
                  请选择团队
                </option>
                {DEPARTMENTS.map((dep) => (
                  <option key={dep.value} value={dep.value} className="bg-panel">
                    {dep.label}
                  </option>
                ))}
              </select>
              <svg
                viewBox="0 0 16 16"
                className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                fill="none"
              >
                <path d="M4 6.5 8 10.5 12 6.5" stroke="currentColor" strokeWidth="1.6" />
              </svg>
            </div>
            {errors.department && <p className="field-error">{errors.department}</p>}
          </div>

          <div>
            <label htmlFor="reason" className="field-label">
              申请原因 <span className="text-rose-400">*</span>
            </label>
            <textarea
              id="reason"
              className="field-input min-h-[110px] resize-y"
              placeholder="简要介绍你的技术背景、过往项目，以及希望加入的原因。"
              value={form.reason}
              onChange={update('reason')}
              maxLength={1000}
            />
            <div className="mt-1.5 flex items-center justify-between">
              {errors.reason ? (
                <p className="text-xs text-rose-400">{errors.reason}</p>
              ) : (
                <span className="text-xs text-slate-600">建议 50-300 字</span>
              )}
              <span className="font-mono text-[11px] text-slate-600">
                {form.reason.length}/1000
              </span>
            </div>
          </div>

          <Turnstile onToken={handleToken} />

          {serverError && (
            <div className="rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">
              {serverError}
            </div>
          )}

          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? (
              <>
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
                  <path
                    d="M21 12a9 9 0 0 0-9-9"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
                提交中…
              </>
            ) : (
              '提交申请'
            )}
          </button>

          <p className="text-center text-xs leading-relaxed text-slate-600">
            提交即表示同意将上述信息用于 Albert Robotics 成员审核。
          </p>
        </form>
      </section>
    </div>
  );
}
