# Milestone 6: Concurrent Kitchen — Specification

## Goal
Process all waiting (`placed`) orders concurrently in `dhaba/kitchen.py` while limiting active cooking to `config.STOVES` (default 2) stoves.

## Requirements
- `process_order(order: Order, dish: Dish, stoves: asyncio.Semaphore) -> None`:
  - Try `await take_payment(order)`. If `PaymentFailed` is raised: log warning/error, call `set_status(order, "failed")`, and return.
  - Otherwise call `set_status(order, "paid")`.
  - Acquire a stove (`async with stoves:`), `await asyncio.sleep(dish.cook_seconds)`, then `set_status(order, "cooked")`.
  - `await asyncio.sleep(0.2)` for rider delivery, then `set_status(order, "delivered")`.
- `process_all() -> tuple[list[Order], int]` (decorated with `@async_timer`):
  - Fetch `orders = orders_with_status("placed")` and `menu = get_menu()`.
  - Create `stoves = asyncio.Semaphore(config.STOVES)`.
  - Open `async with httpx2.AsyncClient() as client:` and `async with asyncio.TaskGroup() as tg:`.
  - Schedule `weather_task = tg.create_task(delivery_minutes(client))` and `tg.create_task(process_order(o, menu[o.dish], stoves))` for each order.
  - Return `(orders, weather_task.result())`.

## Acceptance Tests (`tests/test_6_kitchen.py`)
1. `test_all_orders_are_delivered`
2. `test_only_two_stoves_work_at_once`
3. `test_one_failed_payment_does_not_stop_the_others`
