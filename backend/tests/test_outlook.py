import unittest
from unittest.mock import AsyncMock, MagicMock, patch

from fastapi.testclient import TestClient

from main import app
from samarth.outlook import outlook


class WeatherOutlook(unittest.TestCase):
    def test_missing_values_keep_alignment(self):
        source = {"current": {"time": 3600}, "hourly": {
            "time": [3600, 7200, 10800], "precipitation_probability": [100, None, 75],
            "precipitation": [0, -1, 3.5], "relative_humidity_2m": [33, 102, False],
        }, "daily": {"time": [1], "temperature_2m_min": [0]}}
        result = outlook(source)
        a, b = result["hours"]
        self.assertIsNone(a["mm"])
        self.assertIsNone(a["chance"])
        self.assertEqual((b["time"], b["mm"], b["chance"]), (10800, 3.5, 75))
        self.assertIsNone(b["humidity"])
        self.assertEqual(result["days"][0]["low"], 0)

    def test_seven_days_and_measured_probability(self):
        weather, geo = MagicMock(), MagicMock()
        geo.json.return_value = {"address": {"city": "Test"}}
        weather.json.return_value = {
            "timezone": "Asia/Kolkata",
            "current": {"time": 5400, "temperature_2m": 20, "wind_speed_10m": 6,
                        "relative_humidity_2m": 50, "weather_code": 0},
            "daily": {"time": [1 + i * 86400 for i in range(8)]},
            "hourly": {"time": [7200], "precipitation_probability": [83]},
        }
        with patch("samarth.weather.httpx.AsyncClient.get",
                   new=AsyncMock(side_effect=[weather, geo])) as mock:
            response = TestClient(app).get("/weather?latitude=22&longitude=88")
        self.assertEqual(response.status_code, 200)
        result = response.json()
        self.assertEqual(result["rain_chance"], 83)
        self.assertEqual(len(result["outlook"]["days"]), 7)
        self.assertIn("wind_gusts_10m", mock.await_args_list[0].kwargs["params"]["hourly"])
