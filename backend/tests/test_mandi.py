import os
import unittest
from datetime import date
from unittest.mock import AsyncMock, patch

import httpx
from fastapi.testclient import TestClient

from main import app
from samarth.mandi import reports


class Markets(unittest.TestCase):
    def test_recent_matching_latest(self):
        row = dict(commodity="Rice", state="West Bengal", market="A",
                   arrival_date="08/12/2026", modal_price="2100")
        rows = [row, dict(row, arrival_date="14/12/2026", modal_price="2000"),
                dict(row, market="B"), dict(row, variety="Other"),
                dict(row, state="Punjab"), dict(row, commodity="Wheat"), None]
        for value in ["NaN", "", -1, "inf", None]:
            rows.append(dict(row, market="Bad", modal_price=value))
        for value in ["07/12/2026", "15/12/2026", "bad"]:
            rows.append(dict(row, market="Bad", arrival_date=value))
        result = reports(rows, "rice", "West Bengal", date(2026, 12, 14))
        self.assertEqual([r["price"] for r in result], [2000, 2100, 2100])

    @patch.dict(os.environ, DATA_GOV_IN_API_KEY="")
    def test_unconfigured(self):
        client = TestClient(app)
        self.assertEqual(client.get("/mandi?crop=Rice&state=Punjab").status_code, 503)
        self.assertEqual(client.get("/mandi?crop=*&state=Punjab").status_code, 422)

    @patch.dict(os.environ, DATA_GOV_IN_API_KEY="fixture")
    @patch("samarth.mandi.httpx.AsyncClient.get", new_callable=AsyncMock)
    def test_lookup(self, get):
        client = TestClient(app)
        path = "/mandi?crop=Rice&state=Punjab"
        get.return_value = httpx.Response(200, request=httpx.Request("GET", "https://example.org"),
                                          json={"records": [], "total": "900"})
        self.assertEqual(client.get(path).json(), {"rows": [], "limited": True})
        self.assertEqual(get.call_args.kwargs["params"]["filters[commodity]"], "Rice")
        get.side_effect = httpx.ReadTimeout("fixture")
        response = client.get(path)
        self.assertEqual(response.status_code, 502)
        self.assertNotIn("fixture", response.text)
