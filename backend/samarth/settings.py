import os
from pathlib import Path

from dotenv import load_dotenv
from google import genai
from google.genai import types
from supabase import create_client

load_dotenv(Path(__file__).resolve().parents[1] / ".env")
ORIGINS = [
    s.strip().rstrip("/")
    for s in os.getenv(
        "FRONTEND_ORIGINS", "http://127.0.0.1:5500,http://localhost:5500"
    ).split(",")
    if s.strip() and s.strip() != "*"
]
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SERVICE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
ADMIN_TOKEN = os.getenv("EMBEDDING_ADMIN_TOKEN", "")
MODEL = os.getenv("GEMINI_LIVE_MODEL", "gemini-3.1-flash-live-preview")
TEXT_MODEL = os.getenv("GEMINI_TEXT_MODEL", "gemini-3.6-flash")
PHOTO_MODEL = os.getenv("GEMINI_PHOTO_MODEL", "gemini-3.1-flash-lite")
CROP_MODEL = os.getenv("GEMINI_CROP_MODEL", "gemini-3.1-flash-lite")
key = os.getenv("GEMINI_API_KEY")
client = (
    genai.Client(api_key=key, http_options=types.HttpOptions(timeout=25000))
    if key
    else None
)
supabase = (
    create_client(SUPABASE_URL, SERVICE_KEY) if SUPABASE_URL and SERVICE_KEY else None
)
