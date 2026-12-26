"""External services: payment gateway with retries and live weather API."""
import asyncio
import logging
import random
from functools import wraps

import httpx

from app import config
from app.errors import PaymentFailed
from app.schemas import OrderOut

logger = logging.getLogger(__name__)
KARACHI = {"latitude": 24.86, "longitude": 67.01, "current": "precipitation"}


def retry(times: int, on: type[Exception]):
    """Retry an async function up to `times` times on `on` exception."""
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return await func(*args, **kwargs)
                except on as exc:
                    logger.warning(
                        "%s failed (attempt %d/%d): %s",
                        func.__name__,
                        attempt,
                        times,
                        exc,
                    )
                    if attempt == times:
                        raise

        return wrapper

    return decorator


async def call_payment_company(order: OrderOut) -> None:
    """Simulated payment provider."""
    luck = random.random()
    await asyncio.sleep(5 if luck < 0.1 else 0.3)
    if luck > 0.8:
        raise ConnectionError("payment company did not answer")


@retry(times=3, on=PaymentFailed)
async def take_payment(order: OrderOut) -> None:
    try:
        await asyncio.wait_for(
            call_payment_company(order), timeout=config.PAYMENT_TIMEOUT
        )
    except (TimeoutError, ConnectionError) as exc:
        raise PaymentFailed(order.id) from exc


async def delivery_minutes(client: httpx.AsyncClient) -> int:
    """30 minutes normally, 50 when raining, 30 on API fallback."""
    try:
        response = await client.get(config.WEATHER_URL, params=KARACHI, timeout=5.0)
        response.raise_for_status()
        precipitation = response.json()["current"]["precipitation"]
        return 50 if precipitation > 0 else 30
    except Exception as exc:
        logger.warning("Weather API unavailable, using default 30 min: %s", exc)
        return 30
