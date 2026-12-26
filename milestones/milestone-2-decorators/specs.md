# Milestone 2: Three Decorators — Specification

## Goal
Implement three reusable decorators in `dhaba/decorators.py` used across the application.

## Requirements
1. `@command(name: str)`:
   - Registers the decorated function in `COMMANDS[name]` and returns the original function unchanged.
2. `@async_timer(func)`:
   - Wraps an `async def` function using `@wraps(func)` so `__name__` and metadata are preserved.
   - Measures elapsed time with `time.perf_counter()` in a `try ... finally` block.
   - Logs `logger.info("%s took %.2fs", func.__name__, elapsed)` even if `func` raises an exception.
3. `@retry(times: int, on: type[Exception])`:
   - Wraps an `async def` function using `@wraps(func)`.
   - Attempts calling `await func(*args, **kwargs)` up to `times` times.
   - Catches only exceptions of type `on`, logs a warning on each failure, and re-raises on the final attempt.
   - Other exception types are not caught and propagate immediately.

## Acceptance Tests (`tests/test_2_decorators.py`)
1. `test_command_saves_the_function`
2. `test_timer_keeps_name_and_result`
3. `test_retry_stops_after_a_success`
4. `test_retry_gives_up`
5. `test_retry_ignores_other_errors`
