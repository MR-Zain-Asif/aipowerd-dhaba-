# Dhaba Express — Implementation Plan

## Phase 0: Analysis & Documentation
- Analyze `dhaba-starter/`, `examples/`, `practice/`, and test contracts (`tests/test_1_*.py` through `tests/test_7_*.py`).
- Set up `dhaba-starter/.env` from `.env.example` and install dependencies via `uv sync`.
- Create project-level and per-milestone `specs.md`, `plan.md`, and `task.md`.

## Phase 1: Core Engine (`dhaba-starter/`, Milestones 1–7)
1. **Milestone 1 (`database.py`)**: Implement `connect()` context manager with `sqlite3.Row`, commit/rollback, and guaranteed `close()`.
2. **Milestone 2 (`decorators.py`)**: Implement `@command(name)`, `@async_timer`, and `@retry(times, on)`.
3. **Milestone 3 (`accounts.py`)**: Implement `register()` and `login()` with Argon2id hashing, 8-char password check, `UsernameTaken`, and uniform `LoginFailed`.
4. **Milestone 4 (`orders.py`)**: Implement `get_menu()`, `place_order()`, `orders_of()`, `orders_with_status()`, `set_status()`, and generator `all_orders()`.
5. **Milestone 5 (`services.py`)**: Implement `take_payment()` (timeout + retry) and `delivery_minutes()` (Open-Meteo weather with 30-min fallback).
6. **Milestone 6 (`kitchen.py`)**: Implement `process_order()` (payment, stove semaphore, rider) and `process_all()` (`asyncio.TaskGroup`).
7. **Milestone 7 (`report.py` & `app.py`)**: Implement `build_report()`, `save_report()`, and CLI commands `order`, `my-orders`, `cook`, `report`.

## Phase 2: Separated Backend & Frontend
- **`backend/`**: FastAPI application with Pydantic schemas, `get_db()` `yield` dependency, `DhabaError` exception handler, CORS middleware, and endpoints (`/auth/register`, `/auth/login`, `/menu`, `/orders`, `/orders/me`, `/kitchen/cook`, `/report`). Configured via `.env` (SQLite + optional Supabase env keys).
- **`frontend/`**: Responsive single-page web app (`index.html`, `styles.css`, `app.js`) connecting to the FastAPI backend.

## Phase 3: Verification
- Run `uv run pytest` in `dhaba-starter/` (all 35 tests green).
- Run FastAPI backend tests / smoke checks and verify frontend files.
