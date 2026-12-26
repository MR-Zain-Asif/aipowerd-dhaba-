"""Storage abstraction supporting Supabase PostgREST and local SQLite."""
import json
import logging
import os
import sqlite3
from typing import Protocol

import httpx

from app import config
from app.database import connect
from app.errors import DhabaError, UsernameTaken
from app.schemas import CharpaiBookingOut, DishOut, OrderOut

logger = logging.getLogger(__name__)
_DATA_DIR = "/tmp" if os.getenv("VERCEL") else os.path.dirname(os.path.dirname(__file__))
_NOTES_FILE = os.path.join(_DATA_DIR, "order_notes.json")


def _load_notes() -> dict[int, str]:
    try:
        with open(_NOTES_FILE, encoding="utf-8") as f:
            raw = json.load(f)
            return {int(k): v for k, v in raw.items()}
    except Exception:
        return {}


def _save_note(order_id: int, note: str) -> None:
    if not note:
        return
    _ORDER_NOTES[order_id] = note
    try:
        with open(_NOTES_FILE, "w", encoding="utf-8") as f:
            json.dump({str(k): v for k, v in _ORDER_NOTES.items()}, f, indent=2)
    except Exception as exc:
        logger.warning("Could not persist order_notes.json: %s", exc)


_ORDER_NOTES: dict[int, str] = _load_notes()


class DataStore(Protocol):
    def create_user(self, username: str, password_hash: str) -> int: ...
    def get_user_by_username(self, username: str) -> dict | None: ...
    def get_user_by_id(self, user_id: int) -> dict | None: ...
    def get_menu(self) -> list[DishOut]: ...
    def get_dish(self, name: str) -> DishOut | None: ...
    def create_order(
        self, user_id: int, dish: str, quantity: int, total: int, note: str = ""
    ) -> OrderOut: ...
    def orders_of_user(self, user_id: int) -> list[OrderOut]: ...
    def orders_with_status(self, status: str) -> list[OrderOut]: ...
    def set_order_status(self, order_id: int, status: str) -> None: ...
    def all_orders(self) -> list[OrderOut]: ...
    def seed_menu(self, items: list[tuple[str, int, float]]) -> None: ...
    def create_charpai_booking(
        self,
        user_id: int,
        username: str,
        charpai_number: int,
        zone: str,
        location: str,
        payment_method: str,
        amount: int,
        created_at: str,
    ) -> CharpaiBookingOut: ...
    def charpai_bookings_of(self, user_id: int) -> list[CharpaiBookingOut]: ...


