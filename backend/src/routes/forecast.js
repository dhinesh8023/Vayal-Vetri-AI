import { Router } from 'express';
import { pool } from '../config/db.js';

const router = Router();
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

router.get('/', async (req, res) => {
  const { cropId, marketId, horizonDays = 7 } = req.query;

  if (!cropId || !marketId) {
    return res.status(400).json({ error: 'cropId and marketId are required.' });
  }

  try {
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
    const cropName = rows[0]?.crop_name || `Crop #${cropId}`;
    const marketName = rows[0]?.market_name || `Market #${marketId}`;
    const dataSource = rows[0]?.source_name || 'PostgreSQL Market Records';

    const aiResponse = await fetch(`${AI_SERVICE_URL}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        crop: cropName,
        market: marketName,
        horizon_days: Number(horizonDays),
        data_source: dataSource,
        records: rows,
      }),
    });

    if (!aiResponse.ok) {
      return res.status(502).json({ error: 'AI forecasting service returned an error.' });
    }

    const forecast = await aiResponse.json();
    return res.json(forecast);
  } catch {
    return res.status(500).json({ error: 'Failed to generate price forecast.' });
  }
});

export default router;
