"""FastAPI application for Dhaba Express."""
import json
import logging
import os
import re
import time
from collections import Counter, defaultdict
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import Depends, FastAPI, File, Header, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import httpx

from app import config
from app.database import MENU, create_tables
from app.errors import (
    BadOrder,
    DhabaError,
    LoginFailed,
    LoginRequired,
)
from app.kitchen import process_all
from app.rag import run_rag_agent
from app.schemas import (
    AIChatRequest,
    AIChatResponse,
    AIOrderRequest,
    AIOrderResponse,
    AIParsedItem,
    AuthRequest,
    CharpaiBookingOut,
    CharpaiBookRequest,
    CookResponse,
    DishOut,
    OrderCreateRequest,
    OrderOut,
    OrderPayRequest,
    ReportOut,
    UserOut,
)
from app.services import delivery_minutes, take_payment
from app.store import DataStore, get_store

logger = logging.getLogger(__name__)
hasher = PasswordHasher()

# Silent brute-force protection & phone-to-email alias map
_FAILED_LOGINS: dict[str, list[float]] = defaultdict(list)
_PHONE_ALIASES: dict[str, str] = {}
_MAX_ATTEMPTS = 5
_LOCK_WINDOW_SEC = 60.0


def _normalize_phone(phone: str) -> str:
    digits = re.sub(r"\D", "", phone)
    if digits.startswith("92") and len(digits) == 12:
        digits = "0" + digits[2:]
    return digits


def _is_rate_limited(key: str) -> bool:
    now = time.monotonic()
    recent = [t for t in _FAILED_LOGINS[key] if now - t < _LOCK_WINDOW_SEC]
    _FAILED_LOGINS[key] = recent
    return len(recent) >= _MAX_ATTEMPTS


def _record_failure(key: str) -> None:
    _FAILED_LOGINS[key].append(time.monotonic())


def _clear_failures(key: str) -> None:
    _FAILED_LOGINS.pop(key, None)


@asynccontextmanager
async def lifespan(_: FastAPI):
    store = get_store()
    if config.SUPABASE_URL and (config.SUPABASE_SECRET_KEY or config.SUPABASE_KEY):
        try:
            store.seed_menu(MENU)
        except Exception as exc:
            logger.warning("Could not seed Supabase menu on startup: %s", exc)
    else:
        create_tables()

    try:
        if store.get_user_by_username(config.CHEF_EMAIL) is None:
            store.create_user(config.CHEF_EMAIL, hasher.hash(config.CHEF_PASSWORD))
    except Exception as exc:
        logger.warning("Could not seed chef account on startup: %s", exc)
    yield


app = FastAPI(title="Dhaba Express API", version="0.1.0", lifespan=lifespan)


@app.middleware("http")
async def strip_api_prefix(request: Request, call_next):
    if request.scope["path"].startswith("/api/"):
        request.scope["path"] = request.scope["path"][4:]
    return await call_next(request)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(DhabaError)
async def dhaba_error_handler(_: Request, exc: DhabaError) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"detail": str(exc)})


def _user_role(username: str) -> str:
    return "chef" if username.lower() == config.CHEF_EMAIL else "customer"


def get_current_user(
    x_user_id: int | None = Header(default=None),
    store: DataStore = Depends(get_store),
) -> UserOut:
    if x_user_id is None:
        raise LoginRequired()
    row = store.get_user_by_id(x_user_id)
    if row is None:
        raise LoginRequired()
    return UserOut(
        id=row["id"], username=row["username"], role=_user_role(row["username"])
    )


def require_chef(user: UserOut = Depends(get_current_user)) -> UserOut:
    if user.role != "chef":
        raise DhabaError("Only the chef can access the kitchen and sales report")
    return user


@app.get("/health")
def health() -> dict[str, object]:
    has_url = bool(config.SUPABASE_URL)
    has_key = bool(config.SUPABASE_SECRET_KEY or config.SUPABASE_KEY)
    backend_mode = "supabase" if (has_url and has_key) else "sqlite"
    missing = []
    if not has_url:
        missing.append("SUPABASE_URL")
    if not has_key:
        missing.append("SUPABASE_SECRET_KEY")
    if not config.GROQ_API_KEY:
        missing.append("GROQ_API_KEY")
    return {"status": "ok", "database": backend_mode, "missing_env": missing}