class SqliteStore:
    """Local SQLite store using managed connections."""

    def create_user(self, username: str, password_hash: str) -> int:
        try:
            with connect() as db:
                cur = db.execute(
                    "INSERT INTO users (username, password_hash) VALUES (?, ?)",
                    (username, password_hash),
                )
                return int(cur.lastrowid)
        except sqlite3.IntegrityError as exc:
            raise UsernameTaken(username) from exc

    def get_user_by_username(self, username: str) -> dict | None:
        with connect() as db:
            row = db.execute(
                "SELECT id, username, password_hash FROM users WHERE username = ?",
                (username,),
            ).fetchone()
        return dict(row) if row else None

    def get_user_by_id(self, user_id: int) -> dict | None:
        with connect() as db:
            row = db.execute(
                "SELECT id, username FROM users WHERE id = ?",
                (user_id,),
            ).fetchone()
        return dict(row) if row else None

    def get_menu(self) -> list[DishOut]:
        with connect() as db:
            rows = db.execute("SELECT name, price, cook_seconds FROM menu").fetchall()
        return [DishOut(**dict(r)) for r in rows]

    def get_dish(self, name: str) -> DishOut | None:
        with connect() as db:
            row = db.execute(
                "SELECT name, price, cook_seconds FROM menu WHERE name = ?",
                (name,),
            ).fetchone()
        return DishOut(**dict(row)) if row else None

    def create_order(
        self, user_id: int, dish: str, quantity: int, total: int, note: str = ""
    ) -> OrderOut:
        with connect() as db:
            cur = db.execute(
                "INSERT INTO orders (user_id, dish, quantity, total, status, note) VALUES (?, ?, ?, ?, ?, ?)",
                (user_id, dish, quantity, total, "placed", note),
            )
            order_id = int(cur.lastrowid)
        return OrderOut(
            id=order_id,
            user_id=user_id,
            dish=dish,
            quantity=quantity,
            total=total,
            status="placed",
            note=note,
        )

    def orders_of_user(self, user_id: int) -> list[OrderOut]:
        with connect() as db:
            rows = db.execute(
                "SELECT id, user_id, dish, quantity, total, status, note FROM orders WHERE user_id = ? ORDER BY id DESC",
                (user_id,),
            ).fetchall()
        return [OrderOut(**dict(r)) for r in rows]

    def orders_with_status(self, status: str) -> list[OrderOut]:
        with connect() as db:
            rows = db.execute(
                "SELECT id, user_id, dish, quantity, total, status, note FROM orders WHERE status = ? ORDER BY id",
                (status,),
            ).fetchall()
        return [OrderOut(**dict(r)) for r in rows]

    def set_order_status(self, order_id: int, status: str) -> None:
        with connect() as db:
            db.execute("UPDATE orders SET status = ? WHERE id = ?", (status, order_id))

    def all_orders(self) -> list[OrderOut]:
        with connect() as db:
            rows = db.execute(
                "SELECT id, user_id, dish, quantity, total, status, note FROM orders ORDER BY id"
            ).fetchall()
        return [OrderOut(**dict(r)) for r in rows]

    def seed_menu(self, items: list[tuple[str, int, float]]) -> None:
        with connect() as db:
            db.executemany(
                "INSERT OR REPLACE INTO menu (name, price, cook_seconds) VALUES (?, ?, ?)",
                items,
            )

    def create_charpai_booking(
        self,
        user_id: int,
        username: str,
        charpai_number: int,
        zone: str,
        location: str,
        payment_method: str,
        amount: int,
        created_at: str,
    ) -> CharpaiBookingOut:
        with connect() as db:
            cur = db.execute(
                """INSERT INTO charpai_bookings
                   (user_id, username, charpai_number, zone, location, payment_method, amount, status, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, 'paid', ?)""",
                (user_id, username, charpai_number, zone, location, payment_method, amount, created_at),
            )
            bid = int(cur.lastrowid)
        return CharpaiBookingOut(
            id=bid,
            user_id=user_id,
            username=username,
            charpai_number=charpai_number,
            zone=zone,
            location=location,
            payment_method=payment_method,
            amount=amount,
            status="paid",
            created_at=created_at,
        )

    def charpai_bookings_of(self, user_id: int) -> list[CharpaiBookingOut]:
        with connect() as db:
            rows = db.execute(
                """SELECT id, user_id, username, charpai_number, zone, location, payment_method, amount, status, created_at
                   FROM charpai_bookings WHERE user_id = ? ORDER BY id DESC""",
                (user_id,),
            ).fetchall()
        return [CharpaiBookingOut(**dict(r)) for r in rows]


