import { pool } from '../config/db.js';
import { farmModel } from '../models/farmModel.js';
import { AppError } from '../utils/apiResponse.js';

export const farmService = {
  async listFarms(farmerId, db = pool) {
    return farmModel.listByFarmer(farmerId, db);
  },

  async getFarm(farmId, farmerId, db = pool) {
    const farm = await farmModel.findByIdForFarmer(farmId, farmerId, db);
    if (!farm) {
      throw new AppError('Farm not found.', 404, 'FARM_NOT_FOUND');
    }
    const crops = await farmModel.listFarmCrops(farmId, farmerId, db);
    return { ...farm, crops };
  },

  async createFarm(farmerId, payload, db = pool) {
    return farmModel.create(farmerId, payload, db);
  },

  async updateFarm(farmId, farmerId, payload, db = pool) {
    const updated = await farmModel.update(farmId, farmerId, payload, db);
    if (!updated) {
      throw new AppError('Farm not found or access denied.', 404, 'FARM_NOT_FOUND');
    }
    return updated;
  },

  async deleteFarm(farmId, farmerId, db = pool) {
    const deleted = await farmModel.remove(farmId, farmerId, db);
    if (!deleted) {
      throw new AppError('Farm not found or access denied.', 404, 'FARM_NOT_FOUND');
    }
    return deleted;
  },

  async listFarmCrops(farmId, farmerId, db = pool) {
    const farm = await farmModel.findByIdForFarmer(farmId, farmerId, db);
    if (!farm) {
      throw new AppError('Farm not found or access denied.', 404, 'FARM_NOT_FOUND');
    }
    return farmModel.listFarmCrops(farmId, farmerId, db);
  },

  async addFarmCrop(farmId, farmerId, payload, db = pool) {
    const farm = await farmModel.findByIdForFarmer(farmId, farmerId, db);
    if (!farm) {
      throw new AppError('Farm not found or access denied.', 404, 'FARM_NOT_FOUND');
    }
    return farmModel.addFarmCrop(farmId, farmerId, payload, db);
  },

  async updateFarmCrop(cropCycleId, farmerId, payload, db = pool) {
    const updated = await farmModel.updateFarmCrop(cropCycleId, farmerId, payload, db);
    if (!updated) {
      throw new AppError('Crop cycle not found or access denied.', 404, 'CROP_CYCLE_NOT_FOUND');
    }
    return updated;
  },

  async deleteFarmCrop(cropCycleId, farmerId, db = pool) {
    const deleted = await farmModel.removeFarmCrop(cropCycleId, farmerId, db);
    if (!deleted) {
      throw new AppError('Crop cycle not found or access denied.', 404, 'CROP_CYCLE_NOT_FOUND');
    }
    return deleted;
  },
};
