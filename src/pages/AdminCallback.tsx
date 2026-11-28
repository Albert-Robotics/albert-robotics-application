import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { setAdminToken } from '../lib/api';

export default function AdminCallback() {
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(location.hash.replace(/^#/, ''));
    const token = params.get('token');
    const message = params.get('error');

    if (token) {
      setAdminToken(token);
      navigate('/admin', { replace: true });
      return;
    }

    setError(message ? decodeURIComponent(message) : '登录回调缺少凭证，请重新登录。');
  }, [location.hash, navigate]);

  return (
    <div className="mx-auto flex min-h-[50vh] w-full max-w-md flex-col items-center justify-center px-5 py-20 text-center">
      {error ? (
        <>
          <p className="text-sm text-rose-300">{error}</p>
          <Link to="/admin" className="btn-ghost mt-6">
            返回登录
          </Link>
        </>
      ) : (
        <span className="font-mono text-sm text-slate-500">正在完成登录…</span>
      )}
    </div>
  );
}
