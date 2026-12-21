import { Router } from 'express';
import { pool } from '../config/db.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import { calculateMarketNetReturns } from '../services/netReturnService.js';

const router = Router();

router.use(authenticateToken, authorizeRoles('farmer', 'admin'));

router.get('/dashboard', async (req, res) => {
  const userId = req.user.id;

  try {
    const profileRes = await pool.query(
      `SELECT u.id, u.preferred_language, fp.full_name, fp.district, fp.village
       FROM users u
       LEFT JOIN farmer_profiles fp ON fp.user_id = u.id
       WHERE u.id = $1`,
      [userId]
    );

    const pricesRes = await pool.query(
      `SELECT mp.id, c.name_en, c.name_ta, m.name AS market_name, m.district,
              mp.modal_price, mp.min_price, mp.max_price, mp.unit,
              mp.source_name, mp.source_date, mp.is_demo
       FROM market_prices mp
       JOIN crops c ON c.id = mp.crop_id
       JOIN markets m ON m.id = mp.market_id
       ORDER BY mp.source_date DESC, mp.id DESC
       LIMIT 12`
    );

    const savedCropsRes = await pool.query(
      `SELECT c.id, c.name_en, c.name_ta, c.category, c.default_unit
       FROM saved_crops sc
       JOIN crops c ON c.id = sc.crop_id
       WHERE sc.user_id = $1
       ORDER BY sc.created_at DESC`,
      [userId]
    );

    const allCropsRes = await pool.query(
      `SELECT id, name_en, name_ta, category, default_unit FROM crops ORDER BY name_en`
    );

    const alertsRes = await pool.query(
      `SELECT pa.id, c.name_en, c.name_ta, m.name AS market_name,
              pa.target_price, pa.unit, pa.condition, pa.is_active, pa.created_at
       FROM price_alerts pa
       JOIN crops c ON c.id = pa.crop_id
       LEFT JOIN markets m ON m.id = pa.market_id
       WHERE pa.user_id = $1
       ORDER BY pa.created_at DESC`,
      [userId]
    );

    const activityRes = await pool.query(
      `SELECT nr.id, c.name_en, c.name_ta, m.name AS market_name,
              nr.quantity, nr.unit, nr.net_profit, nr.is_recommended, nr.calculated_at
       FROM net_return_results nr
       JOIN crops c ON c.id = nr.crop_id
       JOIN markets m ON m.id = nr.market_id
       WHERE nr.farmer_id = $1
       ORDER BY nr.calculated_at DESC
       LIMIT 5`,
      [userId]
    );

    let netReturnSummary = null;
    if (pricesRes.rows.length > 0) {
      const sampleCrop = pricesRes.rows[0].name_en;
      const sameCropRows = pricesRes.rows.filter((r) => r.name_en === sampleCrop).slice(0, 3);
      if (sameCropRows.length > 0) {
        netReturnSummary = calculateMarketNetReturns({
          quantityKg: 500,
          markets: sameCropRows.map((r) => ({
            marketName: `${r.market_name} (${r.district})`,
            sellingPricePerKg:
              r.unit === 'quintal' ? Number(r.modal_price) / 100 : Number(r.modal_price),
            transportExpense: 300,
            estimatedFields: ['transportExpense'],
            dataFreshness: `${r.source_name} (${new Date(r.source_date).toLocaleDateString()})`,
          })),
        });
        netReturnSummary.cropName = sampleCrop;
      }
    }

    return res.json({
      profile: profileRes.rows[0] || null,
      marketPrices: pricesRes.rows,
      savedCrops: savedCropsRes.rows,
      availableCrops: allCropsRes.rows,
      priceAlerts: alertsRes.rows,
      recentActivity: activityRes.rows,
      netReturnSummary,
    });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to load farmer dashboard data.' });
  }
});

router.post('/saved-crops', async (req, res) => {
  const { cropId } = req.body;
  if (!cropId) {
    return res.status(400).json({ error: 'cropId is required.' });
  }

  try {
    await pool.query(
      `INSERT INTO saved_crops (user_id, crop_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [req.user.id, cropId]
    );
    return res.status(201).json({ message: 'Crop saved.' });
  } catch {
    return res.status(500).json({ error: 'Failed to save crop.' });
  }
});

router.delete('/saved-crops/:cropId', async (req, res) => {
  try {
    await pool.query(
      `DELETE FROM saved_crops WHERE user_id = $1 AND crop_id = $2`,
      [req.user.id, req.params.cropId]
    );
    return res.json({ message: 'Crop removed.' });
  } catch {
    return res.status(500).json({ error: 'Failed to remove crop.' });
  }
});

router.post('/alerts', async (req, res) => {
  const { cropId, targetPrice, condition = 'above' } = req.body;
  if (!cropId || !targetPrice) {
    return res.status(400).json({ error: 'cropId and targetPrice are required.' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO price_alerts (user_id, crop_id, target_price, condition)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [req.user.id, cropId, targetPrice, condition === 'below' ? 'below' : 'above']
    );
    return res.status(201).json({ id: result.rows[0].id, message: 'Price alert created.' });
  } catch {
    return res.status(500).json({ error: 'Failed to create price alert.' });
  }
});

router.delete('/alerts/:alertId', async (req, res) => {
  try {
    await pool.query(
      `DELETE FROM price_alerts WHERE id = $1 AND user_id = $2`,
      [req.params.alertId, req.user.id]
    );
    return res.json({ message: 'Price alert removed.' });
  } catch {
    return res.status(500).json({ error: 'Failed to remove price alert.' });
  }
});

export default router;
