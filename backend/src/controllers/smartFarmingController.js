import { smartFarmingService } from '../services/smartFarmingService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const smartFarmingController = {
  async diseaseDetect(req, res) {
    const data = await smartFarmingService.detectDisease({
      file: req.file,
      cropName: req.body.cropName || req.body.crop_name || 'Tomato',
      userId: req.user?.id || null,
      farmId: req.body.farmId || null,
    });
    return sendSuccess(res, {
      message: 'Preliminary leaf screening completed.',
      data,
    });
  },

  async listDiseaseReports(req, res) {
    const reports = await smartFarmingService.listDiseaseReports(req.user.id);
    return sendSuccess(res, { data: { reports } });
  },

  async cropRecommend(req, res) {
    const data = await smartFarmingService.recommendCrop(req.body, req.user?.id || null);
    return sendSuccess(res, { data });
  },

  async soilAnalyze(req, res) {
    const data = await smartFarmingService.analyzeSoil(req.body, req.user?.id || null);
    return sendSuccess(res, { data });
  },

  async listSoilReports(req, res) {
    const reports = await smartFarmingService.listSoilReports(req.user.id);
    return sendSuccess(res, { data: { reports } });
  },

  async fertilizerRecommend(req, res) {
    const data = await smartFarmingService.recommendFertilizer(req.body);
    return sendSuccess(res, { data });
  },

  async irrigationRecommend(req, res) {
    const data = await smartFarmingService.recommendIrrigation(req.body);
    return sendSuccess(res, { data });
  },

  async pestIdentify(req, res) {
    const data = await smartFarmingService.identifyPest(req.body);
    return sendSuccess(res, { data });
  },

  async cropCalendar(req, res) {
    const cropName = req.query.cropName || req.query.crop_name || 'Tomato';
    const sowingDate = req.query.sowingDate || req.query.sowing_date || '';
    const data = await smartFarmingService.getCropCalendar(String(cropName), String(sowingDate));
    return sendSuccess(res, { data });
  },

  async yieldPredict(req, res) {
    const data = await smartFarmingService.predictYield(req.body);
    return sendSuccess(res, { data });
  },
};
