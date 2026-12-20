"""Authenticated, bounded browser-to-Gemini voice sessions."""

import asyncio
from .memories import recall
from .metrics import model_attempt
import json
import logging
from contextlib import AsyncExitStack
from uuid import UUID

from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from google.genai import types

from . import security, settings
from .knowledge import resolve_contextual_query, search_knowledge_base_tool
from .page_context import page_context
from .personal import farmer_snapshot
from .schemes import check_benefit_eligibility, get_government_scheme
from .voice_config import build_config

router = APIRouter()
log = logging.getLogger(__name__)
FIELDS = {
    "start_business": {
        "businessIdea",
        "location",
        "businessType",
        "investment",
        "existingBusiness",
    },
    "loan_support": {
        "loanPurpose",
        "loanAmount",
        "businessStatus",
        "businessType",
        "location",
        "existingLoan",
        "monthlyIncome",
        "creditHistory",
    },
    "government_schemes": {
        "occupation",
        "business",
        "ageGroup",
        "annualIncome",
        "gender",
        "location",
    },
}
active = {}


def form_context(value):
    if value is None or value == {}:
        return {}
    if not isinstance(value, dict) or not all(
        isinstance(v, str) and len(v) <= 1500 for v in value.values()
    ):
        raise ValueError("Invalid form")
    intent = value.get("intent")
    if intent not in FIELDS or set(value) - FIELDS[intent] - {"intent"}:
        raise ValueError("Invalid form")
    return value


async def run_tool(call, history):
    args = call.args or {}
    if call.name == "search_knowledge_base":
        query = args.get("query", "")
        if not isinstance(query, str) or not 0 < len(query) <= 2000:
            return {"error": "Invalid search"}
        references = {
            "this",
            "that",
            "it",
            "its",
            "they",
            "them",
            "their",
            "these",
            "those",
            "same",
            "above",
        }
        if references.intersection(query.lower().split()):
            query = await resolve_contextual_query(query, history)
        return {"result": await search_knowledge_base_tool(query)}
    if call.name == "get_government_scheme":
        return {"result": await get_government_scheme(args.get("scheme_id", ""))}
    if call.name == "check_benefit_eligibility":
        return {
            "result": await check_benefit_eligibility(
                args.get("scheme_id", ""),
                args.get("benefit_id", ""),
                args.get("user_data", {}),
            )
        }
    return {"error": "Unknown tool"}


async def relay_replies(ws, session, user, allow_memory=False):
    history = []
    while True:
        complete = False
        async for response in session.receive():
            if response.tool_call:
                replies = []
                for call in response.tool_call.function_calls:
                    if not await security.allow(("tool", user), 40):
                        raise HTTPException(429)
                    await ws.send_json({"type": "tool_call", "tool": call.name})
                    if call.name == "recall_farm_notes":
                        result = {"error": "Memory disabled"}
                        if allow_memory:
                            try:
                                result = await asyncio.wait_for(
                                    asyncio.to_thread(recall, user, call.args or {}), timeout=5
                                )
                            except TimeoutError:
                                result = {"error": "Memory lookup unavailable"}
                        replies.append(types.FunctionResponse(name=call.name, id=call.id, response=result))
                        continue
                    try:
                        result = await asyncio.wait_for(
                            run_tool(call, history), timeout=22
                        )
                    except TimeoutError:
                        result = {"error": "Lookup timed out"}
                    evidence = result.get("result") or {}
                    await ws.send_json(
                        {
                            "type": "evidence",
                            "status": evidence.get("status", "unavailable"),
                            "sources": evidence.get("sources", []),
                        }
                    )
                    replies.append(
                        types.FunctionResponse(
                            name=call.name, id=call.id, response=result
                        )
                    )
                if replies:
                    await session.send_tool_response(function_responses=replies)
            content = response.server_content
            if not content:
                continue
            for item, role, event in (
                (content.input_transcription, "User", "transcript"),
                (content.output_transcription, "Samarth", "assistant_transcript"),
            ):
                if item and item.text:
                    history.append(f"{role}: {item.text}")
                    del history[:-12]
                    await ws.send_json({"type": event, "text": item.text})
            if content.model_turn:
                for part in content.model_turn.parts or []:
                    if part.inline_data and part.inline_data.data:
                        await ws.send_bytes(part.inline_data.data)
            if content.turn_complete:
                complete = True
                await ws.send_json({"type": "turn_complete"})
        if not complete:
            raise ConnectionError("Provider stream ended")


