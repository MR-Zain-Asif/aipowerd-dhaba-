"""Application settings loaded from .env."""
import os
from dotenv import load_dotenv

load_dotenv()

_default_db = "/tmp/dhaba.db" if os.getenv("VERCEL") else "dhaba.db"
DB_PATH: str = os.getenv("DB_PATH", _default_db)
LOG_FILE: str = os.getenv("LOG_FILE", "dhaba_api.log")
WEATHER_URL: str = os.getenv(
    "WEATHER_URL", "https://api.open-meteo.com/v1/forecast"
)
STOVES: int = int(os.getenv("STOVES", "2"))
PAYMENT_TIMEOUT: float = float(os.getenv("PAYMENT_TIMEOUT", "2"))
SUPABASE_URL: str = os.getenv("SUPABASE_URL", "").strip()
SUPABASE_KEY: str = os.getenv("SUPABASE_KEY", "").strip()
SUPABASE_SECRET_KEY: str = os.getenv("SUPABASE_SECRET_KEY", "").strip()
CHEF_EMAIL: str = os.getenv("CHEF_EMAIL", "sheif@gmail.com").strip().lower()
CHEF_PASSWORD: str = os.getenv("CHEF_PASSWORD", "zain3451")
GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "").strip()
GROQ_MODEL: str = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b").strip()
