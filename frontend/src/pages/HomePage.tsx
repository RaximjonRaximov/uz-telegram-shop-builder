import { useState } from 'react';
import { Store, MessageCircle, Shield, Zap, ArrowRight, User } from 'lucide-react';
import { AuthModal } from '../components/AuthModal';
import { useAuth } from '../context/AuthContext';

export function HomePage() {
  const { user } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 glass border-b border-[var(--border)]">
        <div className="container-main flex h-16 items-center justify-between">
          <a href="/" className="flex items-center gap-2 font-black text-xl text-primary">
            <Store size={24} /> TShops
          </a>
          <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-[var(--foreground)]/70">
            <a href="#features" className="hover:text-primary">Imkoniyatlar</a>
            <a href="#demo" className="hover:text-primary">Demo</a>
          </nav>
          {user ? (
            <a href="/admin" className="btn-primary py-2 px-4 text-sm">
              <User size={16} /> {user.full_name}
            </a>
          ) : (
            <button onClick={() => setAuthOpen(true)} className="btn-primary py-2 px-4 text-sm">
              Kirish
            </button>
          )}
        </div>
      </header>

      <main>
        <section className="section relative overflow-hidden">
          <div className="container-main grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-tight">
                Telegram uchun <span className="text-gradient">mini-katalog</span> yarating
              </h1>
              <p className="text-lg text-[var(--foreground)]/70 max-w-xl">
                Kichik biznesingiz uchun 5 daqiqada onlayn do'kon oching. Mahsulotlarni qo'shing, buyurtmalarni qabul qiling, Telegram orqali soting.
              </p>
              <div className="flex flex-wrap gap-3">
                <a href="/s/guliston-nonvoy" className="btn-primary">
                  Demo ko'rish <ArrowRight size={18} />
                </a>
                <button onClick={() => setAuthOpen(true)} className="btn-secondary">
                  Bepul boshlash
                </button>
              </div>
            </div>
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20 rounded-[2rem] blur-3xl" />
              <div className="relative card p-6 space-y-4">
                <div className="h-48 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white text-4xl font-black">
                  Sizning do'koningiz
                </div>
                <div className="space-y-2">
                  <div className="h-4 w-3/4 rounded bg-[var(--muted)]" />
                  <div className="h-4 w-1/2 rounded bg-[var(--muted)]" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="h-24 rounded-xl bg-[var(--muted)]" />
                  <div className="h-24 rounded-xl bg-[var(--muted)]" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="section bg-white/50">
          <div className="container-main">
            <h2 className="text-3xl font-black text-center mb-12">Nega aynan TShops?</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { icon: Zap, title: 'Tez ishga tushirish', desc: '5 daqiqada do\'kon yarating' },
                { icon: MessageCircle, title: 'Telegram Mini App', desc: 'Telegram ichida bemalol xarid qilish' },
                { icon: Shield, title: 'Xavfsiz', desc: 'JWT auth va kuchli validatsiya' },
                { icon: Store, title: 'Barcha boshqaruv', desc: 'Mahsulot, kategoriya va buyurtmalar' },
              ].map((f) => (
                <div key={f.title} className="card p-6 space-y-3 hover:shadow-lg transition-shadow">
                  <f.icon className="text-primary" size={28} />
                  <h3 className="font-bold text-lg">{f.title}</h3>
                  <p className="text-sm text-[var(--foreground)]/60">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="demo" className="section">
          <div className="container-main text-center">
            <h2 className="text-3xl font-black mb-6">Bitta tugmani bosib sinab ko'ring</h2>
            <p className="text-[var(--foreground)]/70 mb-8 max-w-xl mx-auto">
              Quyidagi demo do'kon orqali mijoz ko'rinishini sinab ko'ring va o'zingiznikini yarating.
            </p>
            <a href="/s/guliston-nonvoy" className="btn-accent text-lg px-8 py-4">
              Demo do'konga o'tish
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] py-8 text-center text-sm text-[var(--foreground)]/50">
        © 2026 TShops — Telegram mini-katalog builder
      </footer>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
