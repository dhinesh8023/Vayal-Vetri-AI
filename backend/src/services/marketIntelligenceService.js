import { pool } from '../config/db.js';
import { calculateMarketNetReturns, estimateTransportExpense } from './netReturnService.js';
import { notificationService } from './notificationService.js';
import { AppError } from '../utils/apiResponse.js';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

export const marketIntelligenceService = {
  async getDemandForecast({ cropId, marketId, horizonDays = 7 }, db = pool) {
    if (!cropId || !marketId) {
      throw new AppError('cropId and marketId are required.', 400, 'VALIDATION_ERROR');
    }

    const recordsRes = await db.query(
      `SELECT mp.source_date, mp.modal_price, mp.source_name,
              c.name_en AS crop_name, m.name AS market_name,
              ma.arrival_quantity
       FROM market_prices mp
       JOIN crops c ON c.id = mp.crop_id
       JOIN markets m ON m.id = mp.market_id
       LEFT JOIN market_arrivals ma
         ON ma.crop_id = mp.crop_id
         AND ma.market_id = mp.market_id
         AND ma.recorded_date = mp.source_date
       WHERE mp.crop_id = $1 AND mp.market_id = $2
       ORDER BY mp.source_date ASC`,
      [cropId, marketId]
    );

    const rows = recordsRes.rows;
    const cropName = rows[0]?.crop_name || `Crop #${cropId}`;
    const marketName = rows[0]?.market_name || `Market #${marketId}`;

    let aiRes;
    try {
      aiRes = await fetch(`${AI_SERVICE_URL}/demand-predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crop: cropName,
          market: marketName,
          horizon_days: Number(horizonDays),
          records: rows,
        }),
      });
    } catch {
      throw new AppError(
        'AI demand forecasting service is currently unavailable.',
        502,
        'AI_UPSTREAM_UNREACHABLE'
      );
    }

    if (!aiRes.ok) {
      throw new AppError('AI demand service returned an error.', 502, 'AI_UPSTREAM_ERROR');
    }

    return aiRes.json();
  },

  estimateTransport(payload) {
    try {
      return estimateTransportExpense(payload);
    } catch (err) {
      throw new AppError(err.message || 'Invalid transport parameters.', 400, 'VALIDATION_ERROR');
    }
  },

  /**
   * Evaluates active price alerts for a user (or all users if userId is null)
   * against the latest market_prices and creates notifications for newly triggered alerts.
   */
  async evaluatePriceAlerts(userId = null, db = pool) {
    const params = [];
    const userFilter = userId ? `AND pa.user_id = $1` : '';
    if (userId) params.push(userId);

    const alertsRes = await db.query(
      `SELECT pa.id, pa.user_id, pa.crop_id, pa.market_id, pa.target_price, pa.condition,
              pa.triggered_at, c.name_en, m.name AS market_name,
              latest.modal_price, latest.source_date, latest.market_name AS matched_market
       FROM price_alerts pa
       JOIN crops c ON c.id = pa.crop_id
       LEFT JOIN markets m ON m.id = pa.market_id
       JOIN LATERAL (
         SELECT mp.modal_price, mp.source_date, mk.name AS market_name
         FROM market_prices mp
         JOIN markets mk ON mk.id = mp.market_id
         WHERE mp.crop_id = pa.crop_id
           AND (pa.market_id IS NULL OR mp.market_id = pa.market_id)
         ORDER BY mp.source_date DESC, mp.id DESC
         LIMIT 1
       ) latest ON TRUE
       WHERE pa.is_active = TRUE ${userFilter}`,
      params
    );

    const triggered = [];
    for (const a of alertsRes.rows) {
      const current = Number(a.modal_price);
      const target = Number(a.target_price);
      const hit =
        (a.condition === 'above' && current >= target) ||
        (a.condition === 'below' && current <= target);

      if (hit && !a.triggered_at) {
        await db.query(`UPDATE price_alerts SET triggered_at = NOW() WHERE id = $1`, [a.id]);
        await notificationService
          .send(
            a.user_id,
            {
              title: `Price Alert: ${a.name_en}`,
              message: `${a.name_en} reached ₹${current.toLocaleString()} at ${a.matched_market} (target ${a.condition} ₹${target.toLocaleString()}).`,
              type: 'price_alert',
              metadata: { alertId: a.id, cropId: a.crop_id, currentPrice: current },
            },
            db
          )
          .catch(() => {});

        triggered.push({
          alertId: a.id,
          crop: a.name_en,
          market: a.matched_market,
          targetPrice: target,
          currentPrice: current,
          condition: a.condition,
        });
      }
    }

    return {
      evaluatedCount: alertsRes.rows.length,
      newlyTriggeredCount: triggered.length,
      triggered,
    };
  },

  async getFarmerInsights(userId, db = pool) {
    const profileRes = await db.query(
      `SELECT fp.full_name, fp.district, fp.village, fp.preferred_crops
       FROM farmer_profiles fp
       WHERE fp.user_id = $1`,
      [userId]
    );
    const profile = profileRes.rows[0] || null;

    const savedRes = await db.query(
      `SELECT c.id, c.name_en, c.name_ta
       FROM saved_crops sc
       JOIN crops c ON c.id = sc.crop_id
       WHERE sc.user_id = $1`,
      [userId]
    );

    const focusCropId = savedRes.rows[0]?.id || 1;
    const pricesRes = await db.query(
      `SELECT mp.id, mp.crop_id, c.name_en, c.name_ta, m.name AS market_name, m.district,
              mp.modal_price, mp.unit, mp.source_name, mp.source_date, mp.is_demo
       FROM market_prices mp
       JOIN crops c ON c.id = mp.crop_id
       JOIN markets m ON m.id = mp.market_id
       WHERE mp.crop_id = $1
       ORDER BY mp.source_date DESC, mp.id DESC
       LIMIT 6`,
      [focusCropId]
    );

    let netReturnOpportunity = null;
    if (pricesRes.rows.length > 0) {
      netReturnOpportunity = calculateMarketNetReturns({
        quantityKg: 500,
        markets: pricesRes.rows.slice(0, 3).map((r, idx) => ({
          marketName: `${r.market_name} (${r.district})`,
          sellingPricePerKg:
            r.unit === 'quintal' ? Number(r.modal_price) / 100 : Number(r.modal_price),
          transportExpense: 250 + idx * 250,
          estimatedFields: ['transportExpense'],
          dataFreshness: `${r.source_name} (${new Date(r.source_date).toLocaleDateString()})`,
        })),
      });
      netReturnOpportunity.cropName = pricesRes.rows[0].name_en;
    }

    const alertEval = await this.evaluatePriceAlerts(userId, db);

    return {
      profile,
      trackedCrops: savedRes.rows,
      netReturnOpportunity,
      alertsEvaluation: alertEval,
    };
  },
};
