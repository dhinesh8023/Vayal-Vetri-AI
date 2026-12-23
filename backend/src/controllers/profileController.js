import { profileService } from '../services/profileService.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export const profileController = {
  async getMe(req, res) {
    const profile = await profileService.getMyProfile(req.user.id);
    return sendSuccess(res, { data: { profile } });
  },

  async updateFarmer(req, res) {
    if (req.user.role !== 'farmer' && req.user.role !== 'admin') {
      throw new AppError('Only farmer accounts can update farmer profiles.', 403, 'FORBIDDEN');
    }
    const updated = await profileService.updateFarmerProfile(req.user.id, req.body);
    return sendSuccess(res, { message: 'Farmer profile updated.', data: { profile: updated } });
  },

  async updateBuyer(req, res) {
    if (req.user.role !== 'buyer' && req.user.role !== 'admin') {
      throw new AppError('Only buyer accounts can update buyer profiles.', 403, 'FORBIDDEN');
    }
    const updated = await profileService.updateBuyerProfile(req.user.id, req.body);
    return sendSuccess(res, { message: 'Buyer profile updated.', data: { profile: updated } });
  },
};
