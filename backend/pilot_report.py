"""Aggregate participant-provided reports locally. Never print individual records."""

import argparse
from decimal import Decimal
import json
from pathlib import Path
from uuid import UUID

FIELDS = {"version","id","task","locale","completed","helpful","turns","failed"}
LANGUAGES = set("en as bn gu hi kn ml mr mni or pa ta te".split())


def validate(row):
    if not isinstance(row, dict) or set(row) != FIELDS or row["version"] != 1:
        raise ValueError("Unexpected report format")
    if str(UUID(row["id"])) != row["id"] or row["locale"] not in LANGUAGES:
        raise ValueError("Invalid session or language")
    if row["task"] not in ("voice","plan","checklist","photo"):
        raise ValueError("Unknown task")
    if type(row["completed"]) is not bool or type(row["helpful"]) not in (bool, type(None)):
        raise ValueError("Invalid rating")
    if any(type(row[k]) is not int for k in ("turns","failed")) or not 0 <= row["failed"] <= row["turns"]:
        raise ValueError("Invalid counts")


def summarize(rows, cost):
    if not cost.is_finite() or cost < 0:
        raise ValueError("Invalid cost")
    seen = set()
    results = {"overall": {}}
    for row in rows:
        validate(row)
        if row["id"] in seen:
            raise ValueError("Duplicate session")
        seen.add(row["id"])
        for key in ("overall", row["task"], row["locale"]):
            group = results.setdefault(key, {})
            for item, value in {
                "sessions": 1, "completed": row["completed"],
                "voice_turns": row["turns"], "voice_failures": row["failed"],
                "rated": row["helpful"] is not None, "helpful": row["helpful"] is True,
            }.items():
                group[item] = group.get(item, 0) + value
    if not seen:
        raise ValueError("No reports")
    total = results["overall"]["completed"]
    results["cost_inr_per_completed_session"] = str(round(cost / total, 2)) if total else None
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", type=Path)
    parser.add_argument("--cost-inr", required=True, type=Decimal)
    args = parser.parse_args()
    try:
        reports = [json.loads(p.read_text(encoding="utf8")) for p in args.folder.glob("samarth-pilot-*.json")]
        print(json.dumps(summarize(reports, args.cost_inr), indent=2))
    except (TypeError, ValueError, AttributeError, OSError, ArithmeticError):
        parser.error("Check for empty, invalid or duplicate reports and a valid cost.")
