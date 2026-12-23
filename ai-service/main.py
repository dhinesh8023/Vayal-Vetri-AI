import os
import logging
from typing import Any
from fastapi import FastAPI, Request, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from forecasting import run_forecast
from demand_forecasting import forecast_crop_demand
from smart_farming import (
    analyze_leaf_base64,
    recommend_crops,
    analyze_soil,
    recommend_fertilizer,
    recommend_irrigation,
    identify_pest,
    get_crop_calendar,
    predict_yield,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger("vayalvetri-ai-service")

app = FastAPI(
    title="VayalVetri AI Service",
    description="Agricultural price forecasting and Phase 4 Smart Farming AI API",
    version="2.0.0",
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
        content={"error": "AI service encountered an internal error."},
    )


class ForecastRequest(BaseModel):
    crop: str
    market: str
    horizon_days: int = Field(default=7, ge=1, le=30)
    data_source: str = "PostgreSQL Market Records"
    records: list[dict[str, Any]]


class DiseaseDetectRequest(BaseModel):
    image_base64: str
    mime_type: str = "image/jpeg"
    crop_name: str = "Tomato"
    file_name: str = "leaf.jpg"


class CropRecommendRequest(BaseModel):
    soil_ph: float = Field(default=6.5, ge=3.0, le=10.5)
    location: str = "Tamil Nadu"
    season: str = "kharif"
    water_availability: str = "medium"
    soil_type: str = "loamy"
    temperature_c: float | None = None
    rainfall_mm: float | None = None
    historical_crops: list[str] = Field(default_factory=list)


class SoilAnalysisRequest(BaseModel):
    crop_name: str = "Tomato"
    ph: float = Field(ge=3.0, le=10.5)
    nitrogen: float = Field(ge=0)
    phosphorus: float = Field(ge=0)
    potassium: float = Field(ge=0)
    organic_carbon: float | None = Field(default=None, ge=0)


class FertilizerRequest(BaseModel):
    crop_name: str = "Tomato"
    area_acres: float = Field(default=1.0, gt=0)
    nitrogen_status: str = "optimal"
    phosphorus_status: str = "optimal"
    potassium_status: str = "optimal"


class IrrigationRequest(BaseModel):
    crop_name: str = "Tomato"
    growth_stage: str = "vegetative"
    soil_type: str = "loamy"
    temperature_c: float = 30.0
    rain_probability_pct: float = Field(default=10.0, ge=0, le=100)
    recent_rain_mm: float = Field(default=0.0, ge=0)
    soil_moisture: str = "optimal"


class PestIdentifyRequest(BaseModel):
    crop_name: str = "Tomato"
    symptoms: str


class YieldPredictRequest(BaseModel):
    crop_name: str = "Tomato"
    area_acres: float = Field(default=1.0, gt=0)
    soil_quality: str = "average"
    irrigation_type: str = "drip"
    season: str = "kharif"
    historical_yield_kg_per_acre: float | None = Field(default=None, ge=0)


@app.get("/health")
def health_check():
    return {
        "service": "vayalvetri-ai-service",
        "version": "2.0.0",
        "status": "ok",
    }


@app.post("/predict")
def predict_price(payload: ForecastRequest):
    logger.info(
        "Forecast requested for crop=%s market=%s horizon=%s",
        payload.crop,
        payload.market,
        payload.horizon_days,
    )
    return run_forecast(
        crop=payload.crop,
        market=payload.market,
        horizon_days=payload.horizon_days,
        records=payload.records,
        data_source=payload.data_source,
    )


@app.post("/demand-predict")
def predict_demand(payload: ForecastRequest):
    return forecast_crop_demand(
        crop=payload.crop,
        market=payload.market,
        horizon_days=payload.horizon_days,
        records=payload.records,
    )


@app.post("/smart-farming/disease-detect")
def smart_disease_detect(payload: DiseaseDetectRequest):
    return analyze_leaf_base64(payload.model_dump())


@app.post("/smart-farming/crop-recommend")
def smart_crop_recommend(payload: CropRecommendRequest):
    return recommend_crops(payload.model_dump())


@app.post("/smart-farming/soil-analyze")
def smart_soil_analyze(payload: SoilAnalysisRequest):
    return analyze_soil(payload.model_dump())


@app.post("/smart-farming/fertilizer-recommend")
def smart_fertilizer_recommend(payload: FertilizerRequest):
    return recommend_fertilizer(payload.model_dump())


@app.post("/smart-farming/irrigation-recommend")
def smart_irrigation_recommend(payload: IrrigationRequest):
    return recommend_irrigation(payload.model_dump())


@app.post("/smart-farming/pest-identify")
def smart_pest_identify(payload: PestIdentifyRequest):
    return identify_pest(payload.model_dump())


@app.get("/smart-farming/crop-calendar")
def smart_crop_calendar(
    crop_name: str = Query(default="Tomato"),
    sowing_date: str | None = Query(default=None),
):
    return get_crop_calendar(crop_name=crop_name, sowing_date=sowing_date)


@app.post("/smart-farming/yield-predict")
def smart_yield_predict(payload: YieldPredictRequest):
    return predict_yield(payload.model_dump())
