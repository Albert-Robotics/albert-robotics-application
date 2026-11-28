import { Link, NavLink } from 'react-router-dom';
import type { ReactNode } from 'react';

const navItems = [
  { to: '/', label: '加入申请' },
  { to: '/status', label: '进度查询' },
];

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="app-bg" aria-hidden />
      <div className="app-grid" aria-hidden />

      <header className="sticky top-0 z-30 border-b border-line bg-ink/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5">
          <Link to="/" className="group flex items-center gap-3">
            <span className="relative grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.04]">
              <span className="absolute inset-0 rounded-xl bg-gradient-to-br from-accent/25 to-accent2/25 opacity-0 transition group-hover:opacity-100" />
              <svg viewBox="0 0 64 64" className="relative h-5 w-5">
                <defs>
                  <linearGradient id="logo-grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#22D3EE" />
                    <stop offset="100%" stopColor="#6366F1" />
                  </linearGradient>
                </defs>
                <path
                  d="M32 10 L50 20 V44 L32 54 L14 44 V20 Z"
                  fill="none"
                  stroke="url(#logo-grad)"
                  strokeWidth="3"
                />
                <circle cx="32" cy="32" r="5.5" fill="url(#logo-grad)" />
              </svg>
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-semibold tracking-wide text-white">Albert Robotics</span>
              <span className="text-[11px] uppercase tracking-[0.18em] text-slate-500">
                Membership
              </span>
            </span>
          </Link>

          <nav className="flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm transition ${
                    isActive
                      ? 'bg-white/[0.06] text-white'
                      : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/admin"
              className="ml-2 rounded-lg border border-line px-3 py-2 text-sm text-slate-300 transition hover:border-white/25 hover:text-white"
            >
              管理入口
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative flex-1">{children}</main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Albert Robotics · 内部人员加入申请系统</span>
          <span className="font-mono text-[11px] text-slate-600">
            申请信息仅用于组织成员审核
          </span>
        </div>
      </footer>
    </div>
  );
}
