import { useEffect, useState } from 'react';

interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
}

interface TelegramWebApp {
  ready: () => void;
  expand: () => void;
  initData: string;
  initDataUnsafe: {
    user?: TelegramUser;
    start_param?: string;
    query_id?: string;
  };
  BackButton: { show: () => void; hide: () => void; onClick: (cb: () => void) => void };
  MainButton: { show: () => void; hide: () => void; setText: (text: string) => void };
}

export function useTelegram() {
  const [tg, setTg] = useState<TelegramWebApp | null>(null);
  const [user, setUser] = useState<TelegramUser | null>(null);
  const [startParam, setStartParam] = useState<string | null>(null);

  useEffect(() => {
    const w = window as any;
    const app = w.Telegram?.WebApp as TelegramWebApp | undefined;
    if (app) {
      app.ready();
      app.expand();
      setTg(app);
      setUser(app.initDataUnsafe?.user || null);
      setStartParam(app.initDataUnsafe?.start_param || null);
    }
  }, []);

  return { tg, user, startParam };
}
