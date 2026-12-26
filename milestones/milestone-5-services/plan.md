# Milestone 5: Payment & Live Weather Services — Plan

1. Implement `take_payment()` in `dhaba/services.py` using `asyncio.wait_for` and catching `(TimeoutError, ConnectionError)` -> `PaymentFailed(order.id)`.
2. Implement `delivery_minutes()` in `dhaba/services.py` using `httpx2.AsyncClient` and try/except fallback to `30` with `logger.warning`.
3. Run `uv run pytest tests/test_5_services.py` to verify all tests pass.
