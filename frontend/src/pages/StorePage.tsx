import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Minus, Plus, ShoppingCart, Trash2, User, MapPin, Phone, MessageSquare, Check, ArrowLeft } from 'lucide-react';
import { api } from '../lib/api';
import { formatPrice } from '../lib/utils';
import { useTelegram } from '../hooks/useTelegram';
import type { CartItem, Product, Shop } from '../types';

export function StorePage() {
  const { slug } = useParams<{ slug: string }>();
  const { user: tUser } = useTelegram();
  const [shop, setShop] = useState<Shop | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [orderDone, setOrderDone] = useState(false);
  const [orderForm, setOrderForm] = useState({
    customer_name: tUser?.first_name || '',
    customer_phone: '',
    customer_telegram_id: tUser?.username || '',
    delivery_address: '',
    notes: '',
  });

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api.get(`/public/shops/${encodeURIComponent(slug)}`)
      .then((r) => setShop(r.data))
      .catch(() => setError('Do\'kon topilmadi'))
      .finally(() => setLoading(false));
  }, [slug]);

  const products = useMemo(() => {
    if (!shop) return [];
    if (!activeCategory) return shop.products || [];
    return (shop.products || []).filter((p) => p.category_id === activeCategory);
  }, [shop, activeCategory]);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) => (i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { product, quantity: 1 }];
    });
    setCartOpen(true);
  };

  const updateQty = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === productId ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const total = cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0);

  const submitOrder = async () => {
    if (!shop || cart.length === 0) return;
    try {
      await api.post('/orders', {
        shop_id: shop.id,
        items: cart.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
        ...orderForm,
      });
      setCart([]);
      setCartOpen(false);
      setOrderDone(true);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Buyurtma yuborishda xatolik');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-[var(--foreground)]/50">
        Yuklanmoqda...
      </div>
    );
  }

  if (error || !shop) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-black mb-2">Do'kon topilmadi</h1>
        <p className="text-[var(--foreground)]/60 mb-6">{error || "Bunday do'kon mavjud emas"}</p>
        <a href="/" className="btn-primary">Bosh sahifa</a>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <header className="bg-primary text-white">
        <div className="container-main py-6">
          <a href="/" className="inline-flex items-center gap-1 text-sm font-bold opacity-80 hover:opacity-100 mb-4">
            <ArrowLeft size={16} /> Bosh sahifa
          </a>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black">{shop.name}</h1>
              <p className="text-white/80 mt-1 max-w-xl">{shop.description}</p>
            </div>
            {shop.logo_url && (
              <img src={shop.logo_url} alt={shop.name} className="w-16 h-16 rounded-2xl object-cover bg-white/20" />
            )}
          </div>
          {shop.contact_phone && (
            <a href={`tel:${shop.contact_phone}`} className="inline-block mt-4 text-sm font-bold underline decoration-white/40">
              {shop.contact_phone}
            </a>
          )}
        </div>
      </header>

      {orderDone ? (
        <div className="container-main section text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center">
            <Check size={40} />
          </div>
          <h2 className="text-2xl font-black mb-2">Buyurtma qabul qilindi!</h2>
          <p className="text-[var(--foreground)]/60">Sotuvchi tez orada siz bilan bog'lanadi.</p>
          <button onClick={() => setOrderDone(false)} className="btn-primary mt-6">Yana buyurtma</button>
        </div>
      ) : (
        <main className="container-main section space-y-8">
          <div className="flex gap-2 overflow-x-auto pb-2">
            <button
              onClick={() => setActiveCategory(null)}
              className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-colors ${
                activeCategory === null ? 'bg-primary text-white' : 'bg-white border border-[var(--border)] hover:bg-[var(--muted)]'
              }`}
            >
              Barchasi
            </button>
            {(shop.categories || []).map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveCategory(c.id)}
                className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-colors ${
                  activeCategory === c.id ? 'bg-primary text-white' : 'bg-white border border-[var(--border)] hover:bg-[var(--muted)]'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((p) => (
              <div key={p.id} className="card overflow-hidden flex flex-col">
                <div className="h-48 bg-[var(--muted)] relative">
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--foreground)]/20 text-4xl font-black">
                      {p.name[0]}
                    </div>
                  )}
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <h3 className="font-bold text-lg">{p.name}</h3>
                  <p className="text-sm text-[var(--foreground)]/60 line-clamp-2 mb-3">{p.description}</p>
                  <div className="mt-auto flex items-center justify-between">
                    <span className="text-xl font-black text-primary">{formatPrice(p.price, shop.currency)}</span>
                    <button
                      onClick={() => addToCart(p)}
                      disabled={p.stock <= 0}
                      className="btn-primary py-2 px-4 text-sm disabled:opacity-50"
                    >
                      <Plus size={16} /> Savat
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </main>
      )}

      {cart.length > 0 && !cartOpen && (
        <button
          onClick={() => setCartOpen(true)}
          className="fixed bottom-6 right-6 z-50 btn-primary shadow-2xl rounded-full px-6"
        >
          <ShoppingCart size={20} /> {cart.reduce((a, i) => a + i.quantity, 0)}
        </button>
      )}

      {cartOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="absolute inset-0 bg-[var(--foreground)]/40 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
          <div className="relative w-full sm:w-full sm:max-w-md card p-6 shadow-2xl rounded-t-3xl sm:rounded-3xl max-h-[85vh] overflow-y-auto">
            <h2 className="text-xl font-black mb-4 flex items-center gap-2">
              <ShoppingCart size={22} /> Savat
            </h2>
            <div className="space-y-3 mb-4">
              {cart.map((item) => (
                <div key={item.product.id} className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--muted)]">
                  <div className="flex-1">
                    <div className="font-bold">{item.product.name}</div>
                    <div className="text-sm text-[var(--foreground)]/60">
                      {formatPrice(item.product.price, shop?.currency)} × {item.quantity}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQty(item.product.id, -1)} className="p-1 rounded-lg bg-white border border-[var(--border)]">
                      <Minus size={14} />
                    </button>
                    <span className="w-6 text-center font-bold">{item.quantity}</span>
                    <button onClick={() => updateQty(item.product.id, 1)} className="p-1 rounded-lg bg-white border border-[var(--border)]">
                      <Plus size={14} />
                    </button>
                    <button onClick={() => updateQty(item.product.id, -item.quantity)} className="p-1 text-red-500 ml-1">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 mb-4">
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--foreground)]/40" size={16} />
                <input
                  type="text"
                  placeholder="Ismingiz"
                  value={orderForm.customer_name}
                  onChange={(e) => setOrderForm({ ...orderForm, customer_name: e.target.value })}
                  className="input pl-10"
                />
              </div>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--foreground)]/40" size={16} />
                <input
                  type="tel"
                  placeholder="Telefon"
                  value={orderForm.customer_phone}
                  onChange={(e) => setOrderForm({ ...orderForm, customer_phone: e.target.value })}
                  className="input pl-10"
                />
              </div>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--foreground)]/40" size={16} />
                <input
                  type="text"
                  placeholder="Yetkazib berish manzili"
                  value={orderForm.delivery_address}
                  onChange={(e) => setOrderForm({ ...orderForm, delivery_address: e.target.value })}
                  className="input pl-10"
                />
              </div>
              <div className="relative">
                <MessageSquare className="absolute left-3 top-3 text-[var(--foreground)]/40" size={16} />
                <textarea
                  placeholder="Izoh (ixtiyoriy)"
                  value={orderForm.notes}
                  onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                  className="input pl-10 min-h-[80px] resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between py-3 border-t border-[var(--border)]">
              <span className="font-bold text-[var(--foreground)]/70">Jami</span>
              <span className="text-2xl font-black text-primary">{formatPrice(total, shop?.currency)}</span>
            </div>

            <button onClick={submitOrder} disabled={cart.length === 0} className="btn-primary w-full mt-2">
              Buyurtma berish
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
