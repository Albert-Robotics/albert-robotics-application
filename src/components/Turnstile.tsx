import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        options: {
          sitekey: string;
          theme?: 'light' | 'dark' | 'auto';
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
        }
      ) => string;
    };
  }
}

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

/**
 * Cloudflare Turnstile 人机校验。
 * 未配置 VITE_TURNSTILE_SITE_KEY 时不渲染，后端也允许在未启用状态下提交。
 */
export default function Turnstile({ onToken }: { onToken: (token: string) => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const callback = useRef(onToken);
  callback.current = onToken;

  useEffect(() => {
    if (!SITE_KEY || !holder.current) return;
    let disposed = false;

    const render = () => {
      if (disposed || !window.turnstile || !holder.current) return;
      holder.current.innerHTML = '';
      window.turnstile.render(holder.current, {
        sitekey: SITE_KEY,
        theme: 'dark',
        callback: (token) => callback.current(token),
        'expired-callback': () => callback.current(''),
      });
    };

    const existing = document.querySelector<HTMLScriptElement>('script[data-turnstile]');
    if (window.turnstile) {
      render();
    } else if (existing) {
      existing.addEventListener('load', render);
    } else {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.dataset.turnstile = 'true';
      script.addEventListener('load', render);
      document.head.appendChild(script);
    }

    return () => {
      disposed = true;
    };
  }, []);

  if (!SITE_KEY) return null;
  return <div ref={holder} className="mt-1 min-h-[65px]" />;
}
