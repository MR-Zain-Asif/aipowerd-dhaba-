# Milestone 5: Payment & Live Weather Services — Specification

## Goal
Integrate resilient external service calls in `dhaba/services.py` for payments (with timeout and 3 retries) and live weather (with graceful fallback).

## Requirements
- `take_payment(order: Order) -> None` (decorated with `@retry(times=3, on=PaymentFailed)`):
  - Await `call_payment_company(order)` with `asyncio.wait_for(..., timeout=config.PAYMENT_TIMEOUT)`.
  - Convert `TimeoutError` and `ConnectionError` into `PaymentFailed(order.id)`.
- `delivery_minutes(client: httpx2.AsyncClient) -> int`:
  - GET `config.WEATHER_URL` with `params=KARACHI`, `timeout=5.0`.
  - Raise for HTTP error status (`response.raise_for_status()`).
  - Read `precipitation = response.json()["current"]["precipitation"]`.
  - Return `50` if `precipitation > 0`, else `30`.
  - On any exception (network, timeout, HTTP status, JSON/KeyError/TypeError), log a warning and return `30`.

## Acceptance Tests (`tests/test_5_services.py`)
1. `test_payment_is_tried_three_times`
2. `test_slow_payment_times_out`
3. `test_weather_changes_delivery_time` (4 parametrized cases = 6 total runs, 3 test functions)
