"""Read-only lookup for explicitly approved farm notes. No exchange search."""
from datetime import datetime, timedelta, timezone
import re
import unicodedata
from . import settings

IST = timezone(timedelta(hours=5, minutes=30))
TOOL = {"function_declarations": [{
    "name": "recall_farm_notes",
    "description": "Find approved personal farm notes. Supply crop or plot keywords in the farmer's language. Use an empty query only for a general memory review.",
    "parameters": {"type": "OBJECT", "properties": {
        "query": {"type": "STRING"},
        "period": {"type": "STRING", "enum": ["any", "today", "yesterday", "last_week"]},
    }, "required": ["query"]},
}]}


def terms(value):
    return set(re.findall(r"[^\s.,?!।:;]+", unicodedata.normalize("NFC", value).casefold()))


def recall(user, args):
    query = args.get("query")
    period = args.get("period", "any")
    if not isinstance(query, str) or len(query) > 160 or period not in ("any", "today", "yesterday", "last_week"):
        return {"error": "Invalid memory query"}
    today = datetime.now(IST).date()
    monday = today - timedelta(days=today.weekday())
    start, end = {
        "any": (None, today),
        "today": (today, today),
        "yesterday": (today - timedelta(days=1), today - timedelta(days=1)),
        "last_week": (monday - timedelta(days=7), monday - timedelta(days=1)),
    }[period]
    try:
        request = (settings.supabase.table("conversation_memories")
                   .select("note,category,source_day,farm_preferences!inner(memory_enabled)")
                   .eq("user_id", user).eq("farm_preferences.memory_enabled", True)
                   .or_(f"expires_on.is.null,expires_on.gt.{today}")
                   .lte("source_day", end.isoformat()))
        if start:
            request = request.gte("source_day", start.isoformat())
        rows = request.order("source_day", desc=True).order("created_at", desc=True).limit(100).execute().data
        keywords = terms(query)
        matches = []
        for row in rows:
            score = len(keywords & terms(row["note"]))
            if not keywords or score:
                matches.append((score, {k: row[k] for k in ("category", "note", "source_day")}))
        matches.sort(key=lambda pair: -pair[0])
        return {"notes": [item for _, item in matches[:5]], "today_ist": str(today)}
    except Exception:
        return {"error": "Memory lookup unavailable"}
