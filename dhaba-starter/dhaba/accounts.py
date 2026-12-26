"""Register and log in. Passwords are stored only as Argon2 hashes."""
import logging
import sqlite3

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

from dhaba.database import connect
from dhaba.errors import DhabaError, LoginFailed, UsernameTaken
from dhaba.models import User

logger = logging.getLogger(__name__)
hasher = PasswordHasher()


def register(username: str, password: str) -> User:
    if len(password) < 8:
        raise DhabaError("Password must be at least 8 characters long")
    password_hash = hasher.hash(password)
    try:
        with connect() as db:
            cur = db.execute(
                "INSERT INTO users (username, password_hash) VALUES (?, ?)",
                (username, password_hash),
            )
            user_id = cur.lastrowid
    except sqlite3.IntegrityError as exc:
        raise UsernameTaken(username) from exc
    logger.info("Registered user %s (id=%s)", username, user_id)
    return User(id=user_id, username=username)


def login(username: str, password: str) -> User:
    with connect() as db:
        row = db.execute(
            "SELECT id, username, password_hash FROM users WHERE username = ?",
            (username,),
        ).fetchone()
    if row is None:
        raise LoginFailed()
    try:
        hasher.verify(row["password_hash"], password)
    except VerifyMismatchError as exc:
        raise LoginFailed() from exc
    return User(id=row["id"], username=row["username"])
