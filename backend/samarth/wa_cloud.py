"""Meta Graph transport. Never forward a bearer token to arbitrary media hosts."""
import io
import os
import re
from urllib.parse import urlsplit

import httpx
from PIL import Image, ImageOps


def configured():
    return (all(os.getenv("WA_" + name) for name in
                ("ACCESS_TOKEN", "VERIFY_TOKEN", "APP_SECRET"))
            and re.fullmatch(r"[0-9]+", os.getenv("WA_PHONE_ID", ""))
            and re.fullmatch(r"v[0-9]+\.[0-9]+", os.getenv("WA_GRAPH_VERSION", "")))


def graph(path):
    return "https://graph.facebook.com/" + os.environ["WA_GRAPH_VERSION"] + "/" + path


def client():
    return httpx.AsyncClient(timeout=15, headers={
        "Authorization": "Bearer " + os.environ["WA_ACCESS_TOKEN"]})


async def send(phone, payload):
    async with client() as http:
        result = await http.post(graph(os.environ["WA_PHONE_ID"] + "/messages"),
                                 json={"messaging_product": "whatsapp", "to": phone, **payload})
        result.raise_for_status()
        if not result.json().get("messages"):
            raise ValueError("Delivery unconfirmed")


def photo(raw):
    with Image.open(io.BytesIO(raw), formats=["JPEG", "PNG"]) as im:
        if im.width * im.height > 16000000:
            raise ValueError("Large image")
        im.thumbnail((1280, 1280))
        clean = ImageOps.exif_transpose(im).convert("RGB")
        clean.info.clear()
        output = io.BytesIO()
        clean.save(output, "JPEG", quality=85)
        return output.getvalue()


async def media(identifier, kind):
    if not re.fullmatch(r"[0-9]{1,40}", identifier):
        raise ValueError("Invalid media")
    async with client() as http:
        meta = await http.get(graph(identifier), params={"phone_number_id": os.environ["WA_PHONE_ID"]})
        meta.raise_for_status()
        url = meta.json()["url"]
        parsed = urlsplit(url)
        if parsed.scheme != "https" or parsed.netloc != "lookaside.fbsbx.com":
            raise ValueError("Unexpected download host")
        async with http.stream("GET", url) as response:
            response.raise_for_status()
            mime = response.headers["content-type"].split(";")[0].strip()
            allowed = ("image/jpeg", "image/png") if kind == "image" else (
                "audio/ogg", "audio/mpeg", "audio/mp4", "audio/aac", "audio/amr")
            if mime not in allowed:
                raise ValueError("Unsupported format")
            raw = bytearray()
            async for chunk in response.aiter_bytes(65536):
                if len(raw) + len(chunk) > 5 * 1024 * 1024:
                    raise ValueError("Large media")
                raw.extend(chunk)
    if kind == "image":
        return photo(raw), "image/jpeg"
    return bytes(raw), mime
