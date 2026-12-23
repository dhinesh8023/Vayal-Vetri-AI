import { checkDbConnection, pool } from '../config/db.js';
import { calculateMarketNetReturns } from '../services/netReturnService.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

export const intelligenceV1Controller = {
  async health(_req, res) {
    const dbStatus = await checkDbConnection();
    return sendSuccess(res, {
      data: {
        service: 'vayalvetri-backend',
        version: 'v1',
        status: 'ok',
        database: dbStatus.connected ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString(),
      },
    });
  },

  calculateNetReturn(req, res) {
    try {
      const result = calculateMarketNetReturns(req.body);
      return sendSuccess(res, { data: result });
    } catch (err) {
      throw new AppError(err.message || 'Invalid calculation input.', 400, 'VALIDATION_ERROR');
    }
  },

  async listMarkets(req, res) {
    const { state, district } = req.query;
    const conditions = ['is_active = TRUE'];
    const params = [];

    if (state) {
      params.push(state);
      conditions.push(`state = $${params.length}`);
    }
    if (district) {
      params.push(district);
      conditions.push(`district = $${params.length}`);
    }

    const result = await pool.query(
      `SELECT id, name, district, state, mandi_fee_percent
       FROM markets
       WHERE ${conditions.join(' AND ')}
       ORDER BY district, name`,
      params
    );
    return sendSuccess(res, {
      data: { markets: result.rows },
      meta: { count: result.rows.length },
    });
  },

  async getForecast(req, res) {
    const { cropId, marketId, horizonDays = 7 } = req.query;
    if (!cropId || !marketId) {
      throw new AppError('cropId and marketId are required.', 400, 'VALIDATION_ERROR');
    }

    const recordsRes = await pool.query(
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
    const aiResponse = await fetch(`${AI_SERVICE_URL}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        crop: rows[0]?.crop_name || `Crop #${cropId}`,
        market: rows[0]?.market_name || `Market #${marketId}`,
        horizon_days: Number(horizonDays),
        data_source: rows[0]?.source_name || 'PostgreSQL Market Records',
        records: rows,
      }),
    });

    if (!aiResponse.ok) {
      throw new AppError('AI forecasting service returned an error.', 502, 'AI_UPSTREAM_ERROR');
    }

    const forecast = await aiResponse.json();
    return sendSuccess(res, { data: forecast });
  },
};
