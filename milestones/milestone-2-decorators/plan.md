# Milestone 2: Three Decorators — Plan

1. Implement `command(name)` decorator in `dhaba/decorators.py`.
2. Implement `async_timer(func)` decorator with `functools.wraps` and `time.perf_counter()`.
3. Implement `retry(times, on)` decorator with `functools.wraps` and `logger.warning`.
4. Run `uv run pytest tests/test_2_decorators.py` to verify all 5 tests pass.
