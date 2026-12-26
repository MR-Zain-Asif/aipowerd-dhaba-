# Milestone 6: Concurrent Kitchen — Plan

1. Implement `process_order()` in `dhaba/kitchen.py` handling payment failure isolation, stove semaphore, cooking sleep, rider sleep, and status persistence after each step.
2. Implement `process_all()` using `asyncio.Semaphore`, `httpx2.AsyncClient`, and `asyncio.TaskGroup`.
3. Run `uv run pytest tests/test_6_kitchen.py` to verify all 3 tests pass.
