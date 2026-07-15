export interface User {
  id: number;
  email: string;
  full_name: string;
  phone?: string;
  telegram_id?: string;
  created_at: string;
}

export interface Category {
  id: number;
  shop_id: number;
  name: string;
  sort_order: number;
}

export interface Product {
  id: number;
  shop_id: number;
  category_id?: number;
  category?: Category;
  name: string;
  description?: string;
  price: number;
  currency: string;
  image_url?: string;
  stock: number;
  is_active: number;
  created_at: string;
  updated_at?: string;
}

export interface Shop {
  id: number;
  owner_id: number;
  name: string;
  slug: string;
  description?: string;
  logo_url?: string;
  currency: string;
  theme: string;
  contact_phone?: string;
  contact_telegram?: string;
  is_active: number;
  created_at: string;
  updated_at?: string;
  categories?: Category[];
  products?: Product[];
}

export interface OrderItem {
  id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  product?: Product;
}

export interface Order {
  id: number;
  shop_id: number;
  customer_name?: string;
  customer_phone?: string;
  customer_telegram_id?: string;
  status: 'pending' | 'confirmed' | 'shipped' | 'cancelled';
  total: number;
  delivery_address?: string;
  notes?: string;
  created_at: string;
  updated_at?: string;
  items: OrderItem[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}
