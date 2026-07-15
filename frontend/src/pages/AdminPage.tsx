import { useEffect, useState } from 'react';
import { Package, Plus, LayoutGrid, ShoppingBag, Settings, LogOut, Store, Trash2, Check, X } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { AuthModal } from '../components/AuthModal';
import { formatPrice } from '../lib/utils';
import type { Category, Order, Product, Shop } from '../types';

type Tab = 'products' | 'categories' | 'orders' | 'settings';

const EMPTY_PRODUCT = { name: '', description: '', price: 0, stock: 0, image_url: '', category_id: undefined as number | undefined };
const EMPTY_CATEGORY = { name: '', sort_order: 0 };
const EMPTY_SHOP = { name: '', slug: '', description: '', logo_url: '', currency: 'UZS', theme: 'indigo', contact_phone: '', contact_telegram: '' };

export function AdminPage() {
  const { user, logout } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [shops, setShops] = useState<Shop[]>([]);
  const [activeShop, setActiveShop] = useState<Shop | null>(null);
  const [tab, setTab] = useState<Tab>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [categoryForm, setCategoryForm] = useState(EMPTY_CATEGORY);
  const [shopForm, setShopForm] = useState(EMPTY_SHOP);
  const [loading, setLoading] = useState(true);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  useEffect(() => {
    if (!user) {
      setAuthOpen(true);
      setLoading(false);
      return;
    }
    fetchShops();
  }, [user]);

  useEffect(() => {
    if (!activeShop) return;
    fetchProducts();
    fetchCategories();
    fetchOrders();
  }, [activeShop]);

  const fetchShops = async () => {
    try {
      const { data } = await api.get('/shops');
      setShops(data);
      if (data.length > 0) setActiveShop(data[0]);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    if (!activeShop) return;
    const { data } = await api.get(`/shops/${activeShop.id}/products`);
    setProducts(data);
  };

  const fetchCategories = async () => {
    if (!activeShop) return;
    const { data } = await api.get(`/shops/${activeShop.id}/categories`);
    setCategories(data);
  };

  const fetchOrders = async () => {
    if (!activeShop) return;
    const { data } = await api.get(`/shops/${activeShop.id}/orders`);
    setOrders(data);
  };

  const handleShopCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data } = await api.post('/shops', shopForm);
    setShops([...shops, data]);
    setActiveShop(data);
    setShopForm(EMPTY_SHOP);
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShop) return;
    const payload = { ...productForm, price: Number(productForm.price), stock: Number(productForm.stock) };
    if (editingProduct) {
      await api.put(`/products/${editingProduct.id}`, payload);
    } else {
      await api.post(`/shops/${activeShop.id}/products`, payload);
    }
    setProductForm(EMPTY_PRODUCT);
    setEditingProduct(null);
    fetchProducts();
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShop) return;
    await api.post(`/shops/${activeShop.id}/categories`, categoryForm);
    setCategoryForm(EMPTY_CATEGORY);
    fetchCategories();
  };

  const deleteProduct = async (id: number) => {
    if (!confirm('Mahsulotni o\'chirmoqchimisiz?')) return;
    await api.delete(`/products/${id}`);
    fetchProducts();
  };

  const deleteCategory = async (id: number) => {
    if (!confirm('Kategoriyani o\'chirmoqchimisiz?')) return;
    await api.delete(`/categories/${id}`);
    fetchCategories();
  };

  const updateOrderStatus = async (id: number, status: string) => {
    await api.patch(`/orders/${id}/status`, { status });
    fetchOrders();
  };

  if (!user) {
    return <AuthModal open={authOpen} onClose={() => {}} />;
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Yuklanmoqda...</div>;
  }

  if (!activeShop) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <form onSubmit={handleShopCreate} className="w-full max-w-md card p-6 space-y-4">
          <h2 className="text-2xl font-black">Do'kon yaratish</h2>
          <input
            type="text"
            placeholder="Do'kon nomi"
            required
            value={shopForm.name}
            onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })}
            className="input"
          />
          <input
            type="text"
            placeholder="Slug (masalan: my-shop)"
            required
            value={shopForm.slug}
            onChange={(e) => setShopForm({ ...shopForm, slug: e.target.value })}
            className="input"
          />
          <textarea
            placeholder="Tavsif"
            value={shopForm.description}
            onChange={(e) => setShopForm({ ...shopForm, description: e.target.value })}
            className="input min-h-[100px] resize-none"
          />
          <input
            type="text"
            placeholder="Telefon"
            value={shopForm.contact_phone}
            onChange={(e) => setShopForm({ ...shopForm, contact_phone: e.target.value })}
            className="input"
          />
          <button type="submit" className="btn-primary w-full">Yaratish</button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-white border-r border-[var(--border)] p-4 space-y-2">
        <div className="flex items-center gap-2 font-black text-xl text-primary px-3 py-2">
          <Store size={24} /> TShops
        </div>
        <div className="px-3 py-2">
          <div className="text-xs font-bold text-[var(--foreground)]/50 uppercase tracking-wider">Do'konlar</div>
          <select
            value={activeShop.id}
            onChange={(e) => setActiveShop(shops.find((s) => s.id === Number(e.target.value)) || null)}
            className="input mt-1"
          >
            {shops.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
        <nav className="space-y-1 pt-2">
          {[
            { id: 'products', label: 'Mahsulotlar', icon: Package },
            { id: 'categories', label: 'Kategoriyalar', icon: LayoutGrid },
            { id: 'orders', label: 'Buyurtmalar', icon: ShoppingBag },
            { id: 'settings', label: 'Sozlamalar', icon: Settings },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as Tab)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                tab === t.id ? 'bg-primary text-white' : 'hover:bg-[var(--muted)] text-[var(--foreground)]/70'
              }`}
            >
              <t.icon size={18} /> {t.label}
            </button>
          ))}
        </nav>
        <div className="pt-4 border-t border-[var(--border)]">
          <div className="px-3 text-sm font-bold truncate">{user.full_name}</div>
          <button onClick={logout} className="w-full mt-2 flex items-center gap-2 px-3 py-2 text-sm font-bold text-red-600 hover:bg-red-50 rounded-xl">
            <LogOut size={18} /> Chiqish
          </button>
        </div>
      </aside>

      <main className="flex-1 p-6 overflow-auto">
        {tab === 'products' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-black">Mahsulotlar</h2>
            <form onSubmit={handleProductSubmit} className="card p-5 grid sm:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Nomi"
                required
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                className="input"
              />
              <select
                value={productForm.category_id || ''}
                onChange={(e) => setProductForm({ ...productForm, category_id: e.target.value ? Number(e.target.value) : undefined })}
                className="input"
              >
                <option value="">Kategoriyasiz</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input
                type="number"
                placeholder="Narx"
                required
                min={0}
                value={productForm.price}
                onChange={(e) => setProductForm({ ...productForm, price: Number(e.target.value) })}
                className="input"
              />
              <input
                type="number"
                placeholder="Ombor"
                required
                min={0}
                value={productForm.stock}
                onChange={(e) => setProductForm({ ...productForm, stock: Number(e.target.value) })}
                className="input"
              />
              <input
                type="text"
                placeholder="Rasm URL"
                value={productForm.image_url}
                onChange={(e) => setProductForm({ ...productForm, image_url: e.target.value })}
                className="input sm:col-span-2"
              />
              <textarea
                placeholder="Tavsif"
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                className="input min-h-[80px] resize-none sm:col-span-2"
              />
              <div className="sm:col-span-2 flex gap-2">
                <button type="submit" className="btn-primary">
                  <Plus size={18} /> {editingProduct ? 'Yangilash' : 'Qo\'shish'}
                </button>
                {editingProduct && (
                  <button
                    type="button"
                    onClick={() => { setEditingProduct(null); setProductForm(EMPTY_PRODUCT); }}
                    className="btn-secondary"
                  >
                    Bekor qilish
                  </button>
                )}
              </div>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map((p) => (
                <div key={p.id} className="card p-4 flex gap-4 items-start">
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} className="w-20 h-20 rounded-xl object-cover bg-[var(--muted)]" />
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-[var(--muted)] flex items-center justify-center text-2xl font-black text-[var(--foreground)]/20">
                      {p.name[0]}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold truncate">{p.name}</h3>
                    <p className="text-sm text-[var(--foreground)]/60 line-clamp-2">{p.description}</p>
                    <p className="text-primary font-black mt-1">{formatPrice(p.price, activeShop.currency)}</p>
                    <div className="flex gap-2 mt-2">
                      <button
                        onClick={() => { setEditingProduct(p); setProductForm({ ...p, description: p.description || '', image_url: p.image_url || '', category_id: p.category_id || undefined }); }}
                        className="text-xs font-bold text-primary hover:underline"
                      >
                        Tahrirlash
                      </button>
                      <button onClick={() => deleteProduct(p.id)} className="text-xs font-bold text-red-600 hover:underline">
                        O'chirish
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'categories' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-black">Kategoriyalar</h2>
            <form onSubmit={handleCategorySubmit} className="card p-5 flex flex-col sm:flex-row gap-4">
              <input
                type="text"
                placeholder="Kategoriya nomi"
                required
                value={categoryForm.name}
                onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                className="input flex-1"
              />
              <input
                type="number"
                placeholder="Tartib"
                value={categoryForm.sort_order}
                onChange={(e) => setCategoryForm({ ...categoryForm, sort_order: Number(e.target.value) })}
                className="input w-28"
              />
              <button type="submit" className="btn-primary">
                <Plus size={18} /> Qo‘shish
              </button>
            </form>
            <div className="space-y-2">
              {categories.map((c) => (
                <div key={c.id} className="card p-4 flex items-center justify-between">
                  <div className="font-bold">{c.name}</div>
                  <button onClick={() => deleteCategory(c.id)} className="text-red-600 font-bold text-sm flex items-center gap-1">
                    <Trash2 size={16} /> O'chirish
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-black">Buyurtmalar</h2>
            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div>
                      <span className="font-black text-lg">#{o.id}</span>
                      <span className="ml-3 text-sm text-[var(--foreground)]/60">{new Date(o.created_at).toLocaleString('uz-UZ')}</span>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                      o.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                      o.status === 'confirmed' ? 'bg-blue-100 text-blue-700' :
                      o.status === 'shipped' ? 'bg-green-100 text-green-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {o.status}
                    </span>
                  </div>
                  <div className="text-sm text-[var(--foreground)]/70 mb-2">
                    <div><strong>{o.customer_name}</strong> — {o.customer_phone}</div>
                    <div>Manzil: {o.delivery_address || "Yo'q"}</div>
                    <div>Izoh: {o.notes || "Yo'q"}</div>
                  </div>
                  <ul className="text-sm mb-3 space-y-1">
                    {o.items.map((item) => (
                      <li key={item.id} className="flex justify-between">
                        <span>{item.product?.name} × {item.quantity}</span>
                        <span className="font-bold">{formatPrice(item.unit_price * item.quantity, activeShop.currency)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
                    <span className="text-xl font-black text-primary">{formatPrice(o.total, activeShop.currency)}</span>
                    <div className="flex gap-2">
                      {o.status === 'pending' && (
                        <button onClick={() => updateOrderStatus(o.id, 'confirmed')} className="btn-primary py-2 px-3 text-xs">
                          <Check size={14} /> Tasdiqlash
                        </button>
                      )}
                      {o.status === 'confirmed' && (
                        <button onClick={() => updateOrderStatus(o.id, 'shipped')} className="btn-primary py-2 px-3 text-xs">
                          Yetkazildi
                        </button>
                      )}
                      {(o.status === 'pending' || o.status === 'confirmed') && (
                        <button onClick={() => updateOrderStatus(o.id, 'cancelled')} className="btn-secondary py-2 px-3 text-xs text-red-600 border-red-200 hover:bg-red-50">
                          <X size={14} /> Bekor
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-black">Sozlamalar</h2>
            <div className="card p-5 space-y-2 text-sm text-[var(--foreground)]/70">
              <p><strong>Do'kon slug:</strong> {activeShop.slug}</p>
              <p><strong>Public URL:</strong> <a href={`/s/${activeShop.slug}`} className="text-primary font-bold underline">/s/{activeShop.slug}</a></p>
              <p><strong>Telegram Mini App link:</strong> <code className="bg-[var(--muted)] px-2 py-1 rounded">https://t.me/&lt;bot_username&gt;?startapp={activeShop.slug}</code></p>
              <p className="text-xs text-[var(--foreground)]/50">Botingiz nomini va start_parametrini yuqoridagi linkga qo'ying.</p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
