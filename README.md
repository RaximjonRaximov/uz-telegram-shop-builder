# TShops — Telegram Mini-Katalog Builder

Small businesses in Uzbekistan can create a Telegram mini-catalog in minutes. Add products, categories, receive orders, and share a link that opens directly inside Telegram.

## Features

- FastAPI backend with JWT auth
- SQLite database
- React + Vite + Tailwind frontend
- Telegram Mini App support (`initData` validation)
- Seller admin panel (products, categories, orders)
- Public storefront with cart and checkout
- Order lifecycle: pending → confirmed → shipped → cancelled

## Run locally

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cd frontend && npm install && npm run build
cd ..
.venv/bin/uvicorn app.main:app --reload
```

Backend runs on `http://localhost:8000`, frontend is served from `app/static`.

### Telegram bot setup

Create a bot with [@BotFather](https://t.me/botfather) and set `BOT_TOKEN` in `.env`. Use your bot username like:

```
https://t.me/your_bot_username?startapp=<shop-slug>
```

## Environment

```bash
cp .env.example .env
```

Edit `.env` with your own `SECRET_KEY` and `BOT_TOKEN`.

## License

MIT
