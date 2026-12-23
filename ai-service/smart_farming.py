"""
VayalVetri AI — Phase 4 Smart Farming Intelligence Engine.

Provides transparent, deterministic agronomic rule-based engines and
preliminary leaf-image color/texture screening with explicit confidence,
uncertainty bounds, limitations, and expert-verification flags.
"""

from __future__ import annotations

import base64
import io
from typing import Any

import numpy as np

# ---------------------------------------------------------------------------
# Reference agronomic knowledge base (Tamil Nadu / South India focus)
# ---------------------------------------------------------------------------

CROP_PROFILES: dict[str, dict[str, Any]] = {
    "Paddy (ADT-43)": {
        "name_ta": "நெல் (ADT-43)",
        "ph_range": (5.5, 7.2),
        "seasons": ["kharif", "kuruvai", "samba", "navarai"],
        "water": "high",
        "temp_range": (22, 36),
        "rain_range": (80, 220),
        "ideal_npk": (120, 40, 40),
        "baseline_yield_kg_per_acre": 2200,
        "duration_days": 115,
        "soils": ["clay", "alluvial", "loamy"],
        "stages": [
            ("Land Preparation & Puddling", "நிலப் பண்பாடு மற்றும் சேறு ஓட்டுதல்", 0, 10),
            ("Nursery & Transplanting", "நாற்றங்கால் மற்றும் நடவு", 11, 30),
            ("Active Tillering & Vegetative", "தூர் பிடித்தல் மற்றும் வளர்ச்சி பருவம்", 31, 60),
            ("Panicle Initiation & Flowering", "கதிர் உருவாக்கம் மற்றும் பூக்கும் பருவம்", 61, 88),
            ("Grain Filling & Harvest", "மணி பிடித்தல் மற்றும் அறுவடை", 89, 115),
        ],
    },
    "Tomato": {
        "name_ta": "தக்காளி",
        "ph_range": (6.0, 7.0),
        "seasons": ["kharif", "rabi", "summer"],
        "water": "medium",
        "temp_range": (18, 32),
        "rain_range": (40, 120),
        "ideal_npk": (75, 100, 50),
        "baseline_yield_kg_per_acre": 9000,
        "duration_days": 85,
        "soils": ["loamy", "red", "sandy loam"],
        "stages": [
            ("Land Preparation & Basal FYM", "நிலப் பண்பாடு மற்றும் அடி உரம்", 0, 7),
            ("Transplanting & Establishment", "நடவு மற்றும் வேர் பிடித்தல்", 8, 22),
            ("Vegetative & Staking", "வளர்ச்சி மற்றும் கம்பு நடுதல்", 23, 40),
            ("Flowering & Fruit Set", "பூக்கும் மற்றும் காய் பிடிக்கும் பருவம்", 41, 64),
            ("Picking & Harvest", "பறிப்பு மற்றும் அறுவடை", 65, 85),
        ],
    },
    "Onion": {
        "name_ta": "வெங்காயம்",
        "ph_range": (6.0, 7.5),
        "seasons": ["kharif", "rabi"],
        "water": "low",
        "temp_range": (16, 30),
        "rain_range": (25, 90),
        "ideal_npk": (60, 60, 30),
        "baseline_yield_kg_per_acre": 5500,
        "duration_days": 100,
        "soils": ["red", "loamy", "sandy loam", "black"],
        "stages": [
            ("Bed Preparation", "பாத்தி அமைத்தல்", 0, 7),
            ("Transplanting / Sowing", "நடவு / விதைப்பு", 8, 20),
            ("Leaf Growth", "தாள் வளர்ச்சி", 21, 50),
            ("Bulb Development", "காய் பெருக்கம்", 51, 82),
            ("Curing & Harvest", "உலர்த்துதல் மற்றும் அறுவடை", 83, 100),
        ],
    },
    "Turmeric (Finger)": {
        "name_ta": "மஞ்சள்",
        "ph_range": (5.5, 7.5),
        "seasons": ["kharif", "annual"],
        "water": "medium",
        "temp_range": (20, 35),
        "rain_range": (80, 180),
        "ideal_npk": (60, 30, 60),
        "baseline_yield_kg_per_acre": 2000,
        "duration_days": 255,
        "soils": ["red", "loamy", "alluvial"],
        "stages": [
            ("Land Preparation & Ridges", "நிலப் பண்பாடு மற்றும் பார் அமைத்தல்", 0, 15),
            ("Rhizome Planting & Mulching", "கிழங்கு நடவு மற்றும் மூடாக்கு", 16, 45),
            ("Vegetative Sprouting", "முளைப்பு மற்றும் வளர்ச்சி", 46, 120),
            ("Rhizome Bulking", "கிழங்கு பெருக்கம்", 121, 210),
            ("Leaf Drying & Harvest", "இலை உலர்தல் மற்றும் அறுவடை", 211, 255),
        ],
    },
    "Brinjal": {
        "name_ta": "கத்திரிக்காய்",
        "ph_range": (5.8, 6.8),
        "seasons": ["kharif", "rabi", "summer"],
        "water": "medium",
        "temp_range": (20, 34),
        "rain_range": (40, 120),
        "ideal_npk": (100, 50, 30),
        "baseline_yield_kg_per_acre": 7500,
        "duration_days": 110,
        "soils": ["loamy", "red", "black"],
        "stages": [
            ("Bed Preparation & Basal", "பாத்தி அமைத்தல் மற்றும் அடி உரம்", 0, 7),
            ("Transplanting", "நடவு", 8, 25),
            ("Vegetative Branching", "கிளை வளர்ச்சி", 26, 50),
            ("Flowering & Fruiting", "பூத்தல் மற்றும் காய்த்தல்", 51, 80),
            ("Multiple Picking Harvest", "தொடர் அறுவடை", 81, 110),
        ],
    },
    "Groundnut": {
        "name_ta": "நிலக்கடலை",
        "ph_range": (6.0, 7.0),
        "seasons": ["kharif", "rabi"],
        "water": "low",
        "temp_range": (22, 34),
        "rain_range": (40, 100),
        "ideal_npk": (25, 50, 75),
        "baseline_yield_kg_per_acre": 900,
        "duration_days": 105,
        "soils": ["sandy loam", "red", "loamy"],
        "stages": [
            ("Land Preparation & Seed Treatment", "நிலப் பண்பாடு மற்றும் விதை நேர்த்தி", 0, 7),
            ("Sowing & Germination", "விதைப்பு மற்றும் முளைப்பு", 8, 22),
            ("Flowering & Pegging", "பூத்தல் மற்றும் விழுது இறங்குதல்", 23, 55),
            ("Pod Development", "காய் முதிர்ச்சி", 56, 88),
            ("Harvest & Sun Drying", "அறுவடை மற்றும் காய வைத்தல்", 89, 105),
        ],
    },
    "Potato": {
        "name_ta": "உருளைக்கிழங்கு",
        "ph_range": (5.2, 6.4),
        "seasons": ["rabi", "autumn"],
        "water": "medium",
        "temp_range": (12, 24),
        "rain_range": (30, 80),
        "ideal_npk": (120, 120, 120),
        "baseline_yield_kg_per_acre": 7000,
        "duration_days": 95,
        "soils": ["loamy", "sandy loam"],
        "stages": [
            ("Land Preparation & Tubers", "நிலப் பண்பாடு", 0, 10),
            ("Sprouting & Emergence", "முளைப்பு பருவம்", 11, 28),
            ("Vegetative & Earthing Up", "வளர்ச்சி மற்றும் மண் அணைத்தல்", 29, 50),
            ("Tuber Initiation & Bulking", "கிழங்கு பிடித்தல் மற்றும் பெருக்கம்", 51, 80),
            ("Haulm Cutting & Harvest", "அறுவடை", 81, 95),
        ],
    },
}