async def relay_input(ws, session, user):
    remaining = None
    while True:
        frame = await asyncio.wait_for(ws.receive(), timeout=180)
        if frame["type"] == "websocket.disconnect":
            return
        audio = frame.get("bytes")
        if audio is not None:
            if (
                remaining is None
                or not 0 < len(audio) <= min(remaining, 65536)
                or len(audio) % 2
            ):
                raise ValueError("Invalid audio")
            remaining -= len(audio)
            await session.send_realtime_input(
                audio=types.Blob(data=audio, mime_type="audio/pcm;rate=16000")
            )
            continue
        raw = frame.get("text") or ""
        if len(raw) > 8192:
            raise ValueError("Message too large")
        data = json.loads(raw)
        if not isinstance(data, dict) or len(data) != 1:
            raise ValueError("Invalid event")
        if data.get("audio_end") is True and remaining is not None:
            remaining = None
            await session.send_realtime_input(activity_end=types.ActivityEnd())
            continue
        if remaining is not None:
            raise ValueError("Finish audio first")
        if not await security.allow(("turn", user), 30):
            raise HTTPException(429)
        text = data.get("text")
        if data.get("activity_start") is True:
            remaining = 16000 * 2 * 92
            await session.send_realtime_input(activity_start=types.ActivityStart())
        elif isinstance(text, str) and text.strip() and len(text) <= 4000:
            await session.send_realtime_input(text=text)
        else:
            raise ValueError("Invalid turn")


async def bridge(ws, session, user, allow_memory=False):
    await ws.send_json({"type": "connected"})
    tasks = [
        asyncio.create_task(relay_input(ws, session, user)),
        asyncio.create_task(relay_replies(ws, session, user, allow_memory)),
    ]
    try:
        done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
        for task in done:
            task.result()
    finally:
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)


def selected_exchange(user, exchange_id):
    if not isinstance(exchange_id, str) or len(exchange_id) != 36:
        raise ValueError("Invalid exchange")
    rows = (
        settings.supabase.table("farm_exchanges")
        .select("question,answer")
        .eq("user_id", user)
        .eq("id", str(UUID(exchange_id)))
        .limit(1)
        .execute()
        .data
    )
    if not rows:
        raise ValueError("Exchange unavailable")
    return {"question": rows[0]["question"][:1200], "answer": rows[0]["answer"][:2000]}


async def serve(ws):
    hello = await asyncio.wait_for(ws.receive(), timeout=8)
    if hello["type"] == "websocket.disconnect":
        return
    raw = hello.get("text") or ""
    if len(raw) > 16384:
        raise ValueError("Handshake too large")
    data = json.loads(raw)
    if not isinstance(data, dict) or data.get("type") != "auth":
        raise HTTPException(401)
    user = await security.verify_user(data.get("access_token"))
    context = form_context(data.get("context"))
    page = page_context(data.get("page"))
    if page:
        context["current_page"] = page
    personal = farmer_snapshot(data.get("personal"))
    if personal:
        context["farmer_snapshot"] = personal
    farm = data.get("farm")
    if isinstance(farm, dict):
        for key, limit in (("crops", 160), ("area", 60), ("irrigation", 80)):
            value = farm.get(key)
            if isinstance(value, str) and value.strip() and len(value) <= limit:
                context[f"farm_{key}"] = value.strip()
    facts = data.get("facts")
    allow_memory = data.get("recall_enabled") is True
    if allow_memory:
        context["recall_enabled"] = True
    if isinstance(facts, list):
        approved = [
            fact.strip()
            for fact in facts[:5]
            if isinstance(fact, str) and 0 < len(fact.strip()) <= 160
        ]
        if approved:
            context["saved_facts"] = approved
    if not settings.client:
        raise HTTPException(503)
    if active.get(user, 0) >= 2 or sum(active.values()) >= 64:
        raise HTTPException(429)
    quota = security.quota
    lease = await asyncio.to_thread(quota.acquire, user) if hasattr(quota, "acquire") else None
    active[user] = active.get(user, 0) + 1
    try:
        if "exchange_id" in data:
            context["selected_exchange"] = await asyncio.wait_for(
                asyncio.to_thread(selected_exchange, user, data["exchange_id"]),
                timeout=4,
            )
        async with AsyncExitStack() as stack:
            model_attempt()
            connection = settings.client.aio.live.connect(
                model=settings.MODEL, config=build_config(context)
            )
            session = await asyncio.wait_for(
                stack.enter_async_context(connection), timeout=12
            )
            await asyncio.wait_for(bridge(ws, session, user, allow_memory), timeout=900)
    finally:
        active[user] -= 1
        if not active[user]:
            del active[user]
        if lease:
            await asyncio.to_thread(quota.release, lease)


@router.websocket("/ws/voice")
async def voice_websocket(websocket: WebSocket):
    if (
        websocket.headers.get("origin") not in settings.ORIGINS
        or websocket.query_params
    ):
        await websocket.close(code=1008)
        return
    await websocket.accept()
    try:
        if not await security.allow(("voice", security.peer(websocket)), 20):
            raise HTTPException(429)
        await serve(websocket)
        return
    except WebSocketDisconnect:
        return
    except HTTPException as exc:
        code = {401: 4401, 429: 4429}.get(exc.status_code, 1013)
    except (ValueError, RecursionError):
        code = 1008
    except Exception as exc:  # noqa: BLE001 - close socket without disclosing provider details
        log.warning("Voice session ended (%s)", type(exc).__name__)
        code = 1011
    try:
        await websocket.close(code=code)
    except (RuntimeError, OSError, WebSocketDisconnect):
        pass
