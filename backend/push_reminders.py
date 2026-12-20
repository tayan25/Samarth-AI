"""Run periodically on the API host. Dry-run by default."""
import argparse
import os
from datetime import datetime, timedelta, timezone

import requests
from pywebpush import webpush, WebPushException

from samarth import push, settings


class Direct(requests.Session):
    def post(self, url, **kwargs):
        return super().post(url, **{**kwargs, "allow_redirects": False})


def due(owner, today):
    plots = settings.supabase.table("farm_plots").select("id").eq(
        "user_id", owner).eq("remind", True).lte("next_due", today).limit(1).execute()
    if plots.data:
        return True
    apps = settings.supabase.table("application_checklists").select("program").eq(
        "user_id", owner).neq("stage", "closed").lte("remind_on", today).limit(1).execute()
    return bool(apps.data)


def run(send=False):
    if not push.public_key() or settings.supabase is None:
        raise RuntimeError("Configure VAPID and Supabase first")
    today = datetime.now(timezone(timedelta(hours=5, minutes=30))).date().isoformat()
    with push.database() as db:
        devices = db.execute("SELECT * FROM devices WHERE sent<>?", (today,)).fetchall()
    eligible = {}
    count = failed = 0
    for row in devices:
        owner, endpoint = row["owner"], row["endpoint"]
        try:
            if owner not in eligible:
                eligible[owner] = due(owner, today)
            if not eligible[owner] or not push.ENDPOINT.fullmatch(endpoint):
                continue
            if send:
                with push.database() as db:
                    if not db.execute("UPDATE devices SET sent=? WHERE endpoint=? AND owner=? AND sent<>?",
                                      (today, endpoint, owner, today)).rowcount:
                        continue
                try:
                    with Direct() as session:
                        response = webpush(
                            subscription_info={"endpoint": endpoint, "keys": {
                                "auth": row["auth"], "p256dh": row["p256dh"]}},
                            data="due", vapid_private_key=os.environ["VAPID_KEY_FILE"],
                            vapid_claims={"sub": os.environ["VAPID_CONTACT"]},
                            ttl=3600, timeout=12, requests_session=session)
                        if not 200 <= response.status_code < 300:
                            raise RuntimeError("Push rejected")
                except Exception as exc:
                    with push.database() as db:
                        if isinstance(exc, WebPushException) and getattr(exc.response, "status_code", 0) in (404,410):
                            db.execute("DELETE FROM devices WHERE endpoint=? AND owner=?", (endpoint, owner))
                        else:
                            db.execute("UPDATE devices SET sent='' WHERE endpoint=? AND owner=?", (endpoint, owner))
                    raise
            count += 1
        except Exception:
            failed += 1
    print("Accepted" if send else "Eligible", count, "Errors", failed)
    return failed


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--send", action="store_true")
    raise SystemExit(int(bool(run(parser.parse_args().send))))
