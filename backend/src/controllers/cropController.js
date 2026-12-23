import { cropModel } from '../models/cropModel.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export const cropController = {
  async listCrops(req, res) {
    const crops = await cropModel.listAll({ category: req.query.category });
    return sendSuccess(res, { data: { crops }, meta: { count: crops.length } });
  },

  async getCrop(req, res) {
    const crop = await cropModel.findById(Number(req.params.id));
    if (!crop) {
      throw new AppError('Crop not found.', 404, 'CROP_NOT_FOUND');
    }
    return sendSuccess(res, { data: { crop } });
  },

  async createCrop(req, res) {
    const crop = await cropModel.create(req.body);
    return sendSuccess(res, {
      status: 201,
      message: 'Crop created successfully.',
      data: { crop },
    });
  },

  async updateCrop(req, res) {
    const crop = await cropModel.update(Number(req.params.id), req.body);
    if (!crop) {
      throw new AppError('Crop not found.', 404, 'CROP_NOT_FOUND');
    }
    return sendSuccess(res, { message: 'Crop updated successfully.', data: { crop } });
  },
};
