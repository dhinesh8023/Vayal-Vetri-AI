import { marketIntelligenceService } from '../services/marketIntelligenceService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const marketIntelligenceController = {
  async getDemand(req, res) {
    const { cropId, marketId, horizonDays = 7 } = req.query;
    const data = await marketIntelligenceService.getDemandForecast({
      cropId,
      marketId,
      horizonDays,
    });
    return sendSuccess(res, { data });
  },

  estimateTransport(req, res) {
    const data = marketIntelligenceService.estimateTransport(req.body);
    return sendSuccess(res, { data });
  },

  async evaluateAlerts(req, res) {
    const targetUserId = req.user.role === 'admin' && req.body?.all ? null : req.user.id;
    const data = await marketIntelligenceService.evaluatePriceAlerts(targetUserId);
    return sendSuccess(res, {
      message: 'Price alerts evaluated against latest market prices.',
      data,
    });
  },

  async getFarmerInsights(req, res) {
    const data = await marketIntelligenceService.getFarmerInsights(req.user.id);
    return sendSuccess(res, { data });
  },
};
