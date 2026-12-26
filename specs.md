# Dhaba Express — Project Specification

## 1. Overview
**Dhaba Express** is a complete restaurant order management system where customers register, log in, browse the menu, and place food orders. The kitchen processes all waiting orders concurrently (limited by the number of stoves), integrates with a payment provider (with timeout and retries) and a live weather API (Open-Meteo) to calculate delivery time, and generates a sales report saved to JSON.

The project is organized into:
1. **`dhaba-starter/`**: The 7-milestone Python CLI & core engine with 35 automated pytest tests.
2. **`backend/`**: A FastAPI REST API wrapping the Dhaba Express domain (`@app.get`, `@app.post`, Pydantic models, `yield` DB dependency, `DhabaError` exception handler, and `.env` configuration for SQLite / Supabase).
3. **`frontend/`**: A standalone web UI (HTML/CSS/JS) for customers and staff to register, log in, browse the menu, place orders, trigger kitchen cooking, and view the sales report.
4. **`milestones/`**: Dedicated `specs.md`, `plan.md`, and `task.md` for each of the 7 milestones.

## 2. Order Lifecycle
Every order transitions through the following states in the database:
- `placed`: Customer placed an order; dish existence and quantity (1–20) validated.
- `paid`: Payment gateway approved within `PAYMENT_TIMEOUT` (default 2s), retried up to 3 times.
- `cooked`: A stove (`asyncio.Semaphore(STOVES)`) was acquired, dish cooked for `dish.cook_seconds`, and stove released.
- `delivered`: Rider arrives (0.2s) and order counts toward revenue and best-seller in the sales report.
- `failed`: Payment failed after 3 attempts; this order stops without blocking other orders.

## 3. External Services & Resilience
- **Payment**: Simulated async gateway (`call_payment_company`) wrapped in `asyncio.wait_for(..., timeout=config.PAYMENT_TIMEOUT)` and `@retry(times=3, on=PaymentFailed)`.
- **Live Weather**: Open-Meteo API (`WEATHER_URL`, Karachi coordinates). If `precipitation > 0`, delivery is `50` minutes; otherwise `30` minutes. Any API/network/parse error logs a warning and falls back to `30` minutes.
- **Security**: Argon2id password hashing (`argon2-cffi`), minimum 8-character passwords, parameterized SQL (`?` placeholders), uniform `LoginFailed` error message for unknown user or wrong password, and session-gated commands.

## 4. Non-Functional Requirements
- Friendly error messages (`DhabaError` subclasses) — never crash on bad user input.
- Rotating file logging (`dhaba.log`) separate from CLI/HTTP output.
- All 35 pytest tests in `dhaba-starter/tests/` must pass.
