"""SQLAlchemy ORM models."""
from __future__ import annotations

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import relationship

from app.db import Base


class TimestampMixin:
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class User(Base, TimestampMixin):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(150), nullable=False, unique=True, index=True)
    phone = Column(String(50), nullable=True, unique=True, index=True)
    full_name = Column(String(150), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    telegram_id = Column(String(50), nullable=True, unique=True, index=True)
    is_active = Column(Integer, default=1)

    shops = relationship("Shop", back_populates="owner", lazy="dynamic")


class Shop(Base, TimestampMixin):
    __tablename__ = "shops"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    name = Column(String(150), nullable=False)
    slug = Column(String(150), nullable=False, unique=True, index=True)
    description = Column(Text, nullable=True)
    logo_url = Column(String(500), nullable=True)
    currency = Column(String(10), default="UZS")
    theme = Column(String(30), default="indigo")
    contact_phone = Column(String(50), nullable=True)
    contact_telegram = Column(String(100), nullable=True)
    is_active = Column(Integer, default=1)

    owner = relationship("User", back_populates="shops")
    categories = relationship("Category", back_populates="shop", lazy="dynamic", cascade="all, delete-orphan")
    products = relationship("Product", back_populates="shop", lazy="dynamic")
    orders = relationship("Order", back_populates="shop", lazy="dynamic")


class Category(Base, TimestampMixin):
    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    sort_order = Column(Integer, default=0)

    shop = relationship("Shop", back_populates="categories")
    products = relationship("Product", back_populates="category", lazy="dynamic")


class Product(Base, TimestampMixin):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=False, index=True)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=True, index=True)
    name = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    price = Column(Float, nullable=False)
    currency = Column(String(10), default="UZS")
    image_url = Column(String(500), nullable=True)
    stock = Column(Integer, default=0)
    is_active = Column(Integer, default=1)

    shop = relationship("Shop", back_populates="products")
    category = relationship("Category", back_populates="products")
    order_items = relationship("OrderItem", back_populates="product", lazy="dynamic")


class Order(Base, TimestampMixin):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    shop_id = Column(Integer, ForeignKey("shops.id"), nullable=False, index=True)
    customer_name = Column(String(150), nullable=True)
    customer_phone = Column(String(50), nullable=True)
    customer_telegram_id = Column(String(50), nullable=True)
    status = Column(String(30), nullable=False, default="pending")  # pending | confirmed | shipped | cancelled
    total = Column(Float, nullable=False, default=0.0)
    delivery_address = Column(String(500), nullable=True)
    notes = Column(Text, nullable=True)

    shop = relationship("Shop", back_populates="orders")
    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base, TimestampMixin):
    __tablename__ = "order_items"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    quantity = Column(Integer, nullable=False, default=1)
    unit_price = Column(Float, nullable=False)

    order = relationship("Order", back_populates="items")
    product = relationship("Product", back_populates="order_items")
