# Milestone 3: Accounts & Passwords — Specification

## Goal
Implement secure customer registration and login in `dhaba/accounts.py` using Argon2id password hashing and parameterized SQL.

## Requirements
- `register(username: str, password: str) -> User`:
  - Reject passwords shorter than 8 characters by raising `DhabaError`.
  - Hash password using `hasher.hash(password)` (Argon2id).
  - Insert `(username, password_hash)` into `users` using `?` placeholders.
  - Convert `sqlite3.IntegrityError` into `UsernameTaken(username)`.
  - Return `User(id=cur.lastrowid, username=username)`.
- `login(username: str, password: str) -> User`:
  - Query `users` by `username` using `?` placeholder.
  - If user not found OR `hasher.verify(...)` raises `VerifyMismatchError`, raise `LoginFailed()`.
  - Return `User(id=row["id"], username=row["username"])`.

## Acceptance Tests (`tests/test_3_accounts.py`)
1. `test_register_then_login`
2. `test_password_is_not_stored`
3. `test_wrong_password_and_unknown_user_look_the_same`
4. `test_name_can_be_used_once`
5. `test_short_password_is_refused`
6. `test_sql_injection_does_not_work`
