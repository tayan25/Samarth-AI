import asyncio

from .eligibility import assess_scheme_eligibility
from .evidence import scheme_evidence
from .settings import supabase


async def get_government_scheme(scheme_id: str):
    """
    Retrieve a complete government scheme from the
    structured scheme database.

    This is generic and works for every scheme using
    its scheme_id.
    """

    try:
        # ---------------------------------------------
        # 1. Get main scheme record
        # ---------------------------------------------

        scheme_response = await asyncio.to_thread(
            lambda: (
                supabase.table("government_schemes")
                .select("*")
                .eq("scheme_id", scheme_id)
                .limit(1)
                .execute()
            )
        )

        schemes = scheme_response.data or []

        if not schemes:
            return {
                "scheme_id": scheme_id,
                "found": False,
                "scheme": None,
                "status": "missing",
                "sources": [],
            }

        scheme = schemes[0]

        # ---------------------------------------------
        # 2. Get scheme benefits
        # ---------------------------------------------

        benefits_response = await asyncio.to_thread(
            lambda: (
                supabase.table("scheme_benefits")
                .select("*")
                .eq("scheme_id", scheme_id)
                .execute()
            )
        )

        benefits = benefits_response.data or []

        # ---------------------------------------------
        # 3. Get eligibility rules
        # ---------------------------------------------

        eligibility_response = await asyncio.to_thread(
            lambda: (
                supabase.table("scheme_eligibility_rules")
                .select("*")
                .eq("scheme_id", scheme_id)
                .execute()
            )
        )

        eligibility_rules = eligibility_response.data or []

        # ---------------------------------------------
        # 4. Get required documents
        # ---------------------------------------------

        documents_response = await asyncio.to_thread(
            lambda: (
                supabase.table("scheme_documents")
                .select("*")
                .eq("scheme_id", scheme_id)
                .execute()
            )
        )

        documents = documents_response.data or []

        # ---------------------------------------------
        # 5. Get verified sources
        # ---------------------------------------------

        sources_response = await asyncio.to_thread(
            lambda: (
                supabase.table("scheme_sources")
                .select("*")
                .eq("scheme_id", scheme_id)
                .execute()
            )
        )

        sources = sources_response.data or []
        evidence = scheme_evidence(scheme, sources)
        if evidence["status"] != "available":
            return {"scheme_id": scheme_id, "found": False, **evidence}

        # ---------------------------------------------
        # 6. Get scheme relationships
        # ---------------------------------------------

        relationships_response = await asyncio.to_thread(
            lambda: (
                supabase.table("scheme_relationships")
                .select("*")
                .eq("scheme_id", scheme_id)
                .execute()
            )
        )

        relationships = relationships_response.data or []

        # ---------------------------------------------
        # 7. Return complete structured scheme
        # ---------------------------------------------

        result = {
            "scheme_id": scheme_id,
            "found": True,
            "scheme": scheme,
            "benefits": benefits,
            "eligibility_rules": eligibility_rules,
            "documents": documents,
            **evidence,
            "relationships": relationships,
        }

        return result

    except Exception:  # noqa: BLE001 - isolate provider failures from live chat
        return {
            "scheme_id": scheme_id,
            "found": False,
            "scheme": None,
            "benefits": [],
            "eligibility_rules": [],
            "documents": [],
            "sources": [],
            "relationships": [],
            "status": "unavailable",
            "error": "Knowledge service unavailable",
        }


async def get_benefit_eligibility_rules(scheme_id: str, benefit_id: str):
    """
    Retrieve eligibility rules linked to a specific
    benefit of a government scheme.
    """

    try:
        # 1. Verify that the requested benefit exists

        benefit_response = await asyncio.to_thread(
            lambda: (
                supabase.table("scheme_benefits")
                .select("*")
                .eq("scheme_id", scheme_id)
                .eq("benefit_id", benefit_id)
                .limit(1)
                .execute()
            )
        )

        benefits = benefit_response.data or []

        if not benefits:
            return {
                "found": False,
                "scheme_id": scheme_id,
                "benefit_id": benefit_id,
                "benefit": None,
                "eligibility_rules": [],
            }

        benefit = benefits[0]

        # 2. Retrieve rule mappings for this benefit

        mapping_response = await asyncio.to_thread(
            lambda: (
                supabase.table("scheme_benefit_rules")
                .select("rule_id")
                .eq("scheme_id", scheme_id)
                .eq("benefit_id", benefit_id)
                .execute()
            )
        )

        mappings = mapping_response.data or []

        rule_ids = [item["rule_id"] for item in mappings]

        # 3. Retrieve the actual eligibility rules

        eligibility_rules = []

        if rule_ids:
            rules_response = await asyncio.to_thread(
                lambda: (
                    supabase.table("scheme_eligibility_rules")
                    .select("*")
                    .eq("scheme_id", scheme_id)
                    .in_("rule_id", rule_ids)
                    .order("priority")
                    .execute()
                )
            )

            eligibility_rules = rules_response.data or []

        # 4. Return benefit and its eligibility rules

        return {
            "found": True,
            "scheme_id": scheme_id,
            "benefit_id": benefit_id,
            "benefit": benefit,
            "total_rules": len(eligibility_rules),
            "eligibility_rules": eligibility_rules,
        }

    except Exception:  # noqa: BLE001 - isolate provider failures from live chat
        return {
            "found": False,
            "scheme_id": scheme_id,
            "benefit_id": benefit_id,
            "benefit": None,
            "total_rules": 0,
            "eligibility_rules": [],
            "error": "Knowledge service unavailable",
        }


async def check_benefit_eligibility(scheme_id: str, benefit_id: str, user_data: dict):
    """
    Retrieve benefit-specific eligibility rules
    and evaluate them against applicant information.
    """

    try:
        scheme = await get_government_scheme(scheme_id)
        if not scheme.get("found"):
            return scheme

        retrieval = await get_benefit_eligibility_rules(scheme_id, benefit_id)

        if not retrieval.get("found"):
            return {
                "found": False,
                "status": "unavailable" if retrieval.get("error") else "missing",
                "sources": scheme["sources"],
                "error": retrieval.get("error", "Benefit not found."),
            }

        # 2. Get the retrieved rules

        rules = retrieval.get("eligibility_rules", [])
        if not rules:
            return {
                "found": False,
                "status": "missing",
                "sources": scheme["sources"],
                "error": "No mapped rules. Do not assess eligibility.",
            }

        # 3. Evaluate eligibility

        assessment = assess_scheme_eligibility(rules, user_data)

        # 4. Return complete assessment

        return {
            "found": True,
            "scheme_id": scheme_id,
            "benefit_id": benefit_id,
            "benefit": retrieval["benefit"],
            "assessment": assessment,
            "sources": scheme["sources"],
            "status": "needs_details"
            if assessment["assessment"] == "needs_more_information"
            else "available",
        }

    except Exception:  # noqa: BLE001 - isolate provider failures from live chat
        return {
            "found": False,
            "scheme_id": scheme_id,
            "benefit_id": benefit_id,
            "status": "unavailable",
            "error": "Knowledge service unavailable",
        }
