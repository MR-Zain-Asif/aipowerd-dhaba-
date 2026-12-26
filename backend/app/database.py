"""SQLite database connection dependency with yield and table initialization."""
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager

from app import config

TABLES = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS menu (
    name TEXT PRIMARY KEY,
    price INTEGER NOT NULL,
    cook_seconds REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    dish TEXT NOT NULL REFERENCES menu(name),
    quantity INTEGER NOT NULL,
    total INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'placed',
    note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS charpai_bookings (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    username TEXT NOT NULL,
    charpai_number INTEGER NOT NULL,
    zone TEXT NOT NULL,
    location TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'paid',
    created_at TEXT NOT NULL
);
"""

MENU = [
    ("karahi", 1450, 2.0),
    ("mutton-karahi", 2450, 2.5),
    ("chicken-handi", 1650, 2.2),
    ("seekh-kebab", 680, 1.2),
    ("chapli-kebab", 750, 1.3),
    ("chicken-tikka", 520, 1.5),
    ("malai-boti", 820, 1.4),
    ("biryani", 350, 1.5),
    ("naan", 90, 0.5),
    ("roghni-naan", 130, 0.5),
    ("qeema-naan", 260, 0.8),
    ("aloo-paratha", 180, 0.7),
    ("dal-tadka", 420, 1.0),
    ("chai", 120, 0.5),
    ("gur-chai", 150, 0.5),
    ("kashmiri-chai", 190, 0.6),
]


@contextmanager
def connect() -> Iterator[sqlite3.Connection]:
    """Context manager for background/kitchen tasks."""
    db = sqlite3.connect(config.DB_PATH, check_same_thread=False)
    db.row_factory = sqlite3.Row
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def get_db() -> Iterator[sqlite3.Connection]:
    """FastAPI dependency yielding a managed database connection."""
    with connect() as db:
        yield db


def create_tables() -> None:
    with connect() as db:
        db.executescript(TABLES)
        db.executemany("INSERT OR IGNORE INTO menu VALUES (?, ?, ?)", MENU)
