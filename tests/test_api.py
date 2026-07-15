"""API smoke tests."""
from __future__ import annotations


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_public_shop(client):
    r = client.get("/api/public/shops/guliston-nonvoy")
    assert r.status_code == 200
    data = r.json()
    assert data["slug"] == "guliston-nonvoy"
    assert len(data["products"]) > 0


def test_list_products_by_shop(client):
    r = client.get("/api/shops/1/products")
    assert r.status_code == 200
    assert len(r.json()) > 0


def test_auth_register_login_me(client):
    r = client.post(
        "/api/auth/register",
        json={"email": "test@tshops.uz", "password": "testpass123", "full_name": "Test User"},
    )
    assert r.status_code == 201
    token = r.json()["access_token"]

    r = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert r.json()["email"] == "test@tshops.uz"

    r = client.post("/api/auth/login", json={"email": "test@tshops.uz", "password": "testpass123"})
    assert r.status_code == 200
    assert "access_token" in r.json()


def test_order_flow(client):
    product = client.get("/api/shops/1/products").json()[0]
    r = client.post(
        "/api/orders",
        json={
            "shop_id": 1,
            "items": [{"product_id": product["id"], "quantity": 2}],
            "customer_name": "Ali",
            "customer_phone": "+998901234567",
            "delivery_address": "Toshkent",
        },
    )
    assert r.status_code == 201
    order = r.json()
    assert order["total"] == product["price"] * 2
    assert order["status"] == "pending"

    # register a user to manage the order
    reg = client.post(
        "/api/auth/register",
        json={"email": "owner2@tshops.uz", "password": "testpass123", "full_name": "Owner"},
    ).json()
    token = reg["access_token"]

    # This user does not own the demo shop, so listing orders should fail.
    r = client.get("/api/shops/1/orders", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 404


def test_create_shop_and_product(client):
    reg = client.post(
        "/api/auth/register",
        json={"email": "seller@tshops.uz", "password": "testpass123", "full_name": "Seller"},
    ).json()
    token = reg["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    r = client.post(
        "/api/shops",
        json={"name": "Test Shop", "slug": "test-shop", "currency": "UZS"},
        headers=headers,
    )
    assert r.status_code == 201
    shop_id = r.json()["id"]

    r = client.post(
        f"/api/shops/{shop_id}/categories",
        json={"name": "Main", "sort_order": 1},
        headers=headers,
    )
    assert r.status_code == 201
    category_id = r.json()["id"]

    r = client.post(
        f"/api/shops/{shop_id}/products",
        json={"name": "Product A", "price": 10000, "stock": 10, "category_id": category_id},
        headers=headers,
    )
    assert r.status_code == 201
    product_id = r.json()["id"]

    r = client.put(
        f"/api/products/{product_id}",
        json={"name": "Product A Updated", "price": 12000, "stock": 8, "category_id": category_id},
        headers=headers,
    )
    assert r.status_code == 200
    assert r.json()["name"] == "Product A Updated"

    r = client.delete(f"/api/products/{product_id}", headers=headers)
    assert r.status_code == 204


def test_order_status_update(client):
    product = client.get("/api/shops/1/products").json()[0]
    order = client.post(
        "/api/orders",
        json={"shop_id": 1, "items": [{"product_id": product["id"], "quantity": 1}]},
    ).json()

    r = client.patch(f"/api/orders/{order['id']}/status", json={"status": "confirmed"})
    # Public users cannot update status without auth.
    assert r.status_code == 401
