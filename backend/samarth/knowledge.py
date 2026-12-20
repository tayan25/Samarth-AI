import asyncio

from google.genai import types

from .evidence import card, document_evidence
from .settings import TEXT_MODEL, client, supabase

EMBEDDING_MODEL = "gemini-embedding-2"


def generate_embedding(text: str):

    result = client.models.embed_content(
        model=EMBEDDING_MODEL,
        contents=text,
        config=types.EmbedContentConfig(output_dimensionality=768),
    )

    return result.embeddings[0].values


async def resolve_contextual_query(query: str, conversation_history=None):
    """
    Convert a contextual/follow-up query into a self-contained query
    using the previous conversation.

    This is generic and is NOT limited to agriculture.
    """

    if not query:
        return query

    if not conversation_history:
        return query

    try:
        # Use recent conversation for context
        history_text = "\n".join(conversation_history[-12:])

        prompt = f"""
You are a conversation context resolver for Samarth AI.

Your job is to rewrite the user's latest query so that it is
fully understandable without needing the previous conversation.

IMPORTANT RULES:

1. Use the previous conversation to resolve references such as:
   - this
   - that
   - it
   - they
   - them
   - this variety
   - this vehicle
   - this machine
   - the same one
   - the above
   - that scheme
   - that person
   - that product
   - or any similar contextual reference.

2. If the latest query already contains all necessary information,
   return it unchanged.

3. Do NOT answer the question.

4. Do NOT add information that was not present in the conversation.

5. Do NOT assume an entity if the conversation does not provide one.

6. Make the result a natural, self-contained search/query sentence.

7. This must work for ANY topic, not only agriculture.

PREVIOUS CONVERSATION:
{history_text}

LATEST QUERY:
{query}

RETURN ONLY THE REWRITTEN QUERY.
"""

        result = await asyncio.to_thread(
            client.models.generate_content, model=TEXT_MODEL, contents=prompt
        )

        resolved = (result.text or "").strip()

        if resolved:
            return resolved

        return query

    except Exception:  # noqa: BLE001 - isolate provider failures from live chat
        return query


def reviewed_reference(query):
    """Narrow, manually checked facts for questions that vector search confuses."""
    text = query.casefold().replace("-", " ")
    kisan = any(
        key in text for key in ("pm kisan", "pmkisan", "পিএম কিসান", "पीएम किसान")
    )
    mudra = any(key in text for key in ("pmmy", "mudra", "মুদ্রা", "मुद्रा"))
    if (
        kisan
        and not mudra
        and any(
            word in text
            for word in ("status", "অবস্থা", "স্থিতি", "স্ট্যাটাস", "स्थिति", "स्टेटस")
        )
    ):
        name = "PM-KISAN · Farmers Corner"
        url = "https://pmkisan.gov.in/"
        content = "To check a PM-KISAN application or payment, open Farmers Corner and choose Know Your Status. Samarth cannot see a person's status. Enter personal details only on the official portal."
    elif (
        mudra
        and not kisan
        and any(
            word in text
            for word in ("dairy", "poultry", "ডেয়ারি", "দুগ্ধ", "পোল্ট্রি", "डेयरी", "मुर्गी")
        )
    ):
        name = "Department of Financial Services · PMMY"
        url = "https://www.financialservices.gov.in/node/3467"
        content = "PMMY covers allied activities including dairy and poultry. This describes the activity, not individual eligibility or loan approval. Confirm current terms with the lender."
    else:
        return None
    ref = card(name, url, "India", checked="2026-12-14")
    if not ref or not ref["checked"] or ref["stale"]:
        return None
    return {
        "status": "available",
        "results": [
            {"title": name, "content": content, "state": "India", "source": ref}
        ],
        "sources": [ref],
    }


def lookup(query):
    reviewed = reviewed_reference(query)
    if reviewed:
        return reviewed
    response = supabase.rpc(
        "match_knowledge_documents",
        {
            "query_embedding": generate_embedding(query),
            "match_threshold": 0.20,
            "match_count": 5,
        },
    ).execute()
    return document_evidence(supabase, response.data or [])


async def search_knowledge_base_tool(query):
    try:
        return {"query": query, **await asyncio.to_thread(lookup, query)}
    except Exception:  # noqa: BLE001 - keep provider errors private
        return {
            "status": "unavailable",
            "error": "Knowledge service unavailable",
            "results": [],
            "sources": [],
        }