PEST_DATABASE: list[dict[str, Any]] = [
    {
        "pest": "Whitefly / Leaf Curl Vector",
        "pest_ta": "வெள்ளை ஈ",
        "crops": ["tomato", "brinjal", "chilli"],
        "keywords": ["white", "fly", "curl", "sticky", "yellowing", "மஞ்சள்", "சுருட்டல்", "வெள்ளை"],
        "severity": "moderate",
        "ipm_steps": [
            "Install 10–12 yellow sticky traps per acre to monitor adults.",
            "Spray neem oil 3% or neem seed kernel extract (NSKE 5%) in late evening.",
            "Remove severely curled host weeds around field bunds.",
            "Consult an agricultural officer before any systemic insecticide use.",
        ],
    },
    {
        "pest": "Fruit & Shoot Borer",
        "pest_ta": "தண்டு மற்றும் காய் துளைப்பான்",
        "crops": ["brinjal", "tomato"],
        "keywords": ["hole", "bore", "wilt", "droop", "fruit", "tunnel", "துளை", "வாடல்"],
        "severity": "high",
        "ipm_steps": [
            "Install pheromone traps (5 traps/acre) for early adult detection.",
            "Clip and destroy wilted shoots and bored fruits weekly.",
            "Release egg parasitoid Trichogramma where advised by local extension.",
            "Seek expert confirmation before selecting targeted chemical control.",
        ],
    },
    {
        "pest": "Aphids / Thrips (Sucking Pests)",
        "pest_ta": "அசுவினி / இலைப்பேன்",
        "crops": ["onion", "tomato", "groundnut", "brinjal"],
        "keywords": ["silver", "curl", "tip", "dry", "tiny", "black", "suck", "அசுவினி", "பேன்"],
        "severity": "moderate",
        "ipm_steps": [
            "Use blue sticky traps for thrips monitoring.",
            "Preserve natural predators such as ladybird beetles.",
            "Apply neem oil soap solution (2–3 ml/L) under leaf undersides.",
            "Maintain balanced nitrogen to avoid overly succulent leaves.",
        ],
    },
    {
        "pest": "Stem Borer / Leaf Folder",
        "pest_ta": "தண்டுத் துளைப்பான் / இலைச் சுருட்டுப் புழு",
        "crops": ["paddy", "rice"],
        "keywords": ["dead heart", "white ear", "fold", "roll", "rice", "paddy", "நெல்", "சுருட்டு"],
        "severity": "high",
        "ipm_steps": [
            "Avoid excess top-dressed nitrogen fertilizer.",
            "Use light traps or pheromone traps to track moth flight.",
            "Clip leaf tips prior to transplanting to remove egg masses.",
            "Verify economic threshold level (ETL) with an agricultural officer.",
        ],
    },
    {
        "pest": "Rhizome Scale / Shoot Fly",
        "pest_ta": "செதில் பூச்சி / தண்டு ஈ",
        "crops": ["turmeric"],
        "keywords": ["scale", "rhizome", "rot", "yellow", "turmeric", "மஞ்சள்", "செதில்"],
        "severity": "moderate",
        "ipm_steps": [
            "Select healthy, scale-free seed rhizomes before planting.",
            "Ensure field drainagechannels stay clear to prevent damp rot.",
            "Remove infested clumps early and bury away from the main plot.",
        ],
    },
]

