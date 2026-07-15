"""Telegram Mini App initData validation helpers."""
from __future__ import annotations

import hashlib
import hmac
import time
import urllib.parse
from typing import Dict, Optional

from app.core.config import settings


def _check_string(data: Dict[str, str]) -> str:
    """Build the data-check-string used by Telegram WebApp validation."""
    pairs = []
    for k, v in data.items():
        if k == "hash":
            continue
        pairs.append(f"{k}={v}")
    return "\n".join(sorted(pairs))


def validate_init_data(init_data: str) -> Optional[Dict[str, str]]:
    """Validate Telegram WebApp initData. Returns parsed params if valid, else None."""
    bot_token = settings.bot_token
    if not bot_token:
        # Development mode: skip validation, just parse.
        parsed = urllib.parse.parse_qs(init_data)
        return {k: v[0] for k, v in parsed.items()}

    parsed = urllib.parse.parse_qs(init_data)
    data = {k: v[0] for k, v in parsed.items()}
    if "hash" not in data:
        return None

    received_hash = data["hash"]
    data_check_string = _check_string(data)
    secret_key = hmac.new(b"WebAppData", bot_token.encode("utf-8"), hashlib.sha256).digest()
    expected_hash = hmac.new(secret_key, data_check_string.encode("utf-8"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected_hash, received_hash):
        return None

    auth_date = data.get("auth_date")
    if auth_date:
        try:
            age = int(time.time()) - int(auth_date)
            if age > 86400:
                return None
        except ValueError:
            return None

    return data


def get_telegram_user(init_data: str) -> Optional[Dict]:
    """Extract telegram user JSON from initData if valid."""
    data = validate_init_data(init_data)
    if not data:
        return None
    user_raw = data.get("user")
    if not user_raw:
        return None
    import json

    try:
        return json.loads(user_raw)
    except json.JSONDecodeError:
        return None
