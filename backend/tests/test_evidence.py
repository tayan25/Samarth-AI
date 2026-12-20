"""Offline reference cases. No user profiles or external API calls."""

import unittest
from datetime import date, timedelta
from unittest.mock import AsyncMock, MagicMock, patch

from samarth import advisory, knowledge, schemes
from samarth.evidence import document_evidence, scheme_evidence, trusted_url

TODAY = date.today().isoformat()
PORTAL = "https://pmkisan.gov.in/"
SCHEME = {
    "source_title": "PM-KISAN",
    "source_url": PORTAL,
    "last_verified": TODAY,
    "coverage_scope": "India",
}


class EvidenceTests(unittest.IsolatedAsyncioTestCase):
    def test_reference_questions_use_expected_official_source(self):
        with patch("samarth.evidence.datetime") as clock:
            clock.now.return_value.date.return_value = date(2026, 12, 14)
            for question in (
                "How can I check PM-KISAN status?",
                "পিএম কিসানের অবস্থা কোথায় দেখব?",
                "पीएम किसान की स्थिति कहाँ देखें?",
            ):
                result = knowledge.lookup(question)
                self.assertEqual(result["sources"][0]["url"], PORTAL)
                self.assertIn("Know Your Status", result["results"][0]["content"])
            for question in (
                "Does MUDRA cover dairy?",
                "মুদ্রা ঋণে দুগ্ধ ব্যবসা হয়?",
                "मुद्रा ऋण में डेयरी शामिल है?",
            ):
                result = knowledge.lookup(question)
                self.assertEqual(
                    result["sources"][0]["url"],
                    "https://www.financialservices.gov.in/node/3467",
                )
                self.assertIn("dairy", result["results"][0]["content"])
            self.assertIsNone(knowledge.reviewed_reference("PM-KISAN eligibility"))
            clock.now.return_value.date.return_value = date(2028, 1, 1)
            self.assertIsNone(knowledge.reviewed_reference("PM-KISAN status"))

    def setUp(self):
        self.db = MagicMock()
        self.db.table.return_value.select.return_value.in_.return_value.execute.return_value.data = [
            {"id": "s", "name": "PM-KISAN", "url": PORTAL}
        ]
        self.doc = {
            "source_id": "s",
            "title": "PM-KISAN",
            "content": "Use Know Your Status in Farmers Corner.",
            "last_updated": TODAY,
            "state": "India",
        }

    def test_only_public_https(self):
        self.assertEqual(trusted_url(PORTAL), PORTAL)
        for url in [
            "http://pmkisan.gov.in",
            "javascript:void(0)",
            "https://gov.in.evil.com",
            "https://evil.com@pmkisan.gov.in",
            "https://evil.com\\@pmkisan.gov.in",
            "https://127.0.0.1",
        ]:
            self.assertIsNone(trusted_url(url))

    def test_review_and_expiry(self):
        current = scheme_evidence(SCHEME, [])
        self.assertEqual(current["sources"][0]["state"], "India")
        self.assertEqual(current["status"], "available")
        old = (date.today() - timedelta(days=181)).isoformat()
        for change in [
            {"last_verified": old},
            {"valid_until": old},
            {"status": "closed"},
        ]:
            self.assertEqual(
                scheme_evidence({**SCHEME, **change}, [])["status"], "outdated"
            )
        self.assertEqual(
            scheme_evidence({**SCHEME, "last_verified": None}, [])["status"],
            "unverified",
        )

    def test_conflict_and_undocumented_rows(self):
        self.assertEqual(
            document_evidence(self.db, [{"category": "testing"}])["results"], []
        )
        result = document_evidence(
            self.db, [self.doc, {**self.doc, "content": "A conflicting test version"}]
        )
        self.assertEqual((result["status"], result["results"]), ("conflict", []))
        result = document_evidence(self.db, [self.doc])
        self.assertIsNone(result["sources"][0]["checked"])
        self.assertEqual(result["sources"][0]["updated"], TODAY)

    async def test_failure_and_no_results_differ(self):
        with patch.object(knowledge, "lookup", side_effect=RuntimeError("internal")):
            result = await knowledge.search_knowledge_base_tool("rice")
            self.assertEqual(result["status"], "unavailable")
            self.assertNotIn("internal", str(result))
        self.assertEqual(document_evidence(self.db, [])["status"], "missing")

    async def test_empty_and_incomplete_eligibility(self):
        with (
            patch.object(
                schemes,
                "get_government_scheme",
                AsyncMock(return_value={"found": True, "sources": []}),
            ),
            patch.object(
                schemes, "get_benefit_eligibility_rules", AsyncMock()
            ) as rules,
        ):
            rules.return_value = {"found": True, "benefit": {}, "eligibility_rules": []}
            self.assertEqual(
                (await schemes.check_benefit_eligibility("example", "test", {}))[
                    "status"
                ],
                "missing",
            )
            rules.return_value["eligibility_rules"] = [
                {
                    "field_name": "age",
                    "mandatory": True,
                    "operator": ">=",
                    "expected_value": 18,
                }
            ]
            result = await schemes.check_benefit_eligibility("example", "test", {})
            self.assertEqual(result["status"], "needs_details")

    def test_multilingual_citations(self):
        evidence = document_evidence(self.db, [self.doc])
        with (
            patch.object(advisory, "client") as ai,
            patch.object(advisory, "supabase"),
            patch.object(advisory, "lookup", return_value=evidence),
        ):
            for question, answer in [
                ("How can I check PM-KISAN status?", "Use Know Your Status [1]"),
                ("পিএম কিসানের অবস্থা কোথায় দেখব?", "Know Your Status বেছে নিন [1]"),
                ("पीएम किसान की स्थिति कहाँ देखें?", "Know Your Status चुनें [1]"),
            ]:
                ai.models.generate_content.return_value.text = answer
                result = advisory.ask_samarth(question)
                self.assertEqual(result["sources"][0]["url"], PORTAL)
                self.assertEqual(result["answer"], answer)
            for invalid in ["Unsupported claim", "Invalid source [99]"]:
                ai.models.generate_content.return_value.text = invalid
                self.assertEqual(
                    advisory.ask_samarth("PM-KISAN")["status"], "unverified"
                )