@app.post("/auth/register", response_model=UserOut, status_code=201)
def register(
    payload: AuthRequest, store: DataStore = Depends(get_store)
) -> UserOut:
    identifier = (payload.email or payload.username or "").strip().lower()
    if not identifier:
        raise DhabaError("Email or username is required")
    if len(payload.password) < 8:
        raise DhabaError("Password must be at least 8 characters long")
    password_hash = hasher.hash(payload.password)
    user_id = store.create_user(identifier, password_hash)
    if payload.phone:
        _PHONE_ALIASES[_normalize_phone(payload.phone)] = identifier
    return UserOut(id=user_id, username=identifier)


@app.post("/auth/login", response_model=UserOut)
def login(
    payload: AuthRequest, store: DataStore = Depends(get_store)
) -> UserOut:
    raw_id = (payload.username or payload.email or payload.phone or "").strip()
    if not raw_id:
        raise LoginFailed()

    lookup_key = raw_id.lower()
    norm_phone = _normalize_phone(raw_id)
    if norm_phone in _PHONE_ALIASES:
        lookup_key = _PHONE_ALIASES[norm_phone]

    if _is_rate_limited(lookup_key):
        raise DhabaError("Too many failed attempts. Please wait a minute.")

    row = store.get_user_by_username(lookup_key)
    if row is None:
        _record_failure(lookup_key)
        raise LoginFailed()
    try:
        hasher.verify(row["password_hash"], payload.password)
    except VerifyMismatchError as exc:
        _record_failure(lookup_key)
        raise LoginFailed() from exc

    _clear_failures(lookup_key)
    return UserOut(
        id=row["id"], username=row["username"], role=_user_role(row["username"])
    )


@app.get("/menu", response_model=list[DishOut])
def get_menu(store: DataStore = Depends(get_store)) -> list[DishOut]:
    return store.get_menu()


@app.post("/orders", response_model=OrderOut, status_code=201)
def place_order(
    payload: OrderCreateRequest,
    user: UserOut = Depends(get_current_user),
    store: DataStore = Depends(get_store),
) -> OrderOut:
    dish = store.get_dish(payload.dish)
    if dish is None:
        raise BadOrder(f"We do not have {payload.dish} on the menu")
    if payload.quantity < 1 or payload.quantity > 20:
        raise BadOrder("Quantity must be between 1 and 20")
    total = dish.price * payload.quantity
    return store.create_order(
        user.id, dish.name, payload.quantity, total, payload.note.strip()
    )


@app.post("/orders/pay", response_model=list[OrderOut])
async def pay_orders(
    payload: OrderPayRequest,
    user: UserOut = Depends(get_current_user),
    store: DataStore = Depends(get_store),
) -> list[OrderOut]:
    user_orders = {o.id: o for o in store.orders_of_user(user.id)}
    results: list[OrderOut] = []
    for oid in payload.order_ids:
        order = user_orders.get(oid)
        if order is None:
            raise BadOrder(f"Order #{oid} not found")
        if order.status != "placed":
            results.append(order)
            continue
        try:
            await take_payment(order)
            store.set_order_status(order.id, "paid")
            order.status = "paid"
        except DhabaError:
            store.set_order_status(order.id, "failed")
            order.status = "failed"
        results.append(order)
    return results


@app.get("/orders/me", response_model=list[OrderOut])
def my_orders(
    user: UserOut = Depends(get_current_user),
    store: DataStore = Depends(get_store),
) -> list[OrderOut]:
    return store.orders_of_user(user.id)


@app.get("/kitchen/orders", response_model=list[OrderOut])
def kitchen_orders(
    _: UserOut = Depends(require_chef),
    store: DataStore = Depends(get_store),
) -> list[OrderOut]:
    # Chef only sees orders after the customer has paid
    paid_and_onward = [
        o for o in store.all_orders() if o.status in ("paid", "cooked", "delivered")
    ]
    return list(reversed(paid_and_onward))


@app.post("/kitchen/cook", response_model=CookResponse)
async def cook(_: UserOut = Depends(require_chef)) -> CookResponse:
    processed, minutes = await process_all()
    return CookResponse(processed=processed, delivery_minutes=minutes)


