import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

interface SuccessState {
  id?: string;
  name?: string;
  githubUsername?: string;
  email?: string;
}

const steps = [
  { title: '申请已提交', desc: '信息已安全写入审核队列。', done: true },
  { title: '管理员审核', desc: '通常在 1-3 个工作日内完成。', done: false },
  { title: '接收 GitHub 邀请', desc: '审核通过后自动向你发送组织邀请。', done: false },
  { title: '确认加入', desc: '在 GitHub 通知中接受邀请即可。', done: false },
];

export default function ApplySuccess() {
  const { state } = useLocation();
  const info = (state ?? {}) as SuccessState;
  const [copied, setCopied] = useState(false);

  const copyId = async () => {
    if (!info.id) return;
    try {
      await navigator.clipboard.writeText(info.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (!info.id) {
    return (
      <div className="mx-auto w-full max-w-xl px-5 py-24 text-center">
        <h1 className="text-2xl font-semibold text-white">暂无提交记录</h1>
        <p className="mt-3 text-sm text-slate-400">请先填写加入申请表，或前往进度查询页面查看状态。</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/" className="btn-primary">
            去填写申请
          </Link>
          <Link to="/status" className="btn-ghost">
            查询进度
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-14 sm:py-20">
      <div className="card p-7 sm:p-9">
        <div className="flex items-center gap-4">
          <span className="grid h-12 w-12 place-items-center rounded-2xl border border-emerald-400/30 bg-emerald-400/10">
            <svg viewBox="0 0 24 24" className="h-6 w-6 text-emerald-400" fill="none">
              <path
                d="M5 12.5 9.5 17 19 7.5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <div>
            <h1 className="text-xl font-semibold text-white">申请提交成功</h1>
            <p className="mt-1 text-sm text-slate-400">
              我们已收到
              {info.name ? ` ${info.name} ` : '你'}
              的申请，请留意后续状态变化。
            </p>
          </div>
        </div>

        <div className="mt-7 rounded-xl border border-line bg-white/[0.02] p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-widest text-slate-500">申请编号</p>
              <p className="mt-1 truncate font-mono text-sm text-slate-200">{info.id}</p>
            </div>
            <button type="button" onClick={copyId} className="btn-ghost shrink-0 py-1.5 text-xs">
              {copied ? '已复制' : '复制'}
            </button>
          </div>
          {info.githubUsername && (
            <p className="mt-3 border-t border-line pt-3 text-xs text-slate-500">
              关联账号：<span className="font-mono text-slate-300">@{info.githubUsername}</span>
            </p>
          )}
        </div>

        <ol className="mt-8 space-y-0">
          {steps.map((step, index) => (
            <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
              {index < steps.length - 1 && (
                <span className="absolute left-[11px] top-6 h-full w-px bg-line" aria-hidden />
              )}
              <span
                className={`relative z-10 mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[11px] font-semibold ${
                  step.done
                    ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300'
                    : 'border-line bg-white/[0.03] text-slate-500'
                }`}
              >
                {step.done ? '✓' : index + 1}
              </span>
              <div className="pt-0.5">
                <p className={`text-sm font-medium ${step.done ? 'text-slate-200' : 'text-slate-400'}`}>
                  {step.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link to="/status" className="btn-primary flex-1">
            查询申请进度
          </Link>
          <Link to="/" className="btn-ghost flex-1">
            再提交一份
          </Link>
        </div>
      </div>
    </div>
  );
}
