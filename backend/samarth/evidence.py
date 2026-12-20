"""Build source cards from database metadata, never from generated URLs."""

from datetime import UTC, date, datetime
from urllib.parse import urlsplit

REVIEW_DAYS = 180
HOSTS = ("gov.in", "nic.in", "nabard.org", "rbi.org.in", "agriwbgov.in", "mudra.org.in")


def trusted_url(value):
    if (
        not isinstance(value, str)
        or len(value) > 2048
        or any(c.isspace() or ord(c) < 32 for c in value)
    ):
        return None
    try:
        parsed = urlsplit(value)
        host = parsed.hostname or ""
        if (
            parsed.scheme != "https"
            or parsed.port not in (443, None)
            or parsed.username is not None
            or "\\" in value
        ):
            return None
        if any(host == root or host.endswith("." + root) for root in HOSTS):
            return value
    except ValueError:
        return None
    return None


def day(value):
    try:
        return date.fromisoformat(str(value)[:10])
    except ValueError:
        return None


def card(name, url, state, checked=None, updated=None):
    link = trusted_url(url)
    if not link or not name:
        return None
    today = datetime.now(UTC).date()
    review = day(checked)
    change = day(updated)
    if review and review > today:
        review = None
    if change and change > today:
        change = None
    when = review or change
    return {
        "name": str(name)[:200],
        "url": link,
        "state": str(state or "")[:180],
        "checked": review.isoformat() if review else None,
        "updated": change.isoformat() if change else None,
        "stale": bool(when and (today - when).days > REVIEW_DAYS),
    }


def scheme_evidence(scheme, rows):
    if not scheme:
        return {"status": "missing", "sources": []}
    states = scheme.get("states") or scheme.get("coverage_scope")
    if isinstance(states, list):
        states = ", ".join(map(str, states))
    if str(states).lower() == "india":
        states = "India"
    refs = {}
    for row in [scheme, *rows]:
        ref = card(
            row.get("source_title") or row.get("scheme_name"),
            row.get("source_url") or row.get("official_url"),
            states,
            row.get("last_verified"),
        )
        if ref and ref["url"] not in refs:
            refs[ref["url"]] = ref
    today = datetime.now(UTC).date()
    end = day(scheme.get("valid_until"))
    start = day(scheme.get("valid_from"))
    inactive = (
        (end and end < today)
        or (start and start > today)
        or str(scheme.get("status") or "active").lower() != "active"
    )
    current = [r for r in refs.values() if r["checked"] and not r["stale"]]
    if inactive or (refs and all(r["stale"] for r in refs.values())):
        status = "outdated"
    elif not current:
        status = "unverified"
    else:
        status = "available"
    return {"status": status, "sources": (current or list(refs.values()))[:5]}


def document_evidence(db, documents):
    ids = list(
        {
            d["source_id"]
            for d in documents
            if d.get("source_id") and str(d.get("category")).lower() != "testing"
        }
    )
    if not ids:
        return {"status": "missing", "sources": [], "results": []}
    rows = (
        db.table("knowledge_sources")
        .select("id,name,url")
        .in_("id", ids)
        .execute()
        .data
        or []
    )
    publishers = {r["id"]: r for r in rows}
    results = []
    refs = []
    seen = {}
    conflict = False
    for doc in documents:
        publisher = publishers.get(doc.get("source_id"))
        if (
            not publisher
            or not doc.get("content")
            or str(doc.get("category")).lower() == "testing"
        ):
            continue
        ref = card(
            publisher["name"],
            publisher["url"],
            doc.get("state"),
            updated=doc.get("last_updated"),
        )
        if not ref:
            continue
        if ref not in refs:
            refs.append(ref)
        if ref["stale"]:
            continue
        key = tuple(
            str(doc.get(k) or "").strip().casefold()
            for k in ("title", "state", "language")
        )
        body = " ".join(doc["content"].split())
        if key[0] and key in seen and seen[key] != body:
            conflict = True
        seen[key] = body
        results.append({**doc, "source": ref})
    if conflict:
        return {"status": "conflict", "results": [], "sources": refs}
    if not results:
        return {
            "status": "outdated" if refs else "unverified",
            "results": [],
            "sources": refs,
        }
    return {
        "status": "available",
        "results": results,
        "sources": [r for r in refs if not r["stale"]],
    }
