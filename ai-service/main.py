import os
import logging
from typing import Any
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from forecasting import run_forecast

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger("vayalvetri-ai-service")

app = FastAPI(
    title="VayalVetri AI Service",
    description="Agricultural price forecasting and net profit intelligence API",
    version="1.0.0",
)

raw_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5000,http://localhost:5173")
allowed_origins = [o.strip() for o in raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(_request: Request, exc: Exception):
    logger.error("Unhandled AI service error: %s", str(exc))
    return JSONResponse(
        status_code=500,
        content={"error": "AI forecasting service encountered an internal error."},
    )


class ForecastRequest(BaseModel):
    crop: str
    market: str
    horizon_days: int = Field(default=7, ge=1, le=30)
    data_source: str = "PostgreSQL Market Records"
    records: list[dict[str, Any]]


@app.get("/health")
def health_check():
    return {
        "service": "vayalvetri-ai-service",
        "status": "ok",
    }


@app.post("/predict")
def predict_price(payload: ForecastRequest):
    logger.info("Forecast requested for crop=%s market=%s horizon=%s", payload.crop, payload.market, payload.horizon_days)
    return run_forecast(
        crop=payload.crop,
        market=payload.market,
        horizon_days=payload.horizon_days,
        records=payload.records,
        data_source=payload.data_source,
    )
