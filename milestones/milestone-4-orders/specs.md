# Milestone 4: Menu & Orders — Specification

## Goal
Implement menu lookup, order creation with validation, user-scoped order queries, status updates, and streaming `all_orders()` generator in `dhaba/orders.py`.

## Requirements
- `get_menu() -> dict[str, Dish]`: returns `{row["name"]: Dish(row["name"], row["price"], row["cook_seconds"])}` from `menu`.
- `place_order(user: User, dish_name: str, quantity: int = 1) -> Order`:
  - Validate `dish_name` is in menu; otherwise raise `BadOrder`.
  - Validate `1 <= quantity <= 20`; otherwise raise `BadOrder`.
  - Compute `total = dish.price * quantity`.
  - Insert into `orders` (`status='placed'`), log, and return `Order`.
- `orders_of(user: User) -> list[Order]`: return only orders where `user_id = user.id`.
- `orders_with_status(status: str) -> list[Order]`: return all orders with matching `status`.
- `set_status(order: Order, status: str) -> None`: update `order.status` and database row, then log.
- `all_orders() -> Iterator[Order]`: stream rows using `yield` so large tables don't fill memory.

## Acceptance Tests (`tests/test_4_orders.py`)
1. `test_total_is_price_times_quantity`
2. `test_unknown_dish_is_refused`
3. `test_bad_quantity_is_refused` (0, -1, 21)
4. `test_users_see_only_their_own_orders`
5. `test_status_is_saved`
