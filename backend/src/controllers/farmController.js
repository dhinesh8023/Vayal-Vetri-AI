import { farmService } from '../services/farmService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const farmController = {
  async listFarms(req, res) {
    const farms = await farmService.listFarms(req.user.id);
    return sendSuccess(res, { data: { farms } });
  },

  async getFarm(req, res) {
    const farm = await farmService.getFarm(Number(req.params.id), req.user.id);
    return sendSuccess(res, { data: { farm } });
  },

  async createFarm(req, res) {
    const farm = await farmService.createFarm(req.user.id, req.body);
    return sendSuccess(res, {
      status: 201,
      message: 'Farm registered successfully.',
      data: { farm },
    });
  },

  async updateFarm(req, res) {
    const farm = await farmService.updateFarm(Number(req.params.id), req.user.id, req.body);
    return sendSuccess(res, { message: 'Farm updated.', data: { farm } });
  },

  async deleteFarm(req, res) {
    await farmService.deleteFarm(Number(req.params.id), req.user.id);
    return sendSuccess(res, { message: 'Farm removed.', data: { deleted: true } });
  },

  async listFarmCrops(req, res) {
    const crops = await farmService.listFarmCrops(Number(req.params.id), req.user.id);
    return sendSuccess(res, { data: { crops } });
  },

  async addFarmCrop(req, res) {
    const cropCycle = await farmService.addFarmCrop(Number(req.params.id), req.user.id, req.body);
    return sendSuccess(res, {
      status: 201,
      message: 'Crop cycle added to farm.',
      data: { cropCycle },
    });
  },

  async updateFarmCrop(req, res) {
    const cropCycle = await farmService.updateFarmCrop(
      Number(req.params.cropCycleId),
      req.user.id,
      req.body
    );
    return sendSuccess(res, { message: 'Crop cycle updated.', data: { cropCycle } });
  },

  async deleteFarmCrop(req, res) {
    await farmService.deleteFarmCrop(Number(req.params.cropCycleId), req.user.id);
    return sendSuccess(res, { message: 'Crop cycle removed.', data: { deleted: true } });
  },
};
