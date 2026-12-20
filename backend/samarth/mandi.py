"""Read a bounded sample of recent AGMARKNET daily market reports."""
import os
from datetime import datetime, timedelta, timezone
from math import isfinite

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query

from .security import limited

router = APIRouter(dependencies=[Depends(limited)])
URL = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"
IST = timezone(timedelta(hours=5, minutes=30))
NAME = r"^[A-Za-z][A-Za-z .()&,'/-]{0,59}$"


def reports(records, crop, state, today):
    latest = {}
    for row in records:
        if not isinstance(row, dict):
            continue

        def field(key):
            value = row.get(key)
            return value.strip() if isinstance(value, str) else ""

        if (field("commodity").casefold() != crop.casefold()
                or field("state").casefold() != state.casefold()):
            continue
        try:
            date = datetime.strptime(field("arrival_date"), "%d/%m/%Y").date()
            price = float(str(row.get("modal_price")))
        except ValueError:
            continue
        if not isfinite(price) or price <= 0 or not 0 <= (today - date).days < 7:
            continue
        names = {k: field(k) for k in ("district", "market", "variety", "grade")}
        if not names["market"]:
            continue
        key = tuple(names.values())
        if key not in latest or latest[key]["date"] < date.isoformat():
            latest[key] = dict(names, date=date.isoformat(), price=price)
    return sorted(latest.values(), key=lambda r: (r["date"], r["price"]), reverse=True)


@router.get("/mandi")
async def mandi(crop: str = Query(pattern=NAME), state: str = Query(pattern=NAME)):
    key = os.getenv("DATA_GOV_IN_API_KEY", "").strip()
    if not key:
        raise HTTPException(503, "Market lookup unavailable")
    crop, state = crop.strip(), state.strip()
    params = {"api-key": key, "format": "json", "limit": 500,
              "filters[commodity]": crop, "filters[state]": state}
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(URL, params=params)
            response.raise_for_status()
            data = response.json()
        if not isinstance(data, dict) or not isinstance(data.get("records"), list):
            raise ValueError
        records = data["records"]
        limited_sample = len(records) >= 500 or int(data.get("total", len(records))) > len(records)
    except (httpx.HTTPError, ValueError, TypeError, OverflowError):
        raise HTTPException(502, "Market lookup unavailable") from None
    rows = reports(records, crop, state, datetime.now(IST).date())
    return {"rows": rows[:50], "limited": limited_sample or len(rows) > 50}
