#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Генератор персональной одноразовой ссылки на отзыв.

Использование:
    python scripts/make-review-link.py "Сайт для салона" --company "Салон «Вдохновение»"

Что делает:
    1. Создаёт случайный одноразовый токен (18 байт, URL-safe).
    2. Сохраняет запись в _review_tokens.jsonl (НЕ в git, см. .gitignore):
       проект, компания, дата создания, срок жизни 30 дней, флаг used.
    3. Печатает ссылку https://ai-deryabin.ru/otzyv/?t=<токен>.

Форма на /otzyv/ валидирует токен на сервере (когда серверная часть
подключена) и гасит его после первой отправки.
"""
import argparse
import json
import secrets
import sys
import time
from pathlib import Path

STORE = Path(__file__).resolve().parent.parent / "_review_tokens.jsonl"
LIFETIME_DAYS = 30
BASE_URL = "https://ai-deryabin.ru"


def main() -> int:
    ap = argparse.ArgumentParser(description="Одноразовая ссылка на отзыв")
    ap.add_argument("project", help="Название проекта (подставится в форму)")
    ap.add_argument("--company", default="", help="Компания заказчика (необязательно)")
    ap.add_argument("--days", type=int, default=LIFETIME_DAYS, help="Срок жизни токена")
    args = ap.parse_args()

    token = secrets.token_urlsafe(18)
    rec = {
        "token": token,
        "project": args.project,
        "company": args.company,
        "created": int(time.time()),
        "expires": int(time.time()) + args.days * 86400,
        "used": False,
    }
    STORE.parent.mkdir(exist_ok=True)
    with STORE.open("a", encoding="utf-8") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")

    print(f"Ссылка для заказчика ({args.project}):")
    print(f"{BASE_URL}/otzyv/?t={token}")
    print(f"Токен жив {args.days} дней, одноразовый.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
