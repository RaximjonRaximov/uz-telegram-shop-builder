import { useEffect } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useTelegram } from './hooks/useTelegram';
import { AdminPage } from './pages/AdminPage';
import { HomePage } from './pages/HomePage';
import { StorePage } from './pages/StorePage';

function TelegramRouter() {
  const { startParam } = useTelegram();
  const navigate = useNavigate();

  useEffect(() => {
    if (startParam) {
      // start_param is usually the shop slug
      navigate(`/s/${encodeURIComponent(startParam)}`, { replace: true });
    }
  }, [startParam, navigate]);

  return null;
}

export function App() {
  return (
    <>
      <TelegramRouter />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/admin/*" element={<AdminPage />} />
        <Route path="/s/:slug" element={<StorePage />} />
        <Route path="/:slug" element={<StorePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
