import base64
import unittest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


class TestSmartFarmingAI(unittest.TestCase):
    def test_disease_detect_rejects_invalid_bytes(self):
        bad_b64 = base64.b64encode(b"not-an-image").decode("ascii")
        res = client.post(
            "/smart-farming/disease-detect",
            json={"image_base64": bad_b64, "mime_type": "image/jpeg", "crop_name": "Tomato"},
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "invalid_image")

    def test_disease_detect_accepts_valid_png_signature(self):
        # Minimal valid 1x1 green PNG
        png_bytes = base64.b64decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        )
        res = client.post(
            "/smart-farming/disease-detect",
            json={
                "image_base64": base64.b64encode(png_bytes).decode("ascii"),
                "mime_type": "image/png",
                "crop_name": "Tomato",
                "file_name": "sample.png",
            },
        )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["status"], "ok")
        self.assertTrue(body["is_preliminary_screening"])
        self.assertTrue(body["expert_verification_recommended"])
        self.assertGreaterEqual(len(body["predictions"]), 1)

    def test_crop_recommend_ranks_crops(self):
        res = client.post(
            "/smart-farming/crop-recommend",
            json={
                "soil_ph": 6.5,
                "location": "Dharmapuri",
                "season": "kharif",
                "water_availability": "medium",
                "soil_type": "red",
                "temperature_c": 27,
                "rainfall_mm": 75,
                "historical_crops": ["Onion"],
            },
        )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["status"], "ok")
        self.assertTrue(body["expert_verification_recommended"])
        self.assertGreaterEqual(len(body["recommendations"]), 3)
        scores = [r["suitability_score"] for r in body["recommendations"]]
        self.assertEqual(scores, sorted(scores, reverse=True))

    def test_soil_and_fertilizer_analysis(self):
        soil = client.post(
            "/smart-farming/soil-analyze",
            json={"crop_name": "Tomato", "ph": 5.3, "nitrogen": 180, "phosphorus": 9, "potassium": 90},
        ).json()
        self.assertEqual(soil["parameters"]["ph"]["status"], "acidic")
        self.assertEqual(soil["parameters"]["nitrogen_kg_ha"]["status"], "low")

        fert = client.post(
            "/smart-farming/fertilizer-recommend",
            json={"crop_name": "Tomato", "area_acres": 2, "nitrogen_status": "low"},
        ).json()
        self.assertEqual(fert["status"], "ok")
        self.assertGreater(fert["estimated_nutrients_kg"]["nitrogen"], 0)

    def test_irrigation_pest_calendar_yield(self):
        irr = client.post(
            "/smart-farming/irrigation-recommend",
            json={"crop_name": "Tomato", "rain_probability_pct": 85, "recent_rain_mm": 12},
        ).json()
        self.assertEqual(irr["action"], "delay")

        pest = client.post(
            "/smart-farming/pest-identify",
            json={"crop_name": "Tomato", "symptoms": "yellowing leaves with sticky curl and white fly"},
        ).json()
        self.assertEqual(pest["status"], "ok")
        self.assertGreaterEqual(len(pest["matches"]), 1)

        cal = client.get("/smart-farming/crop-calendar?crop_name=Tomato&sowing_date=2026-12-01").json()
        self.assertEqual(cal["status"], "ok")
        self.assertEqual(len(cal["stages"]), 5)
        self.assertEqual(cal["stages"][0]["start_date"], "2026-12-01")

        yld = client.post(
            "/smart-farming/yield-predict",
            json={"crop_name": "Tomato", "area_acres": 2, "soil_quality": "good", "irrigation_type": "drip"},
        ).json()
        self.assertEqual(yld["status"], "ok")
        self.assertTrue(yld["is_estimate"])
        self.assertLess(yld["estimated_range_kg"]["low"], yld["estimated_total_yield_kg"])

        bad_yld = client.post(
            "/smart-farming/yield-predict",
            json={"crop_name": "UnknownExoticCrop", "area_acres": 1},
        ).json()
        self.assertEqual(bad_yld["status"], "insufficient_data")


if __name__ == "__main__":
    unittest.main()
