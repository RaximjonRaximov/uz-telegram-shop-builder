"""Seed demo data for the Telegram shop builder."""
from __future__ import annotations

from app.core.auth import get_password_hash
from app.db import SessionLocal
from app.models import Category, Order, OrderItem, Product, Shop, User


def seed_all():
    db = SessionLocal()
    try:
        if db.query(User).first():
            return

        user = User(
            email="demo@tshops.uz",
            full_name="Demo Sotuvchi",
            hashed_password=get_password_hash("demopass123"),
            phone="+998901234567",
        )
        db.add(user)
        db.flush()

        shop = Shop(
            owner_id=user.id,
            name="Guliston Nonvoy",
            slug="guliston-nonvoy",
            description="Shahar markazidagi yangi va sifatli non mahsulotlari.",
            currency="UZS",
            theme="indigo",
            contact_phone="+998901234567",
            contact_telegram="@guliston_nonvoy",
            is_active=1,
        )
        db.add(shop)
        db.flush()

        categories = [
            Category(shop_id=shop.id, name="Non mahsulotlari", sort_order=1),
            Category(shop_id=shop.id, name="Shirinliklar", sort_order=2),
            Category(shop_id=shop.id, name="Ichimliklar", sort_order=3),
        ]
        db.add_all(categories)
        db.flush()

        products = [
            Product(shop_id=shop.id, category_id=categories[0].id, name="Tandir noni", description="Mazali tandir noni, 500 g", price=8000, stock=50, image_url="https://placehold.co/640x480/e2e8f0/1e293b?text=Tandir"),
            Product(shop_id=shop.id, category_id=categories[0].id, name="Patir", description="Qatlamli patir non", price=12000, stock=30, image_url="https://placehold.co/640x480/e2e8f0/1e293b?text=Patir"),
            Product(shop_id=shop.id, category_id=categories[1].id, name="Medovik tort", description="Asal bilan tayyorlangan medovik", price=45000, stock=10, image_url="https://placehold.co/640x480/e2e8f0/1e293b?text=Medovik"),
            Product(shop_id=shop.id, category_id=categories[2].id, name="Moxito", description="Yengil ichimlik", price=18000, stock=20, image_url="https://placehold.co/640x480/e2e8f0/1e293b?text=Moxito"),
        ]
        db.add_all(products)
        db.commit()
    finally:
        db.close()
