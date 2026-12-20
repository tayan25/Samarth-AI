"""Run on a schedule. Dry run unless --send is explicit."""
import argparse
import asyncio
import os
import re
import time
from datetime import datetime, timedelta, timezone

from samarth import settings, wa_cloud as cloud, wa_store as store, weather

IST = timezone(timedelta(hours=5, minutes=30))


async def forecast(lat, lon):
    data = (await weather.get_weather(lat, lon)).get("outlook")
    now = time.time()
    if not data or not 0 <= now - data["time"] < 3600:
        return None
    hours = [row for row in data["hours"] if now < row["time"] <= now+86400]
    rain = [row["chance"] for row in hours if row["chance"] is not None]
    heat = [row["temp"] for row in hours if row["temp"] is not None]
    if rain and heat and (max(rain) >= 80 or max(heat) >= 40):
        return [str(max(rain)), str(max(heat))]
    return None


async def run(topic, send=False):
    name = os.getenv("WA_" + topic.upper() + "_TEMPLATE", "")
    if not re.fullmatch("[a-z0-9_]+", name) or (send and not cloud.configured()):
        raise ValueError("Configure the template and WhatsApp Cloud credentials")
    day = datetime.now(IST).date().isoformat()
    if topic == "schemes" and os.getenv("WA_SCHEMES_DATE") != day:
        raise ValueError("Set WA_SCHEMES_DATE to today's Indian date for a reviewed update")
    cache = {}
    count = failed = 0
    for row in store.contacts():
        phone = row["phone"]
        try:
            template = {"name": name, "language": {"code": os.getenv("WA_TEMPLATE_LANGUAGE", "en_US")}}
            if topic == "weather":
                point = row["lat"], row["lon"]
                if point[0] is None:
                    continue
                if point not in cache:
                    cache[point] = await forecast(*point)
                params = cache[point]
                if not params:
                    continue
                template["components"] = [{"type": "body", "parameters": [
                    {"type": "text", "text": value} for value in params]}]
            elif not row["schemes"]:
                continue
            if send:
                current = store.contact(phone)
                if not current or dict(current) != dict(row):
                    continue
                key = f"alert:{topic}:{phone}:{day}"
                if not store.claim(key):
                    continue
                try:
                    await cloud.send(phone, {"type": "template", "template": template})
                except Exception:
                    store.release(key)
                    raise
            count += 1
        except Exception:
            failed += 1
    print("Accepted" if send else "Eligible", count, "Errors", failed)
    return failed


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("topic", choices=["weather", "schemes"])
    parser.add_argument("--send", action="store_true")
    args = parser.parse_args()
    raise SystemExit(int(bool(asyncio.run(run(args.topic, args.send)))))
