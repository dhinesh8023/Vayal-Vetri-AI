import { pool } from '../config/db.js';
import { verifyFileSignature } from '../middleware/upload.js';
import { AppError } from '../utils/apiResponse.js';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

async function callAiService(endpoint, { method = 'POST', body } = {}) {
  const url = `${AI_SERVICE_URL}${endpoint}`;
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: method !== 'GET' ? { 'Content-Type': 'application/json' } : undefined,
      body: method !== 'GET' && body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    throw new AppError(
      'Smart Farming AI service is currently unavailable. Please try again shortly.',
      502,
      'AI_UPSTREAM_UNREACHABLE'
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new AppError(
      data?.error || 'Smart Farming AI service returned an error.',
      502,
      'AI_UPSTREAM_ERROR'
    );
  }
  return data;
}

export const smartFarmingService = {
  async detectDisease({ file, cropName = 'Tomato', userId = null, farmId = null }, db = pool) {
    if (!file || !file.buffer) {
      throw new AppError('Please upload a crop leaf image.', 400, 'VALIDATION_ERROR');
    }
    if (!verifyFileSignature(file.buffer, file.mimetype)) {
      throw new AppError(
        'Image content does not match the declared format (JPEG, PNG, WebP).',
        400,
        'INVALID_FILE_SIGNATURE'
      );
    }

    const base64 = file.buffer.toString('base64');
    const result = await callAiService('/smart-farming/disease-detect', {
      body: {
        image_base64: base64,
        mime_type: file.mimetype,
        crop_name: cropName,
        file_name: file.originalname || 'leaf.jpg',
      },
    });

    if (result?.status === 'invalid_image') {
      throw new AppError(result.error || 'Invalid image payload.', 400, 'INVALID_IMAGE');
    }

    let savedReportId = null;
    if (userId) {
      const top = result.predictions?.[0];
      const insertRes = await db.query(
        `INSERT INTO disease_reports
           (user_id, farm_id, crop_name, file_name, mime_type, size_bytes, prediction_label, confidence, severity, analysis_result)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id`,
        [
          userId,
          farmId ? Number(farmId) : null,
          cropName,
          String(file.originalname || 'leaf.jpg').slice(0, 200),
          file.mimetype,
          file.size,
          top?.condition || 'Preliminary Screening',
          top?.confidence ?? null,
          result.severity || 'unknown',
          JSON.stringify(result),
        ]
      );
      savedReportId = insertRes.rows[0]?.id || null;
    }

    return { ...result, savedReportId };
  },

  async listDiseaseReports(userId, db = pool) {
    const res = await db.query(
      `SELECT id, farm_id, crop_name, file_name, mime_type, size_bytes,
              prediction_label, confidence, severity, analysis_result,
              expert_verified, expert_notes, created_at
       FROM disease_reports
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 20`,
      [userId]
    );
    return res.rows;
  },

  async recommendCrop(payload, userId = null, db = pool) {
    const result = await callAiService('/smart-farming/crop-recommend', { body: payload });
    if (userId) {
      await db
        .query(
          `INSERT INTO smart_farming_recommendations (user_id, recommendation_type, crop_name, input_payload, result_payload)
           VALUES ($1, 'crop', $2, $3, $4)`,
          [
            userId,
            result.recommendations?.[0]?.crop || null,
            JSON.stringify(payload),
            JSON.stringify(result),
          ]
        )
        .catch(() => {});
    }
    return result;
  },

  async analyzeSoil(payload, userId = null, db = pool) {
    const result = await callAiService('/smart-farming/soil-analyze', { body: payload });
    let savedReportId = null;
    if (userId) {
      const insertRes = await db
        .query(
          `INSERT INTO soil_reports
             (user_id, farm_id, crop_name, ph, nitrogen, phosphorus, potassium, organic_carbon, analysis_result)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           RETURNING id`,
          [
            userId,
            payload.farm_id ? Number(payload.farm_id) : null,
            payload.crop_name || 'Tomato',
            Number(payload.ph),
            Number(payload.nitrogen),
            Number(payload.phosphorus),
            Number(payload.potassium),
            payload.organic_carbon !== undefined && payload.organic_carbon !== null
              ? Number(payload.organic_carbon)
              : null,
            JSON.stringify(result),
          ]
        )
        .catch(() => ({ rows: [] }));
      savedReportId = insertRes.rows[0]?.id || null;
    }
    return { ...result, savedReportId };
  },

  async listSoilReports(userId, db = pool) {
    const res = await db.query(
      `SELECT id, farm_id, crop_name, ph, nitrogen, phosphorus, potassium,
              organic_carbon, analysis_result, expert_verified, expert_notes, created_at
       FROM soil_reports
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 20`,
      [userId]
    );
    return res.rows;
  },

  async recommendFertilizer(payload) {
    return callAiService('/smart-farming/fertilizer-recommend', { body: payload });
  },

  async recommendIrrigation(payload) {
    return callAiService('/smart-farming/irrigation-recommend', { body: payload });
  },

  async identifyPest(payload) {
    return callAiService('/smart-farming/pest-identify', { body: payload });
  },

  async getCropCalendar(cropName = 'Tomato', sowingDate = '') {
    const qs = new URLSearchParams({ crop_name: cropName });
    if (sowingDate) qs.set('sowing_date', sowingDate);
    return callAiService(`/smart-farming/crop-calendar?${qs.toString()}`, { method: 'GET' });
  },

  async predictYield(payload) {
    return callAiService('/smart-farming/yield-predict', { body: payload });
  },
};
