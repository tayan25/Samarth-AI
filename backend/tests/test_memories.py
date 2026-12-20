import unittest
from unittest.mock import MagicMock, patch
from datetime import datetime
from samarth import memories
from samarth.voice_config import build_config


class MemoryTests(unittest.TestCase):
    def test_disabled(self):
        self.assertNotIn(memories.TOOL, build_config({})["tools"])
        self.assertIn(memories.TOOL, build_config({"recall_enabled": True})["tools"])

    def test_lookup(self):
        db = MagicMock()
        query = db.table.return_value
        for name in ("select", "eq", "or_", "lte", "gte", "order", "limit"):
            getattr(query, name).return_value = query
        query.execute.return_value.data = [
            dict(note="Tomato leaves curling",category="problem", source_day="2026-12-11"),
            dict(note="I grow roses",category="crop",source_day="2026-12-10")]
        with patch.object(memories.settings, "supabase", db), patch.object(memories, "datetime") as clock:
            clock.now.return_value = datetime(2026,12,19)
            result = memories.recall("alice", {"query":"tomato","period":"last_week"})
            self.assertEqual(len(result["notes"]), 1)
            query.eq.assert_any_call("user_id", "alice")
            query.eq.assert_any_call("farm_preferences.memory_enabled", True)
            query.gte.assert_called_with("source_day","2026-12-07")
            query.lte.assert_called_with("source_day","2026-12-13")
            query.or_.assert_called_with("expires_on.is.null,expires_on.gt.2026-12-19")
            query.execute.return_value.data = []
            self.assertEqual(memories.recall("bob", {"query":"tomato"})["notes"], [])
            query.eq.assert_any_call("user_id", "bob")
            query.execute.side_effect = RuntimeError()
            self.assertIn("error", memories.recall("alice", {"query":"rice"}))
