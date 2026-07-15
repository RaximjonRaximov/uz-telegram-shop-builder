"""API routes for the Telegram shop builder."""
from __future__ import annotations

import re
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.auth import create_access_token, get_current_active_user, get_password_hash, verify_password
from app.core.config import settings
from app.core.security import escape_like, sanitize_q
from app.db import get_db
from app.models import Category, Order, OrderItem, Product, Shop, User
from app.schemas import (
    CategoryCreate,
    CategoryResponse,
    OrderCreate,
    OrderResponse,
    OrderStatusUpdate,
    ProductCreate,
    ProductFilter,
    ProductResponse,
    PublicShopResponse,
    ShopCreate,
    ShopResponse,
    TokenResponse,
    UserLogin,
    UserRegister,
    UserResponse,
)
from app.telegram.webapp import get_telegram_user

api_router = APIRouter(prefix=settings.api_prefix)


@api_router.get("/health", include_in_schema=False)
def health():
    return {"status": "ok", "time": datetime.utcnow().isoformat()}


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------


@api_router.post("/auth/register", response_model=TokenResponse, status_code=201)
def register(data: UserRegister, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Bu email allaqachon ro'yxatdan o'tgan")
    if data.phone and db.query(User).filter(User.phone == data.phone).first():
        raise HTTPException(status_code=400, detail="Bu telefon raqam allaqachon ishlatilgan")
    user = User(
        email=data.email,
        phone=data.phone,
        full_name=data.full_name,
        hashed_password=get_password_hash(data.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    access_token = create_access_token({"sub": str(user.id)})
    return TokenResponse(
        access_token=access_token,
        expires_in=settings.access_token_expire_minutes * 60,
        user=UserResponse.model_validate(user),
    )


@api_router.post("/auth/login", response_model=TokenResponse)
def login(data: UserLogin, db: Session = Depends(get_db)):
    email = data.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Email yoki parol noto'g'ri")
    access_token = create_access_token({"sub": str(user.id)})
    return TokenResponse(
        access_token=access_token,
        expires_in=settings.access_token_expire_minutes * 60,
        user=UserResponse.model_validate(user),
    )


@api_router.get("/auth/me", response_model=UserResponse)
def me(current_user: User = Depends(get_current_active_user)):
    return UserResponse.model_validate(current_user)


@api_router.post("/auth/telegram", response_model=TokenResponse)
def telegram_login(init_data: str, db: Session = Depends(get_db)):
    tuser = get_telegram_user(init_data)
    if not tuser or "id" not in tuser:
        raise HTTPException(status_code=401, detail="Telegram ma'lumotlari noto'g'ri")
    telegram_id = str(tuser["id"])
    user = db.query(User).filter(User.telegram_id == telegram_id).first()
    if not user:
        # Auto-create a Telegram-linked user
        email = f"tg_{telegram_id}@tshops.uz"
        user = User(
            email=email,
            full_name=tuser.get("first_name", "Telegram user"),
            hashed_password=get_password_hash("telegram_oauth"),
            telegram_id=telegram_id,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    access_token = create_access_token({"sub": str(user.id)})
    return TokenResponse(
        access_token=access_token,
        expires_in=settings.access_token_expire_minutes * 60,
        user=UserResponse.model_validate(user),
    )


# ---------------------------------------------------------------------------
# Shops
# ---------------------------------------------------------------------------


@api_router.post("/shops", response_model=ShopResponse, status_code=201)
def create_shop(data: ShopCreate, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    existing = db.query(Shop).filter(Shop.slug == data.slug).first()
    if existing:
        raise HTTPException(status_code=400, detail="Bu slug allaqachon olingan")
    shop = Shop(owner_id=current_user.id, **data.model_dump())
    db.add(shop)
    db.commit()
    db.refresh(shop)
    return ShopResponse.model_validate(shop)


@api_router.get("/shops", response_model=List[ShopResponse])
def list_shops(current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    return db.query(Shop).filter(Shop.owner_id == current_user.id, Shop.is_active == 1).order_by(Shop.created_at.desc()).all()


@api_router.get("/shops/{shop_id}", response_model=ShopResponse)
def get_shop(shop_id: int, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    shop = db.query(Shop).filter(Shop.id == shop_id, Shop.owner_id == current_user.id).first()
    if not shop:
        raise HTTPException(status_code=404, detail="Do'kon topilmadi")
    return ShopResponse.model_validate(shop)


@api_router.put("/shops/{shop_id}", response_model=ShopResponse)
def update_shop(shop_id: int, data: ShopCreate, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    shop = db.query(Shop).filter(Shop.id == shop_id, Shop.owner_id == current_user.id).first()
    if not shop:
        raise HTTPException(status_code=404, detail="Do'kon topilmadi")
    for k, v in data.model_dump().items():
        setattr(shop, k, v)
    db.commit()
    db.refresh(shop)
    return ShopResponse.model_validate(shop)


@api_router.delete("/shops/{shop_id}", status_code=204)
def delete_shop(shop_id: int, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    shop = db.query(Shop).filter(Shop.id == shop_id, Shop.owner_id == current_user.id).first()
    if not shop:
        raise HTTPException(status_code=404, detail="Do'kon topilmadi")
    shop.is_active = 0
    db.commit()
    return None


# ---------------------------------------------------------------------------
# Categories
# ---------------------------------------------------------------------------


def _require_shop_owner(shop_id: int, user: User, db: Session) -> Shop:
    shop = db.query(Shop).filter(Shop.id == shop_id, Shop.owner_id == user.id).first()
    if not shop:
        raise HTTPException(status_code=404, detail="Do'kon topilmadi yoki sizga tegishli emas")
    return shop


@api_router.post("/shops/{shop_id}/categories", response_model=CategoryResponse, status_code=201)
def create_category(shop_id: int, data: CategoryCreate, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    _require_shop_owner(shop_id, current_user, db)
    cat = Category(shop_id=shop_id, **data.model_dump())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return CategoryResponse.model_validate(cat)


@api_router.get("/shops/{shop_id}/categories", response_model=List[CategoryResponse])
def list_categories(shop_id: int, db: Session = Depends(get_db)):
    return db.query(Category).filter(Category.shop_id == shop_id).order_by(Category.sort_order, Category.name).all()


@api_router.put("/categories/{category_id}", response_model=CategoryResponse)
def update_category(category_id: int, data: CategoryCreate, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Kategoriya topilmadi")
    _require_shop_owner(cat.shop_id, current_user, db)
    cat.name = data.name
    cat.sort_order = data.sort_order
    db.commit()
    db.refresh(cat)
    return CategoryResponse.model_validate(cat)


@api_router.delete("/categories/{category_id}", status_code=204)
def delete_category(category_id: int, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    cat = db.query(Category).filter(Category.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Kategoriya topilmadi")
    _require_shop_owner(cat.shop_id, current_user, db)
    db.delete(cat)
    db.commit()
    return None


# ---------------------------------------------------------------------------
# Products
# ---------------------------------------------------------------------------


@api_router.post("/shops/{shop_id}/products", response_model=ProductResponse, status_code=201)
def create_product(shop_id: int, data: ProductCreate, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    _require_shop_owner(shop_id, current_user, db)
    product = Product(shop_id=shop_id, **data.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)
    return ProductResponse.model_validate(product)


@api_router.get("/shops/{shop_id}/products", response_model=List[ProductResponse])
def list_products(
    shop_id: int,
    category_id: Optional[int] = Query(None),
    q: Optional[str] = Query(None, max_length=100),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    query = db.query(Product).filter(Product.shop_id == shop_id, Product.is_active == 1)
    if category_id:
        query = query.filter(Product.category_id == category_id)
    if q:
        raw = sanitize_q(q)
        if raw:
            pattern = f"%{escape_like(raw)}%"
            query = query.filter(
                (Product.name.ilike(pattern, escape="\\"))
                | (Product.description.ilike(pattern, escape="\\"))
            )
    return query.order_by(Product.created_at.desc()).offset(skip).limit(limit).all()


@api_router.get("/products/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id, Product.is_active == 1).first()
    if not product:
        raise HTTPException(status_code=404, detail="Mahsulot topilmadi")
    return ProductResponse.model_validate(product)


@api_router.put("/products/{product_id}", response_model=ProductResponse)
def update_product(product_id: int, data: ProductCreate, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Mahsulot topilmadi")
    _require_shop_owner(product.shop_id, current_user, db)
    for k, v in data.model_dump().items():
        setattr(product, k, v)
    db.commit()
    db.refresh(product)
    return ProductResponse.model_validate(product)


@api_router.delete("/products/{product_id}", status_code=204)
def delete_product(product_id: int, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Mahsulot topilmadi")
    _require_shop_owner(product.shop_id, current_user, db)
    product.is_active = 0
    db.commit()
    return None


# ---------------------------------------------------------------------------
# Public storefront
# ---------------------------------------------------------------------------


@api_router.get("/public/shops/{slug}", response_model=PublicShopResponse)
def public_shop(slug: str, db: Session = Depends(get_db)):
    shop = db.query(Shop).filter(Shop.slug == slug, Shop.is_active == 1).first()
    if not shop:
        raise HTTPException(status_code=404, detail="Do'kon topilmadi")
    # Eager load categories and products
    categories = db.query(Category).filter(Category.shop_id == shop.id).order_by(Category.sort_order, Category.name).all()
    products = db.query(Product).filter(Product.shop_id == shop.id, Product.is_active == 1).order_by(Product.created_at.desc()).all()
    data = ShopResponse.model_validate(shop).model_dump()
    data["categories"] = [CategoryResponse.model_validate(c).model_dump() for c in categories]
    data["products"] = [ProductResponse.model_validate(p).model_dump() for p in products]
    return PublicShopResponse(**data)


# ---------------------------------------------------------------------------
# Orders
# ---------------------------------------------------------------------------


_ORDER_TRANSITIONS = {
    "pending": {"confirmed", "cancelled"},
    "confirmed": {"shipped", "cancelled"},
    "shipped": {"cancelled"},
    "cancelled": set(),
}


@api_router.post("/orders", response_model=OrderResponse, status_code=201)
def create_order(data: OrderCreate, db: Session = Depends(get_db)):
    shop = db.query(Shop).filter(Shop.id == data.shop_id, Shop.is_active == 1).first()
    if not shop:
        raise HTTPException(status_code=404, detail="Do'kon topilmadi")
    if not data.items:
        raise HTTPException(status_code=400, detail="Buyurtma kamida bitta mahsulotni o'z ichiga olishi kerak")

    order = Order(
        shop_id=data.shop_id,
        customer_name=data.customer_name,
        customer_phone=data.customer_phone,
        customer_telegram_id=data.customer_telegram_id,
        delivery_address=data.delivery_address,
        notes=data.notes,
        status="pending",
        total=0.0,
    )
    db.add(order)
    db.flush()

    total = 0.0
    for item in data.items:
        product = db.query(Product).filter(Product.id == item.product_id, Product.shop_id == data.shop_id, Product.is_active == 1).first()
        if not product:
            raise HTTPException(status_code=400, detail=f"Mahsulot topilmadi: ID {item.product_id}")
        if item.quantity > product.stock:
            raise HTTPException(status_code=400, detail=f"Omborda yetarli emas: {product.name}")
        line_total = product.price * item.quantity
        total += line_total
        db.add(OrderItem(order_id=order.id, product_id=product.id, quantity=item.quantity, unit_price=product.price))
        product.stock -= item.quantity

    order.total = total
    db.commit()
    db.refresh(order)
    return OrderResponse.model_validate(order)


@api_router.get("/shops/{shop_id}/orders", response_model=List[OrderResponse])
def list_orders(shop_id: int, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    _require_shop_owner(shop_id, current_user, db)
    return db.query(Order).filter(Order.shop_id == shop_id).order_by(Order.created_at.desc()).all()


@api_router.get("/orders/{order_id}", response_model=OrderResponse)
def get_order(order_id: int, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Buyurtma topilmadi")
    _require_shop_owner(order.shop_id, current_user, db)
    return OrderResponse.model_validate(order)


@api_router.patch("/orders/{order_id}/status", response_model=OrderResponse)
def update_order_status(order_id: int, payload: OrderStatusUpdate, current_user: User = Depends(get_current_active_user), db: Session = Depends(get_db)):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Buyurtma topilmadi")
    _require_shop_owner(order.shop_id, current_user, db)

    allowed = _ORDER_TRANSITIONS.get(order.status, set())
    if payload.status not in allowed:
        raise HTTPException(status_code=400, detail=f"Holat o'zgarishi mumkin emas")
    order.status = payload.status
    db.commit()
    db.refresh(order)
    return OrderResponse.model_validate(order)
