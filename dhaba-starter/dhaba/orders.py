"""Read the menu, place orders and change their status."""
import logging
from collections.abc import Iterator

from dhaba.database import connect
from dhaba.errors import BadOrder
from dhaba.models import Dish, Order, User

logger = logging.getLogger(__name__)


def _row_to_order(row) -> Order:
    return Order(
        id=row["id"],
        user_id=row["user_id"],
        dish=row["dish"],
        quantity=row["quantity"],
        total=row["total"],
        status=row["status"],
    )


def get_menu() -> dict[str, Dish]:
    with connect() as db:
        rows = db.execute("SELECT name, price, cook_seconds FROM menu").fetchall()
    return {
        row["name"]: Dish(
            name=row["name"],
            price=row["price"],
            cook_seconds=row["cook_seconds"],
        )
        for row in rows
    }


def place_order(user: User, dish_name: str, quantity: int = 1) -> Order:
    menu = get_menu()
    if dish_name not in menu:
        raise BadOrder(f"We do not have {dish_name} on the menu")
    if not isinstance(quantity, int) or quantity < 1 or quantity > 20:
        raise BadOrder("Quantity must be between 1 and 20")
    dish = menu[dish_name]
    total = dish.price * quantity
    with connect() as db:
        cur = db.execute(
            "INSERT INTO orders (user_id, dish, quantity, total, status) VALUES (?, ?, ?, ?, ?)",
            (user.id, dish.name, quantity, total, "placed"),
        )
        order_id = cur.lastrowid
    order = Order(
        id=order_id,
        user_id=user.id,
        dish=dish.name,
        quantity=quantity,
        total=total,
        status="placed",
    )
    logger.info("Placed order #%s for user %s: %sx %s (Rs %s)", order_id, user.id, quantity, dish.name, total)
    return order


def orders_of(user: User) -> list[Order]:
    """Only this user's orders. Never show someone else's."""
    with connect() as db:
        rows = db.execute(
            "SELECT id, user_id, dish, quantity, total, status FROM orders WHERE user_id = ? ORDER BY id",
            (user.id,),
        ).fetchall()
    return [_row_to_order(row) for row in rows]


def orders_with_status(status: str) -> list[Order]:
    with connect() as db:
        rows = db.execute(
            "SELECT id, user_id, dish, quantity, total, status FROM orders WHERE status = ? ORDER BY id",
            (status,),
        ).fetchall()
    return [_row_to_order(row) for row in rows]


def set_status(order: Order, status: str) -> None:
    order.status = status
    with connect() as db:
        db.execute(
            "UPDATE orders SET status = ? WHERE id = ?",
            (status, order.id),
        )
    logger.info("Order #%s status -> %s", order.id, status)


def all_orders() -> Iterator[Order]:
    """Give one order at a time, so a big table does not fill the memory."""
    with connect() as db:
        cur = db.execute(
            "SELECT id, user_id, dish, quantity, total, status FROM orders ORDER BY id"
        )
        for row in cur:
            yield _row_to_order(row)