ALLOWED_IMAGE_MIMES = {"image/jpeg", "image/png", "image/webp"}


def _detect_magic_format(raw: bytes) -> str | None:
    if len(raw) >= 3 and raw[0:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    if len(raw) >= 8 and raw[0:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if len(raw) >= 12 and raw[0:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return "image/webp"
    return None


def analyze_leaf_image(
    *,
    image_bytes: bytes,
    mime_type: str,
    crop_name: str = "Unknown",
    filename: str = "leaf.jpg",
) -> dict[str, Any]:
    """
    Validates format and magic bytes, attempts pixel decoding via Pillow when
    available, and computes preliminary color-health screening metrics.

    IMPORTANT: This is NOT a laboratory or CNN-certified disease diagnosis.
    Confidence is explicitly capped and expert_verification_recommended is True.
    """
    detected_mime = _detect_magic_format(image_bytes)
    if not detected_mime or (mime_type and mime_type not in ALLOWED_IMAGE_MIMES):
        return {
            "status": "invalid_image",
            "error": "Unsupported or corrupted image format. Upload JPEG, PNG, or WebP.",
        }

    size_bytes = len(image_bytes)
    if size_bytes > 5 * 1024 * 1024:
        return {
            "status": "invalid_image",
            "error": "Image exceeds the 5 MB maximum upload size.",
        }

    width = None
    height = None
    green_ratio = None
    yellow_ratio = None
    brown_dark_ratio = None
    decode_mode = "metadata_only"

    try:
        from PIL import Image  # optional runtime dependency

        with Image.open(io.BytesIO(image_bytes)) as img:
            img = img.convert("RGB")
            width, height = img.size
            thumb = img.resize((128, 128))
            arr = np.asarray(thumb, dtype=np.float32) / 255.0
            r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

            # Pixel color-band masks for leaf foliage screening
            green_mask = (g > r * 1.05) & (g > b * 1.05) & (g > 0.2)
            yellow_mask = (r > 0.45) & (g > 0.42) & (b < 0.35) & (np.abs(r - g) < 0.22)
            brown_mask = (r > 0.25) & (r < 0.65) & (g > 0.12) & (g < 0.45) & (b < 0.25) & (r > g * 1.15)
            dark_mask = (r < 0.18) & (g < 0.18) & (b < 0.18)

            total = float(r.size)
            green_ratio = round(float(np.sum(green_mask) / total), 3)
            yellow_ratio = round(float(np.sum(yellow_mask) / total), 3)
            brown_dark_ratio = round(float(np.sum(brown_mask | dark_mask) / total), 3)
            decode_mode = "pixel_color_screening"
    except Exception:
        decode_mode = "signature_validated_only"

    predictions: list[dict[str, Any]] = []
    severity = "unknown"

    if decode_mode == "pixel_color_screening" and green_ratio is not None:
        assert yellow_ratio is not None and brown_dark_ratio is not None
        if brown_dark_ratio >= 0.22:
            severity = "moderate_to_high"
            predictions = [
                {
                    "condition": "Possible Fungal Leaf Spot / Blight (Preliminary Screening)",
                    "condition_ta": "சாத்தியமான இலைப் புள்ளி / கருகல் நோய் (முதற்கட்ட ஆய்வு)",
                    "confidence": round(min(0.68, 0.42 + brown_dark_ratio * 0.6), 2),
                    "basis": f"Elevated brownish/dark lesion-like pixel ratio ({brown_dark_ratio:.0%}).",
                },
                {
                    "condition": "Possible Water Stress / Scorch",
                    "condition_ta": "நீர் அழுத்தம் / இலைக் கருகல் வாய்ப்பு",
                    "confidence": 0.24,
                    "basis": "Leaf discoloration can also be caused by heat, salinity, or nutrient burn.",
                },
            ]
        elif yellow_ratio >= 0.18:
            severity = "moderate"
            predictions = [
                {
                    "condition": "Possible Chlorosis / Nutrient Deficiency (N, Fe, or Mg)",
                    "condition_ta": "சாத்தியமான மஞ்சள் நோய்த்தொற்று / ஊட்டச்சத்து குறைபாடு",
                    "confidence": round(min(0.66, 0.40 + yellow_ratio * 0.55), 2),
                    "basis": f"Elevated yellowish pixel ratio ({yellow_ratio:.0%}).",
                },
                {
                    "condition": "Possible Early Viral Yellowing / Sucking Pest Stress",
                    "condition_ta": "வைரஸ் மஞ்சள் நோய் / சாறு உறிஞ்சும் பூச்சி தாக்கம் வாய்ப்பு",
                    "confidence": 0.26,
                    "basis": "Verify leaf undersides for whiteflies/aphids before treatment.",
                },
            ]
        elif green_ratio >= 0.35:
            severity = "low"
            predictions = [
                {
                    "condition": "Visually Healthy Foliage (Preliminary Screening)",
                    "condition_ta": "ஆரோக்கியமான இலைத் தோற்றம் (முதற்கட்ட ஆய்வு)",
                    "confidence": round(min(0.72, 0.48 + green_ratio * 0.32), 2),
                    "basis": f"Dominant healthy green foliage ratio ({green_ratio:.0%}) with low necrosis.",
                },
            ]
        else:
            severity = "low_to_uncertain"
            predictions = [
                {
                    "condition": "Inconclusive Image Framing / Low Leaf Contrast",
                    "condition_ta": "தெளிவற்ற இலைப் படம் / மறுபடம் தேவை",
                    "confidence": 0.30,
                    "basis": "Low foliage dominance detected. Retake a close-up in daylight against a plain background.",
                }
            ]
    else:
        predictions = [
            {
                "condition": "Image Validated — Manual Visual Inspection Required",
                "condition_ta": "படம் சரிபார்க்கப்பட்டது — நிபுணர் ஆய்வு தேவை",
                "confidence": 0.20,
                "basis": "Server environment lacked pixel-decoding support for this run; image format and magic bytes passed validation.",
            }
        ]

    next_steps = [
        "Isolate heavily affected leaves and avoid overhead watering during humid evenings.",
        "Take a daylight close-up photo of both upper and lower leaf surfaces.",
        "Share this screening report with your local Agricultural Extension Officer (Uzhavar Maiyam) before spraying chemicals.",
    ]

    return {
        "status": "ok",
        "crop_name": crop_name,
        "file_name": filename,
        "mime_type": detected_mime,
        "size_bytes": size_bytes,
        "dimensions": {"width": width, "height": height} if width and height else None,
        "decode_mode": decode_mode,
        "color_metrics": {
            "green_ratio": green_ratio,
            "yellow_ratio": yellow_ratio,
            "brown_dark_ratio": brown_dark_ratio,
        },
        "severity": severity,
        "predictions": predictions,
        "next_steps": next_steps,
        "is_preliminary_screening": True,
        "expert_verification_recommended": True,
        "model_info": {
            "engine": "FoliageColorScreening-v1 (Preliminary Heuristic)",
            "confidence_cap": 0.72,
            "limitation": (
                "This service performs preliminary color/lesion-ratio screening rather than a lab-verified "
                "deep-learning CNN pathology diagnosis. Always confirm with a qualified agronomist before applying pesticides."
            ),
        },
    }


def analyze_leaf_base64(payload: dict[str, Any]) -> dict[str, Any]:
    raw_b64 = payload.get("image_base64", "")
    if "," in raw_b64:
        raw_b64 = raw_b64.split(",", 1)[1]
    try:
        img_bytes = base64.b64decode(raw_b64, validate=True)
    except Exception:
        return {"status": "invalid_image", "error": "Invalid base64 image payload."}

    return analyze_leaf_image(
        image_bytes=img_bytes,
        mime_type=str(payload.get("mime_type") or ""),
        crop_name=str(payload.get("crop_name") or "Unknown"),
        filename=str(payload.get("file_name") or "leaf.jpg"),
    )


def recommend_crops(payload: dict[str, Any]) -> dict[str, Any]:
    soil_ph = float(payload.get("soil_ph", 6.5))
    season = str(payload.get("season", "kharif")).strip().lower()
    water = str(payload.get("water_availability", "medium")).strip().lower()
    location = str(payload.get("location", "Tamil Nadu")).strip()
    temp_c = payload.get("temperature_c")
    rain_mm = payload.get("rainfall_mm")
    soil_type = str(payload.get("soil_type", "loamy")).strip().lower()
    history = [str(c).strip().lower() for c in (payload.get("historical_crops") or [])]

    water_rank = {"low": 1, "medium": 2, "high": 3}
    available_water = water_rank.get(water, 2)

    ranked = []
    for crop_name, prof in CROP_PROFILES.items():
        score = 0.0
        reasons = []
        risks = []

        # pH fit (30 pts)
        lo, hi = prof["ph_range"]
        if lo <= soil_ph <= hi:
            score += 30
            reasons.append(f"Soil pH {soil_ph} fits ideal range ({lo}–{hi}).")
        else:
            gap = min(abs(soil_ph - lo), abs(soil_ph - hi))
            score += max(5, 30 - gap * 12)
            risks.append(f"Soil pH {soil_ph} is outside optimal ({lo}–{hi}); amendment may help.")

        # Season fit (25 pts)
        if season in prof["seasons"]:
            score += 25
            reasons.append(f"Well suited for {season.title()} season.")
        else:
            score += 6
            risks.append(f"Off-season choice for {season.title()} window.")

        # Water fit (20 pts)
        needed = water_rank.get(prof["water"], 2)
        if available_water >= needed:
            score += 20
            reasons.append(f"Water availability ({water}) meets crop demand ({prof['water']}).")
        else:
            score += 4
            risks.append(f"Requires {prof['water']} water, higher than available ({water}).")

        # Soil type fit (10 pts)
        if any(soil_type in s or s in soil_type for s in prof["soils"]):
            score += 10
            reasons.append(f"Compatible with {soil_type} soil.")
        else:
            score += 4

        # Weather fit (10 pts)
        if temp_c is not None:
            t_val = float(temp_c)
            t_lo, t_hi = prof["temp_range"]
            if t_lo <= t_val <= t_hi:
                score += 6
                reasons.append(f"Temperature {t_val}°C is favorable.")
            else:
                score += 2
                risks.append(f"Temperature {t_val}°C is outside ideal ({t_lo}–{t_hi}°C).")
        else:
            score += 3

        if rain_mm is not None:
            r_val = float(rain_mm)
            r_lo, r_hi = prof["rain_range"]
            if r_lo <= r_val <= r_hi:
                score += 4
            else:
                score += 1
        else:
            score += 2

        # Crop rotation bonus (5 pts)
        if history and any(crop_name.lower().startswith(h) or h in crop_name.lower() for h in history):
            score += 1
            risks.append("Recently cultivated on this plot; consider crop rotation to reduce soil disease.")
        elif history:
            score += 5
            reasons.append("Good crop rotation choice relative to recent cultivation history.")
        else:
            score += 3

        suitability = round(min(98.0, score), 1)
        confidence = round(0.76 if temp_c is not None and rain_mm is not None else 0.62, 2)

        ranked.append(
            {
                "crop": crop_name,
                "name_ta": prof["name_ta"],
                "suitability_score": suitability,
                "confidence": confidence,
                "water_need": prof["water"],
                "duration_days": prof["duration_days"],
                "reasons": reasons,
                "risks": risks,
            }
        )

    ranked.sort(key=lambda x: x["suitability_score"], reverse=True)
    return {
        "status": "ok",
        "location": location,
        "season": season,
        "recommendations": ranked[:5],
        "is_estimate": True,
        "expert_verification_recommended": True,
        "engine": "AgronomicSuitabilityScorer-v1 (Verified Rule-Based)",
        "disclaimer": (
            "Recommendations are agronomic suitability estimates using general South Indian crop profiles. "
            "Confirm local hybrid selection with district agricultural experts and recent market demand."
        ),
    }


def analyze_soil(payload: dict[str, Any]) -> dict[str, Any]:
    ph = float(payload.get("ph", 6.5))
    n = float(payload.get("nitrogen", 200))
    p = float(payload.get("phosphorus", 18))
    k = float(payload.get("potassium", 180))
    oc = payload.get("organic_carbon")
    crop_name = str(payload.get("crop_name", "Tomato"))

    def classify(val: float, low: float, high: float) -> str:
        if val < low:
            return "low"
        if val > high:
            return "high"
        return "optimal"

    ph_status = "acidic" if ph < 5.8 else "alkaline" if ph > 7.8 else "optimal"
    n_status = classify(n, 240, 480)
    p_status = classify(p, 11, 22)
    k_status = classify(k, 110, 280)

    guidance = []
    if ph_status == "acidic":
        guidance.append("Soil is acidic (pH < 5.8): Evaluate agricultural lime / dolomite application after lab confirmation.")
    elif ph_status == "alkaline":
        guidance.append("Soil is alkaline (pH > 7.8): Incorporate organic matter/FYM and test gypsum requirement.")
    else:
        guidance.append(f"Soil pH {ph} is in the healthy neutral band for {crop_name}.")

    if n_status == "low":
        guidance.append("Nitrogen is low: Apply split urea/organic compost doses to prevent early yellowing.")
    if p_status == "low":
        guidance.append("Phosphorus is low: Ensure basal phosphatic fertilizer (DAP/SSP) near root zone.")
    if k_status == "low":
        guidance.append("Potassium is low: Add MOP/potash split to support flowering, fruit firmness, and drought tolerance.")

    if oc is not None and float(oc) < 0.5:
        guidance.append("Organic carbon is low (< 0.5%): Add green manure or vermicompost before next sowing.")

    return {
        "status": "ok",
        "crop_name": crop_name,
        "parameters": {
            "ph": {"value": ph, "status": ph_status},
            "nitrogen_kg_ha": {"value": n, "status": n_status},
            "phosphorus_kg_ha": {"value": p, "status": p_status},
            "potassium_kg_ha": {"value": k, "status": k_status},
            "organic_carbon_pct": {"value": float(oc), "status": classify(float(oc), 0.5, 0.75)} if oc is not None else None,
        },
        "guidance": guidance,
        "expert_verification_recommended": True,
        "disclaimer": (
            "Interpretation uses standard Soil Health Card thresholds (kg/ha). "
            "Follow laboratory Soil Health Card prescriptions for exact amendment dosages."
        ),
    }


def recommend_fertilizer(payload: dict[str, Any]) -> dict[str, Any]:
    crop_name = str(payload.get("crop_name", "Tomato"))
    area_acres = max(0.1, float(payload.get("area_acres", 1.0)))
    n_level = str(payload.get("nitrogen_status", "optimal")).lower()
    p_level = str(payload.get("phosphorus_status", "optimal")).lower()
    k_level = str(payload.get("potassium_status", "optimal")).lower()

    matched = next(
        (prof for name, prof in CROP_PROFILES.items() if name.lower() == crop_name.lower() or crop_name.lower() in name.lower()),
        CROP_PROFILES["Tomato"],
    )
    base_n, base_p, base_k = matched["ideal_npk"]

    def adjust(base_kg_ha: float, level: str) -> float:
        factor = 1.2 if level == "low" else 0.75 if level == "high" else 1.0
        # Convert kg/ha to kg/acre (approx / 2.47) * area_acres
        return round((base_kg_ha * factor / 2.471) * area_acres, 1)

    rec_n = adjust(base_n, n_level)
    rec_p = adjust(base_p, p_level)
    rec_k = adjust(base_k, k_level)

    return {
        "status": "ok",
        "crop_name": crop_name,
        "area_acres": area_acres,
        "estimated_nutrients_kg": {
            "nitrogen": rec_n,
            "phosphorus": rec_p,
            "potassium": rec_k,
        },
        "schedule": [
            f"Basal (before sowing/transplant): Apply 100% Phosphorus ({rec_p} kg P), 50% Potassium ({round(rec_k * 0.5, 1)} kg K), and 33% Nitrogen ({round(rec_n * 0.33, 1)} kg N) with compost.",
            f"First top-dress (25–30 days): Apply 33% Nitrogen ({round(rec_n * 0.33, 1)} kg N) when soil has adequate moisture.",
            f"Second top-dress (flowering stage): Apply remaining Nitrogen ({round(rec_n * 0.34, 1)} kg N) and Potassium ({round(rec_k * 0.5, 1)} kg K).",
        ],
        "organic_alternatives": [
            f"Farmyard manure / well-decomposed compost (~{round(4.0 * area_acres, 1)}–{round(8.0 * area_acres, 1)} tonnes for {area_acres} acre(s)).",
            "Azospirillum + Phosphobacteria biofertilizers for root establishment.",
        ],
        "is_estimate": True,
        "expert_verification_recommended": True,
        "disclaimer": (
            "Quantities are general reference splits based on crop NPK norms and qualitative soil levels. "
            "Adjust with your local Soil Health Card or agricultural officer before application."
        ),
    }


def recommend_irrigation(payload: dict[str, Any]) -> dict[str, Any]:
    crop_name = str(payload.get("crop_name", "Tomato"))
    stage = str(payload.get("growth_stage", "vegetative")).lower()
    soil_type = str(payload.get("soil_type", "loamy")).lower()
    temp_c = float(payload.get("temperature_c", 30))
    rain_prob = float(payload.get("rain_probability_pct", 10))
    rain_mm = float(payload.get("recent_rain_mm", 0))
    moisture = str(payload.get("soil_moisture", "optimal")).lower()

    if rain_mm >= 10 or rain_prob >= 70 or moisture == "wet":
        action = "delay"
        interval_days = 0
        summary = "Postpone irrigation due to high rain probability or saturated soil moisture."
    else:
        base_days = 4 if "sandy" in soil_type else 7 if "clay" in soil_type or "black" in soil_type else 5
        if temp_c >= 34:
            base_days = max(2, base_days - 1)
        if stage in ("flowering", "fruiting", "panicle"):
            base_days = max(2, base_days - 1)
        if moisture == "dry":
            interval_days = 0
            action = "irrigate_now"
            summary = f"Irrigate immediately — soil is dry during sensitive {stage} stage."
        else:
            interval_days = base_days
            action = "scheduled"
            summary = f"Schedule light irrigation every {interval_days} days based on {soil_type} soil and {temp_c}°C heat."

    method = (
        "Alternate Wetting & Drying (AWD, 2–5 cm thin film)"
        if "paddy" in crop_name.lower() or "rice" in crop_name.lower()
        else "Drip irrigation (morning or late evening to cut evaporation)"
    )

    return {
        "status": "ok",
        "crop_name": crop_name,
        "growth_stage": stage,
        "action": action,
        "next_irrigation_in_days": interval_days,
        "recommended_method": method,
        "summary": summary,
        "tips": [
            "Irrigate during cool morning hours to reduce evaporation loss.",
            "Avoid standing water near crop stems during flowering to reduce fungal risk.",
        ],
        "is_estimate": True,
        "expert_verification_recommended": False,
        "disclaimer": "Schedule is an agronomic estimate; inspect root-zone soil moisture before watering.",
    }


def identify_pest(payload: dict[str, Any]) -> dict[str, Any]:
    crop = str(payload.get("crop_name", "")).strip().lower()
    symptoms = str(payload.get("symptoms", "")).strip().lower()

    if not symptoms:
        return {"status": "invalid_input", "error": "Please describe observed pest symptoms."}

    matches = []
    for entry in PEST_DATABASE:
        score = 0.0
        if crop and any(c in crop or crop in c for c in entry["crops"]):
            score += 0.35
        hits = [kw for kw in entry["keywords"] if kw in symptoms]
        if hits:
            score += min(0.45, len(hits) * 0.16)
        if score >= 0.25:
            matches.append(
                {
                    "pest": entry["pest"],
                    "pest_ta": entry["pest_ta"],
                    "confidence": round(min(0.75, score), 2),
                    "severity": entry["severity"],
                    "matched_keywords": hits,
                    "ipm_steps": entry["ipm_steps"],
                }
            )

    matches.sort(key=lambda x: x["confidence"], reverse=True)
    return {
        "status": "ok",
        "crop_name": payload.get("crop_name", "Unknown"),
        "matches": matches[:3],
        "no_strong_match": len(matches) == 0,
        "expert_verification_recommended": True,
        "disclaimer": (
            "Text symptom matching is preliminary only. Confirm pest identity with an agricultural "
            "extension officer or entomologist before chemical pesticide spraying."
        ),
    }


def get_crop_calendar(crop_name: str, sowing_date: str | None = None) -> dict[str, Any]:
    from datetime import date, timedelta

    matched_name = next(
        (name for name in CROP_PROFILES if name.lower() == crop_name.lower() or crop_name.lower() in name.lower()),
        "Tomato",
    )
    prof = CROP_PROFILES[matched_name]

    base_date = None
    if sowing_date:
        try:
            base_date = date.fromisoformat(sowing_date)
        except ValueError:
            base_date = None

    stages = []
    for title_en, title_ta, start_day, end_day in prof["stages"]:
        stages.append(
            {
                "stage_en": title_en,
                "stage_ta": title_ta,
                "start_day": start_day,
                "end_day": end_day,
                "start_date": (base_date + timedelta(days=start_day)).isoformat() if base_date else None,
                "end_date": (base_date + timedelta(days=end_day)).isoformat() if base_date else None,
            }
        )

    return {
        "status": "ok",
        "crop": matched_name,
        "name_ta": prof["name_ta"],
        "duration_days": prof["duration_days"],
        "sowing_date": base_date.isoformat() if base_date else None,
        "stages": stages,
        "disclaimer": "Standard crop duration schedule; local hybrids and rainfall may shift dates by 7–15 days.",
    }


def predict_yield(payload: dict[str, Any]) -> dict[str, Any]:
    crop_name = str(payload.get("crop_name", "Tomato"))
    area_acres = max(0.1, float(payload.get("area_acres", 1.0)))
    soil_quality = str(payload.get("soil_quality", "average")).lower()
    irrigation = str(payload.get("irrigation_type", "drip")).lower()
    season = str(payload.get("season", "kharif")).lower()
    hist_yield = payload.get("historical_yield_kg_per_acre")

    matched_name = next(
        (name for name in CROP_PROFILES if name.lower() == crop_name.lower() or crop_name.lower() in name.lower()),
        None,
    )
    if not matched_name:
        return {
            "status": "insufficient_data",
            "message": f"No verified baseline yield profile available for '{crop_name}'. Supported: {', '.join(CROP_PROFILES.keys())}.",
        }

    prof = CROP_PROFILES[matched_name]
    base_per_acre = float(prof["baseline_yield_kg_per_acre"])

    soil_factor = {"poor": 0.78, "average": 1.0, "good": 1.15}.get(soil_quality, 1.0)
    irr_factor = 1.1 if "drip" in irrigation else 1.0 if "canal" in irrigation or "well" in irrigation else 0.82
    season_factor = 1.05 if season in prof["seasons"] else 0.86

    est_per_acre = base_per_acre * soil_factor * irr_factor * season_factor
    if hist_yield is not None and float(hist_yield) > 0:
        est_per_acre = 0.55 * est_per_acre + 0.45 * float(hist_yield)

    est_total = round(est_per_acre * area_acres)
    low_total = round(est_total * 0.82)
    high_total = round(est_total * 1.16)

    return {
        "status": "ok",
        "crop": matched_name,
        "area_acres": area_acres,
        "estimated_yield_per_acre_kg": round(est_per_acre),
        "estimated_total_yield_kg": est_total,
        "estimated_range_kg": {"low": low_total, "high": high_total},
        "confidence": 0.70 if hist_yield else 0.58,
        "is_estimate": True,
        "expert_verification_recommended": True,
        "disclaimer": (
            "Yield estimates carry weather, pest, and seed-variety uncertainty (+/- 16–18%) "
            "and are not guaranteed harvest outcomes."
        ),
    }
