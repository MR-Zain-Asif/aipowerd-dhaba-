# Milestone 7: Sales Report & CLI Commands — Specification

## Goal
Complete the sales report generator in `dhaba/report.py` and wire the remaining CLI commands (`order`, `my-orders`, `cook`, `report`) in `dhaba/app.py`.

## Requirements
- `build_report(orders: Iterable[Order]) -> dict`:
  - Count total `orders`, count `by_status` (dict of status -> count).
  - Sum `revenue` and dish quantities (`Counter`) **only** from orders with `status == "delivered"`.
  - Determine `best_seller` (top dish name by quantity, or `None` if no delivered dishes).
  - Return `{"orders": total_orders, "by_status": dict(by_status), "revenue": revenue, "best_seller": best_seller}`.
- `save_report(report: dict, path: str = "report.json") -> None`:
  - Write formatted JSON to `path` using `with open(...)`.
- CLI commands in `dhaba/app.py`:
  - `order(session, dish, quantity="1")`: require login; parse `quantity` as `int` (raise `BadOrder("Quantity must be a whole number")` on `ValueError`); call `orders.place_order(...)`; return string containing order id, dish, and `Rs <total>`.
  - `my-orders(session)`: require login; list user's orders formatted with `<quantity> x <dish>` and status/total.
  - `cook(session)`: require login; run `await process_all()`; format each order's result and delivery time in minutes.
  - `report(session)`: require login; build report from `orders.all_orders()`, save to `report.json`, and return readable summary.

## Acceptance Tests (`tests/test_7_app.py`)
1. `test_ordering_needs_a_login`
2. `test_order_from_the_screen`
3. `test_wrong_input_never_crashes_the_app`
4. `test_report_counts_only_delivered_money`
