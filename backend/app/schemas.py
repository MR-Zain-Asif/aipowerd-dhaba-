"""Pydantic models for request/response validation."""
from pydantic import BaseModel, Field


class AuthRequest(BaseModel):
    username: str | None = Field(default=None, min_length=1, max_length=128)
    name: str | None = Field(default=None, max_length=100)
    phone: str | None = Field(default=None, max_length=32)
    email: str | None = Field(default=None, max_length=128)
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    id: int
    username: str
    role: str = "customer"


class DishOut(BaseModel):
    name: str
    price: int
    cook_seconds: float


class OrderCreateRequest(BaseModel):
    dish: str
    quantity: int = 1
    note: str = Field(default="", max_length=200)


class OrderPayRequest(BaseModel):
    order_ids: list[int] = Field(min_length=1)


class AIOrderRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=400)


class AIParsedItem(BaseModel):
    dish: str
    quantity: int
    note: str = ""


class AIOrderResponse(BaseModel):
    items: list[AIParsedItem]
    message: str


class AIChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=600)


class AIChatResponse(BaseModel):
    reply: str
    items: list[AIParsedItem] = []
    sources: list[str] = []
    guardrail_triggered: bool = False


class CharpaiBookRequest(BaseModel):
    charpai_number: int = Field(ge=1, le=8)
    zone: str = Field(min_length=2, max_length=60)
    location: str = Field(min_length=3, max_length=120)
    payment_method: str = Field(min_length=2, max_length=60)
    amount: int = Field(default=500, ge=100, le=10000)


class CharpaiBookingOut(BaseModel):
    id: int
    user_id: int
    username: str
    charpai_number: int
    zone: str
    location: str
    payment_method: str
    amount: int
    status: str = "paid"
    created_at: str


class OrderOut(BaseModel):
    id: int
    user_id: int
    dish: str
    quantity: int
    total: int
    status: str = "placed"
    note: str = ""


class CookResponse(BaseModel):
    processed: list[OrderOut]
    delivery_minutes: int


class ReportOut(BaseModel):
    orders: int
    by_status: dict[str, int]
    revenue: int
    best_seller: str | None
