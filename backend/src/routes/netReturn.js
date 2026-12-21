import { Router } from 'express';
import { calculateMarketNetReturns } from '../services/netReturnService.js';

const router = Router();

router.post('/calculate', (req, res) => {
  try {
    const result = calculateMarketNetReturns(req.body);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Invalid calculation input.' });
  }
});

export default router;
