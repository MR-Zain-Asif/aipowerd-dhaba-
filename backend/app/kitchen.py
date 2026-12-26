"""Concurrent kitchen processing with stove semaphore and TaskGroup."""
import asyncio
import logging

import httpx

from app import config
from app.errors import PaymentFailed
from app.schemas import DishOut, OrderOut
from app.services import delivery_minutes, take_payment
from app.store import DataStore, get_store

logger = logging.getLogger(__name__)


def _set_status(store: DataStore, order: OrderOut, status: str) -> None:
    order.status = status
    store.set_order_status(order.id, status)
    logger.info("Order #%s status -> %s", order.id, status)


async def process_order(
    store: DataStore, order: OrderOut, dish: DishOut, stoves: asyncio.Semaphore
) -> None:
    if order.status == "placed":
        try:
            await take_payment(order)
        except PaymentFailed:
            logger.warning("Payment failed for order #%s", order.id)
            _set_status(store, order, "failed")
            return
        _set_status(store, order, "paid")

    async with stoves:
        await asyncio.sleep(dish.cook_seconds)
    _set_status(store, order, "cooked")

    await asyncio.sleep(0.2)
    _set_status(store, order, "delivered")


async def process_all() -> tuple[list[OrderOut], int]:
    store = get_store()
    orders = store.orders_with_status("paid")
    menu = {d.name: d for d in store.get_menu()}
    stoves = asyncio.Semaphore(config.STOVES)

    async with httpx.AsyncClient() as client:
        async with asyncio.TaskGroup() as tg:
            weather_task = tg.create_task(delivery_minutes(client))
            for order in orders:
                tg.create_task(process_order(store, order, menu[order.dish], stoves))

    return orders, weather_task.result()
