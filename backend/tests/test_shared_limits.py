import multiprocessing
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import HTTPException
from samarth.shared_limits import SharedWindow, configured_window


def worker(path, start, results):
    quota = SharedWindow(path)
    start.wait(10)
    results.put(sum(quota.allow(("turn", "fixture-user"), 7) for _ in range(7)))


class WorkerLimits(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "limits.sqlite3"

    def test_two_processes(self):
        ctx = multiprocessing.get_context("spawn")
        start, results = ctx.Barrier(2), ctx.Queue()
        processes = [ctx.Process(target=worker, args=(self.path, start, results)) for _ in range(2)]
        for p in processes:
            p.start()
        for p in processes:
            p.join(25)
            if p.is_alive():
                p.terminate()
                p.join()
            self.assertEqual(p.exitcode, 0)
        self.assertEqual(results.get(timeout=2) + results.get(timeout=2), 7)
        self.assertNotIn(b"fixture-user", self.path.read_bytes())

    def test_expiry_and_voice(self):
        a, b = SharedWindow(self.path), SharedWindow(self.path)
        with patch("samarth.shared_limits.time.time", return_value=100):
            self.assertTrue(a.allow("a", 1))
            self.assertFalse(b.allow("a", 1))
            self.assertTrue(b.allow("b", 1))
            key = a.acquire("a")
            b.acquire("a")
            with self.assertRaises(HTTPException) as error:
                a.acquire("a")
            self.assertEqual(error.exception.status_code, 429)
            a.release(key)
            b.acquire("a")
        with patch("samarth.shared_limits.time.time", return_value=1100):
            self.assertTrue(b.allow("a", 1))
            self.assertTrue(b.acquire("a"))

    def test_configuration(self):
        with patch.dict("os.environ", {"WEB_CONCURRENCY":"2","SAMARTH_LIMIT_DB":""}):
            with self.assertRaises(RuntimeError):
                configured_window(None)