class SupabaseStore:
    """Supabase PostgREST store using SUPABASE_URL and SUPABASE_SECRET_KEY."""

    def __init__(self, url: str, key: str):
        self.base_url = url.rstrip("/") + "/rest/v1"
        self.headers = {
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }

    def _request(self, method: str, path: str, **kwargs) -> httpx.Response:
        extra_headers = kwargs.pop("headers", {})
        res = httpx.request(
            method,
            f"{self.base_url}{path}",
            headers={**self.headers, **extra_headers},
            timeout=10.0,
            **kwargs,
        )
        if res.status_code == 404 or (
            res.status_code == 400 and "PGRST205" in res.text
        ):
            raise DhabaError(
                "Supabase tables not found. Run backend/supabase_schema.sql in Supabase SQL Editor."
            )
        return res

    def create_user(self, username: str, password_hash: str) -> int:
        res = self._request(
            "POST",
            "/users",
            json={"username": username, "password_hash": password_hash},
        )
        if res.status_code == 409:
            raise UsernameTaken(username)
        res.raise_for_status()
        return int(res.json()[0]["id"])

    def get_user_by_username(self, username: str) -> dict | None:
        res = self._request(
            "GET",
            "/users",
            params={"username": f"eq.{username}", "select": "id,username,password_hash"},
        )
        res.raise_for_status()
        rows = res.json()
        return rows[0] if rows else None

    def get_user_by_id(self, user_id: int) -> dict | None:
        res = self._request(
            "GET",
            "/users",
            params={"id": f"eq.{user_id}", "select": "id,username"},
        )
        res.raise_for_status()
        rows = res.json()
        return rows[0] if rows else None

    def get_menu(self) -> list[DishOut]:
        res = self._request(
            "GET", "/menu", params={"select": "name,price,cook_seconds"}
        )
        res.raise_for_status()
        return [DishOut(**r) for r in res.json()]

    def get_dish(self, name: str) -> DishOut | None:
        res = self._request(
            "GET",
            "/menu",
            params={"name": f"eq.{name}", "select": "name,price,cook_seconds"},
        )
        res.raise_for_status()
        rows = res.json()
        return DishOut(**rows[0]) if rows else None

    def create_order(
        self, user_id: int, dish: str, quantity: int, total: int, note: str = ""
    ) -> OrderOut:
        res = self._request(
            "POST",
            "/orders",
            json={
                "user_id": user_id,
                "dish": dish,
                "quantity": quantity,
                "total": total,
                "status": "placed",
            },
        )
        res.raise_for_status()
        row = res.json()[0]
        order_id = int(row["id"])
        if note:
            _save_note(order_id, note)
        return OrderOut(
            id=order_id,
            user_id=row["user_id"],
            dish=row["dish"],
            quantity=row["quantity"],
            total=row["total"],
            status=row["status"],
            note=note or _ORDER_NOTES.get(order_id, ""),
        )

    def orders_of_user(self, user_id: int) -> list[OrderOut]:
        res = self._request(
            "GET",
            "/orders",
            params={
                "user_id": f"eq.{user_id}",
                "select": "id,user_id,dish,quantity,total,status",
                "order": "id.desc",
            },
        )
        res.raise_for_status()
        return [
            OrderOut(**r, note=_ORDER_NOTES.get(int(r["id"]), ""))
            for r in res.json()
        ]

    def orders_with_status(self, status: str) -> list[OrderOut]:
        res = self._request(
            "GET",
            "/orders",
            params={
                "status": f"eq.{status}",
                "select": "id,user_id,dish,quantity,total,status",
                "order": "id.asc",
            },
        )
        res.raise_for_status()
        return [
            OrderOut(**r, note=_ORDER_NOTES.get(int(r["id"]), ""))
            for r in res.json()
        ]

    def set_order_status(self, order_id: int, status: str) -> None:
        res = self._request(
            "PATCH",
            "/orders",
            params={"id": f"eq.{order_id}"},
            json={"status": status},
        )
        res.raise_for_status()

    def all_orders(self) -> list[OrderOut]:
        res = self._request(
            "GET",
            "/orders",
            params={
                "select": "id,user_id,dish,quantity,total,status",
                "order": "id.asc",
            },
        )
        res.raise_for_status()
        return [
            OrderOut(**r, note=_ORDER_NOTES.get(int(r["id"]), ""))
            for r in res.json()
        ]

    def seed_menu(self, items: list[tuple[str, int, float]]) -> None:
        payload = [
            {"name": name, "price": price, "cook_seconds": cook_seconds}
            for name, price, cook_seconds in items
        ]
        res = self._request(
            "POST",
            "/menu",
            headers={**self.headers, "Prefer": "resolution=merge-duplicates"},
            json=payload,
        )
        res.raise_for_status()

    def _charpai_file(self) -> str:
        return os.path.join(_DATA_DIR, "charpai_bookings.json")

    def _read_charpai_file(self) -> list[dict]:
        try:
            with open(self._charpai_file(), encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return []

    def create_charpai_booking(
        self,
        user_id: int,
        username: str,
        charpai_number: int,
        zone: str,
        location: str,
        payment_method: str,
        amount: int,
        created_at: str,
    ) -> CharpaiBookingOut:
        rows = self._read_charpai_file()
        next_id = (max((r["id"] for r in rows), default=0) + 1)
        record = {
            "id": next_id,
            "user_id": user_id,
            "username": username,
            "charpai_number": charpai_number,
            "zone": zone,
            "location": location,
            "payment_method": payment_method,
            "amount": amount,
            "status": "paid",
            "created_at": created_at,
        }
        rows.append(record)
        with open(self._charpai_file(), "w", encoding="utf-8") as f:
            json.dump(rows, f, indent=2)
        return CharpaiBookingOut(**record)

    def charpai_bookings_of(self, user_id: int) -> list[CharpaiBookingOut]:
        rows = [r for r in self._read_charpai_file() if r["user_id"] == user_id]
        return [CharpaiBookingOut(**r) for r in reversed(rows)]


def get_store() -> DataStore:
    """Return SupabaseStore when SUPABASE_URL & key are set, else SqliteStore."""
    key = config.SUPABASE_SECRET_KEY or config.SUPABASE_KEY
    if config.SUPABASE_URL and key:
        return SupabaseStore(config.SUPABASE_URL, key)
    return SqliteStore()
