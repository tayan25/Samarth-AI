from decimal import Decimal
import unittest
from pilot_report import summarize


class PilotReport(unittest.TestCase):
    def test_aggregate(self):
        row = dict(version=1, id="30000000-0000-4000-8000-000000000001", locale="bn",
                   task="voice", completed=True, helpful=True, turns=3, failed=1)
        other = dict(row, id="30000000-0000-4000-8000-000000000002", completed=False, helpful=None)
        totals = summarize([row, other], Decimal("12"))
        self.assertEqual(totals["overall"], dict(sessions=2, completed=1, rated=1, helpful=1,
                                               voice_turns=6, voice_failures=2))
        self.assertEqual(totals["cost_inr_per_completed_session"], "12.00")
        self.assertIsNone(summarize([other], Decimal("12"))["cost_inr_per_completed_session"])
        for sample in ([row,row], [dict(row, transcript="private")], [dict(row, failed=7)]):
            with self.assertRaises(ValueError):
                summarize(sample, Decimal("12"))
