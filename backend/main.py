"""Run from backend with uvicorn main:app."""

import sys

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from samarth import advisory, crops, mandi, plants, settings, voice, weather, whatsapp
from samarth import ledger
from samarth import attachments
from samarth import push
from samarth.metrics import Usage

for stream in (sys.stdout, sys.stderr):
    if hasattr(stream, "reconfigure"):
        stream.reconfigure(errors="backslashreplace")

app = FastAPI(title="Samarth AI")
app.add_middleware(Usage)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)
app.include_router(weather.router)
app.include_router(whatsapp.router)
app.include_router(ledger.router)
app.include_router(attachments.router)
app.include_router(push.router)
app.include_router(mandi.router)
app.include_router(crops.router)
app.include_router(plants.router)
app.include_router(advisory.router)
app.include_router(voice.router)


@app.get("/health")
def health_check():
    return {"status": "ok", "message": "Samarth AI backend is running"}
