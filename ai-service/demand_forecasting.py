"""
VayalVetri AI — Phase 5 Crop Demand Forecasting Engine.

Uses historical market arrivals and price momentum to estimate near-term
crop demand pressure (High / Moderate / Low) with explicit uncertainty bounds.
"""

from __future__ import annotations

from typing import Any
import numpy as np


def forecast_crop_demand(
    *,
    crop: str,
    market: str,
    horizon_days: int = 7,
    records: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    rows = records or []
    valid_prices = [
        float(r["modal_price"])
        for r in rows
        if r.get("modal_price") is not None and float(r["modal_price"]) > 0
    ]
    valid_arrivals = [
        float(r["arrival_quantity"])
        for r in rows
        if r.get("arrival_quantity") is not None and float(r["arrival_quantity"]) >= 0
    ]

    if len(valid_prices) < 3:
        return {
            "status": "insufficient_data",
            "crop": crop,
            "market": market,
            "horizon_days": horizon_days,
            "message": (
                f"Insufficient historical market records ({len(valid_prices)} points) to "
                f"estimate demand for {crop} at {market}. At least 3 records are required."
            ),
        }

    recent_prices = valid_prices[-min(7, len(valid_prices)) :]
    price_mean = float(np.mean(valid_prices))
    recent_mean = float(np.mean(recent_prices))
    price_momentum_pct = ((recent_mean - price_mean) / price_mean) * 100.0 if price_mean > 0 else 0.0

    arrival_trend_pct = 0.0
    if len(valid_arrivals) >= 4:
        avg_arrival = float(np.mean(valid_arrivals))
        recent_arrival = float(np.mean(valid_arrivals[-min(5, len(valid_arrivals)) :]))
        if avg_arrival > 0:
            arrival_trend_pct = ((recent_arrival - avg_arrival) / avg_arrival) * 100.0

    # Demand index (0-100): rising prices + tightening arrivals => higher demand pressure
    demand_score = 50.0 + (price_momentum_pct * 1.4) - (arrival_trend_pct * 0.4)
    demand_score = round(float(np.clip(demand_score, 10.0, 95.0)), 1)

    if demand_score >= 65.0:
        demand_level = "high"
        demand_level_ta = "அதிக தேவை"
        outlook = "Strong buyer demand and firming prices; favorable window to compare net returns."
    elif demand_score >= 42.0:
        demand_level = "moderate"
        demand_level_ta = "மிதமான தேவை"
        outlook = "Balanced supply and demand; monitor transport costs before choosing a distant mandi."
    else:
        demand_level = "low"
        demand_level_ta = "குறைந்த தேவை"
        outlook = "Higher supply or softening prices; consider staggered selling or local buyers."

    confidence = round(min(0.82, 0.48 + (len(valid_prices) * 0.015)), 2)

    return {
        "status": "ok",
        "crop": crop,
        "market": market,
        "horizon_days": horizon_days,
        "demand_score": demand_score,
        "demand_level": demand_level,
        "demand_level_ta": demand_level_ta,
        "price_momentum_pct": round(price_momentum_pct, 2),
        "arrival_trend_pct": round(arrival_trend_pct, 2),
        "records_analyzed": len(valid_prices),
        "confidence": confidence,
        "outlook": outlook,
        "is_estimate": True,
        "disclaimer": (
            "Demand outlook is a statistical estimate derived from historical price and arrival trends, "
            "not a guaranteed market outcome."
        ),
    }
