import unittest
from datetime import date, timedelta
from fastapi.testclient import TestClient
from main import app
from forecasting import run_forecast

client = TestClient(app)


class TestForecastingModule(unittest.TestCase):
    def test_health_endpoint(self):
        res = client.get("/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "ok")

    def test_insufficient_data_returns_guard_message(self):
        res = client.post(
            "/predict",
            json={
                "crop": "Tomato",
                "market": "Dharmapuri Uzhavar Sandhai",
                "horizon_days": 7,
                "records": [
                    {"source_date": "2026-12-10", "modal_price": 2200},
                    {"source_date": "2026-12-11", "modal_price": 2250},
                ],
            },
        )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["status"], "insufficient_data")
        self.assertIn("Insufficient historical data", body["message"])

    def test_chronological_forecast_with_duplicates_and_missing(self):
        start = date(2026, 12, 1)
        records = []
        for i in range(16):
            d = (start + timedelta(days=i)).isoformat()
            records.append(
                {
                    "source_date": d,
                    "modal_price": 2100 + i * 25,
                    "arrival_quantity": 300 + i * 10,
                }
            )
        # Add duplicate and invalid record to verify cleaning
        records.append({"source_date": "2026-12-05", "modal_price": 2200})
        records.append({"source_date": None, "modal_price": 9999})

        res = client.post(
            "/predict",
            json={
                "crop": "Tomato",
                "market": "Dharmapuri Uzhavar Sandhai",
                "horizon_days": 7,
                "records": records,
            },
        )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["status"], "ok")
        self.assertTrue(body["is_estimate"])
        self.assertIn("not guaranteed", body["disclaimer"].lower())
        self.assertGreater(body["predicted_price"], 0)
        self.assertLessEqual(body["estimated_range"]["low"], body["predicted_price"])
        self.assertGreaterEqual(body["estimated_range"]["high"], body["predicted_price"])
        self.assertIn(
            body["model_performance"]["selected_model"],
            ["RandomForestRegressor", "SeasonalNaiveBaseline"],
        )

    def test_demand_predict_endpoint(self):
        start = date(2026, 12, 1)
        records = [
            {
                "source_date": (start + timedelta(days=i)).isoformat(),
                "modal_price": 2000 + i * 40,
                "arrival_quantity": 400 - i * 10,
            }
            for i in range(10)
        ]
        res = client.post(
            "/demand-predict",
            json={"crop": "Tomato", "market": "Dharmapuri", "horizon_days": 7, "records": records},
        )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["status"], "ok")
        self.assertIn(body["demand_level"], ["high", "moderate", "low"])
        self.assertTrue(body["is_estimate"])


if __name__ == "__main__":
    unittest.main()