@app.get("/report", response_model=ReportOut)
def report(
    _: UserOut = Depends(require_chef),
    store: DataStore = Depends(get_store),
) -> ReportOut:
    orders = store.all_orders()
    total_orders = 0
    by_status: Counter[str] = Counter()
    revenue = 0
    dishes_sold: Counter[str] = Counter()

    for o in orders:
        total_orders += 1
        by_status[o.status] += 1
        if o.status == "delivered":
            revenue += o.total
            dishes_sold[o.dish] += o.quantity

    best_seller = dishes_sold.most_common(1)[0][0] if dishes_sold else None
    summary = ReportOut(
        orders=total_orders,
        by_status=dict(by_status),
        revenue=revenue,
        best_seller=best_seller,
    )
    report_path = "/tmp/report.json" if os.getenv("VERCEL") else "report.json"
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(summary.model_dump(), f, indent=2)
    return summary


@app.post("/orders/{order_id}/cancel", response_model=OrderOut)
def cancel_order(
    order_id: int,
    user: UserOut = Depends(get_current_user),
    store: DataStore = Depends(get_store),
) -> OrderOut:
    user_orders = {o.id: o for o in store.orders_of_user(user.id)}
    order = user_orders.get(order_id)
    if order is None:
        raise BadOrder(f"Order #{order_id} not found")
    if order.status != "placed":
        raise BadOrder("Only unpaid placed orders can be cancelled")
    store.set_order_status(order.id, "cancelled")
    order.status = "cancelled"
    return order


@app.get("/weather")
async def get_weather() -> dict[str, int | str]:
    async with httpx.AsyncClient() as client:
        mins = await delivery_minutes(client)
    return {
        "delivery_minutes": mins,
        "condition": "Rainy" if mins == 50 else "Clear",
    }


_WORD_NUMS = {
    "ek": 1, "one": 1, "a": 1,
    "do": 2, "two": 2,
    "teen": 3, "three": 3,
    "char": 4, "four": 4,
    "paanch": 5, "panch": 5, "five": 5,
    "chhe": 6, "six": 6,
    "saat": 7, "seven": 7,
    "aath": 8, "eight": 8,
    "nau": 9, "nine": 9,
    "das": 10, "ten": 10,
}

_DISH_ALIASES = [
    ("mutton-karahi", ["mutton karahi", "mutton peshawari", "mutton"]),
    ("chicken-handi", ["chicken handi", "makhni handi", "handi"]),
    ("karahi", ["chicken karahi", "karahi"]),
    ("chapli-kebab", ["chapli kebab", "chapli"]),
    ("seekh-kebab", ["seekh kebab", "seekh", "kebab"]),
    ("malai-boti", ["malai boti", "reshmi", "boti"]),
    ("chicken-tikka", ["chicken tikka", "tikka"]),
    ("biryani", ["biryani", "dum biryani"]),
    ("roghni-naan", ["roghni naan", "roghni", "sesame naan"]),
    ("qeema-naan", ["qeema naan", "keema naan", "qeema"]),
    ("naan", ["tandoori naan", "butter naan", "naan"]),
    ("aloo-paratha", ["aloo paratha", "paratha"]),
    ("dal-tadka", ["dal tadka", "chana dal", "dal"]),
    ("kashmiri-chai", ["kashmiri chai", "pink chai", "noon chai"]),
    ("gur-chai", ["gur chai", "gur wali chai", "jaggery tea"]),
    ("chai", ["doodh patti", "chai", "tea"]),
]

_DEMAND_PHRASES = [
    ("sugar light", "Sugar light rakhna"),
    ("cheeni kam", "Cheeni kam rakhna"),
    ("kam cheeni", "Cheeni kam rakhna"),
    ("less sugar", "Sugar light rakhna"),
    ("no sugar", "Without sugar"),
    ("extra spicy", "Extra spicy"),
    ("tez mirch", "Extra spicy"),
    ("mirch kam", "Mirch kam rakhna"),
    ("less spicy", "Mirch kam rakhna"),
    ("spicy", "Spicy rakhna"),
    ("extra butter", "Extra butter / ghee"),
    ("extra ghee", "Extra desi ghee"),
    ("garam", "Bilkul garam serve karein"),
    ("extra ginger", "Extra adrak"),
]


