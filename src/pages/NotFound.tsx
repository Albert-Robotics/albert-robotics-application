import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[55vh] w-full max-w-md flex-col items-center justify-center px-5 text-center">
      <p className="font-mono text-6xl font-semibold text-white/10">404</p>
      <h1 className="mt-4 text-xl font-semibold text-white">页面不存在</h1>
      <p className="mt-2 text-sm text-slate-500">链接可能已失效，或者地址输入有误。</p>
      <Link to="/" className="btn-primary mt-7">
        返回首页
      </Link>
    </div>
  );
}
