import json
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from main import app
from samarth import security, settings

PLOT = dict(location="Nadia, West Bengal", climate="Mild winter", soil="Loam",
            water="Irrigation available", season="Winter", demand="Unknown",
            acres=0.5, budget=15000, locale="bn")
CROP = dict(name="A", fit="Example", risk="Example", cost=[20000, 40000],
            kg=[1000, 2000], price=[10, 25], days=[90, 120])
PATH = "/crops/recommend"


class CropTests(unittest.TestCase):
    def setUp(self):
        self.http = TestClient(app)
        self.addCleanup(self.http.close)
        self.generate = AsyncMock()
        mock = SimpleNamespace(aio=SimpleNamespace(models=SimpleNamespace(
            generate_content=self.generate)))
        for p in [patch.object(settings, "client", mock),
                  patch.object(security, "quota", security.Window())]:
            p.start()
            self.addCleanup(p.stop)

    def login(self):
        app.dependency_overrides[security.signed_in] = lambda: "fixture"
        self.addCleanup(app.dependency_overrides.pop, security.signed_in)

    def test_requires_login(self):
        self.assertIn(self.http.post(PATH, json=PLOT).status_code, (401, 403))
        self.generate.assert_not_called()

    def test_plot_inputs(self):
        self.login()
        for change in [dict(acres=0), dict(demand=" "), dict(budget=-1), dict(locale="x")]:
            self.assertEqual(self.http.post(PATH, json={**PLOT, **change}).status_code, 422)
        self.assertEqual(self.http.post(PATH, content=b"x"*8193).status_code, 413)
        self.generate.assert_not_called()

    def test_intervals_and_budget(self):
        self.login()
        rows = [CROP, dict(CROP, name="B", cost=[31000, 40000]),
                dict(CROP, name="C", cost=[10000, 30000])]
        self.generate.return_value = SimpleNamespace(text=json.dumps(dict(crops=rows)))
        response = self.http.post(PATH, json=PLOT)
        self.assertEqual(response.headers["cache-control"], "no-store")
        self.assertEqual(json.loads(self.generate.call_args.kwargs["contents"]), PLOT)
        first, second = response.json()["crops"]
        self.assertEqual(first["name"], "C")
        self.assertFalse(first["over"])
        self.assertTrue(second["over"])
        self.assertEqual(second["kg"], [500, 1000])
        self.assertEqual(second["cost"], [10000, 20000])
        self.assertEqual(second["profit"], [-15000, 15000])

    def test_empty_invalid_and_unavailable(self):
        self.login()
        self.generate.return_value = SimpleNamespace(text='{"crops":[]}')
        self.assertEqual(self.http.post(PATH, json=PLOT).json(), {"crops": []})
        for pair in [[20, 3], [-1, 3], [20]]:
            self.generate.return_value.text = json.dumps(dict(crops=[dict(CROP, price=pair)]))
            self.assertEqual(self.http.post(PATH, json=PLOT).status_code, 502)
        self.generate.side_effect = TimeoutError()
        self.assertEqual(self.http.post(PATH, json=PLOT).status_code, 502)
