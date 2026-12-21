from __future__ import annotations

from dataclasses import dataclass
from typing import Any
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, root_mean_squared_error


MIN_RECORDS_REQUIRED = 10


def _get_season(month: int) -> int:
    """Map calendar month to agricultural season code (0: Kharif, 1: Rabi, 2: Summer)."""
    if month in (6, 7, 8, 9, 10):
        return 0
    if month in (11, 12, 1, 2):
        return 1
    return 2


def prepare_dataset(records: list[dict[str, Any]]) -> pd.DataFrame:
    """Clean, standardize, deduplicate, and engineer chronological features."""
    df = pd.DataFrame(records)
    if df.empty:
        return df

    df["source_date"] = pd.to_datetime(df["source_date"], errors="coerce")
    df["modal_price"] = pd.to_numeric(df["modal_price"], errors="coerce")
    df["arrival_quantity"] = pd.to_numeric(df.get("arrival_quantity", np.nan), errors="coerce")

    df = df.dropna(subset=["source_date", "modal_price"])
    df = df.drop_duplicates(subset=["source_date"], keep="last")
    df = df.sort_values("source_date").reset_index(drop=True)

    df["month"] = df["source_date"].dt.month
    df["season"] = df["month"].apply(_get_season)
    df["lag_1"] = df["modal_price"].shift(1)
    df["lag_7"] = df["modal_price"].shift(7).fillna(df["lag_1"])
    df["rolling_mean_7"] = df["modal_price"].rolling(window=7, min_periods=1).mean()
    df["arrival_filled"] = df["arrival_quantity"].fillna(df["arrival_quantity"].median() if df["arrival_quantity"].notna().any() else 0.0)

    df = df.dropna(subset=["lag_1"]).reset_index(drop=True)
    return df


def run_forecast(
    crop: str,
    market: str,
    horizon_days: int,
    records: list[dict[str, Any]],
    data_source: str = "PostgreSQL Market Records",
) -> dict[str, Any]:
    """Train and compare Seasonal Naive vs Random Forest using chronological split."""
    df = prepare_dataset(records)

    if len(df) < MIN_RECORDS_REQUIRED:
        return {
            "status": "insufficient_data",
            "crop": crop,
            "market": market,
            "forecast_period_days": horizon_days,
            "message": (
                f"Insufficient historical data ({len(df)} usable records; "
                f"at least {MIN_RECORDS_REQUIRED} required) to generate a reliable estimate."
            ),
            "data_source": data_source,
            "last_updated_date": str(df["source_date"].max().date()) if not df.empty else None,
        }

    feature_cols = ["month", "season", "lag_1", "lag_7", "rolling_mean_7", "arrival_filled"]
    X = df[feature_cols]
    y = df["modal_price"]

    # Chronological 80/20 split (no random shuffling)
    split_idx = max(int(len(df) * 0.8), 1)
    X_train, X_test = X.iloc[:split_idx], X.iloc[split_idx:]
    y_train, y_test = y.iloc[:split_idx], y.iloc[split_idx:]

    # 1. Seasonal Naive baseline (uses lag_7)
    naive_preds = X_test["lag_7"].values
    naive_mae = float(mean_absolute_error(y_test, naive_preds))
    naive_rmse = float(root_mean_squared_error(y_test, naive_preds))

    # 2. Random Forest Regressor
    rf = RandomForestRegressor(n_estimators=100, random_state=42)
    rf.fit(X_train, y_train)
    rf_preds = rf.predict(X_test)
    rf_mae = float(mean_absolute_error(y_test, rf_preds))
    rf_rmse = float(root_mean_squared_error(y_test, rf_preds))

    # Select best model by validation RMSE
    if rf_rmse <= naive_rmse:
        selected_model = "RandomForestRegressor"
        selected_mae, selected_rmse = rf_mae, rf_rmse
        rf.fit(X, y)
        latest_features = X.iloc[[-1]]
        predicted_price = float(rf.predict(latest_features)[0])
    else:
        selected_model = "SeasonalNaiveBaseline"
        selected_mae, selected_rmse = naive_mae, naive_rmse
        predicted_price = float(X.iloc[-1]["lag_7"])

    last_date = str(df["source_date"].max().date())

    return {
        "status": "ok",
        "is_estimate": True,
        "disclaimer": "Forecasts are statistical estimates based on historical data and are not guaranteed.",
        "crop": crop,
        "market": market,
        "forecast_period_days": horizon_days,
        "predicted_price": round(predicted_price, 2),
        "estimated_range": {
            "low": round(max(0.0, predicted_price - selected_rmse), 2),
            "high": round(predicted_price + selected_rmse, 2),
        },
        "model_performance": {
            "selected_model": selected_model,
            "mae": round(selected_mae, 2),
            "rmse": round(selected_rmse, 2),
            "baseline_rmse": round(naive_rmse, 2),
            "rf_rmse": round(rf_rmse, 2),
        },
        "data_source": data_source,
        "last_updated_date": last_date,
    }