def _extract_order_items(prompt: str, available: set[str]) -> list[AIParsedItem]:
    clauses = re.split(r"[,&]|\band\b|\baur\b|\bplus\b", prompt.lower())
    parsed: list[AIParsedItem] = []

    for clause in clauses:
        clause = clause.strip()
        if not clause:
            continue
        matched_dish = None
        for dish_id, aliases in _DISH_ALIASES:
            if dish_id in available and any(a in clause for a in aliases):
                matched_dish = dish_id
                break
        if not matched_dish:
            continue

        qty = 1
        num_match = re.search(r"\b(\d{1,2})\b", clause)
        if num_match:
            qty = max(1, min(20, int(num_match.group(1))))
        else:
            for word, val in _WORD_NUMS.items():
                if re.search(rf"\b{word}\b", clause):
                    qty = val
                    break

        notes_found = [
            label for key, label in _DEMAND_PHRASES if key in clause
        ]
        parsed.append(
            AIParsedItem(
                dish=matched_dish,
                quantity=qty,
                note=", ".join(dict.fromkeys(notes_found)),
            )
        )
    return parsed


@app.post("/ai/parse-order", response_model=AIOrderResponse)
def parse_ai_order(
    payload: AIOrderRequest,
    _: UserOut = Depends(get_current_user),
    store: DataStore = Depends(get_store),
) -> AIOrderResponse:
    available = {d.name for d in store.get_menu()}
    parsed = _extract_order_items(payload.prompt, available)

    if not parsed:
        return AIOrderResponse(
            items=[],
            message="Koi dish samajh nahi aayi — jaise '2 chicken karahi spicy aur 4 roghni naan' likhein.",
        )
    return AIOrderResponse(
        items=parsed,
        message=f"Chacha AI ne {len(parsed)} dish tray mein add kar di hain.",
    )


@app.post("/ai/chat", response_model=AIChatResponse)
async def ai_chat(
    payload: AIChatRequest,
    store: DataStore = Depends(get_store),
) -> AIChatResponse:
    menu = store.get_menu()
    available = {d.name for d in menu}
    fallback_items = _extract_order_items(payload.message, available)
    return await run_rag_agent(payload.message, menu, fallback_items)


@app.post("/charpai/book", response_model=CharpaiBookingOut, status_code=201)
def book_charpai(
    payload: CharpaiBookRequest,
    user: UserOut = Depends(get_current_user),
    store: DataStore = Depends(get_store),
) -> CharpaiBookingOut:
    created_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    return store.create_charpai_booking(
        user_id=user.id,
        username=user.username,
        charpai_number=payload.charpai_number,
        zone=payload.zone,
        location=payload.location,
        payment_method=payload.payment_method,
        amount=payload.amount,
        created_at=created_at,
    )


@app.get("/charpai/my-bookings", response_model=list[CharpaiBookingOut])
def my_charpai_bookings(
    user: UserOut = Depends(get_current_user),
    store: DataStore = Depends(get_store),
) -> list[CharpaiBookingOut]:
    return store.charpai_bookings_of(user.id)


@app.post("/ai/transcribe")
async def ai_transcribe(file: UploadFile = File(...)) -> dict[str, str]:
    if not config.GROQ_API_KEY:
        raise DhabaError("Voice transcription requires GROQ_API_KEY in backend/.env")
    audio_bytes = await file.read()
    if len(audio_bytes) < 800:
        return {"text": ""}

    async with httpx.AsyncClient() as client:
        res = await client.post(
            "https://api.groq.com/openai/v1/audio/transcriptions",
            headers={"Authorization": f"Bearer {config.GROQ_API_KEY}"},
            data={
                "model": "whisper-large-v3",
                "temperature": "0",
                "prompt": (
                    "Sheru Highway Dhaba: chicken karahi, mutton karahi, seekh kebab, "
                    "chapli kebab, chicken tikka, malai boti, biryani, tandoori naan, "
                    "roghni naan, qeema naan, aloo paratha, dal tadka, doodh patti chai, "
                    "gur chai, kashmiri chai, cheeni kam, sugar light, extra spicy."
                ),
            },
            files={
                "file": (
                    file.filename or "voice.webm",
                    audio_bytes,
                    file.content_type or "audio/webm",
                )
            },
            timeout=25.0,
        )
    if res.status_code != 200:
        logger.warning("Groq Whisper error %s: %s", res.status_code, res.text[:200])
        return {"text": ""}
    text = (res.json().get("text") or "").strip()
    logger.info("Whisper transcribed (%d bytes): %r", len(audio_bytes), text)
    return {"text": text}
