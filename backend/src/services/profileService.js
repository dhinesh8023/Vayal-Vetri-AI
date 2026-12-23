import { pool } from '../config/db.js';
import { userModel } from '../models/userModel.js';
import { AppError } from '../utils/apiResponse.js';

export const profileService = {
  async getMyProfile(userId, db = pool) {
    const row = await userModel.findByIdWithProfile(userId, db);
    if (!row) {
      throw new AppError('User profile not found.', 404, 'USER_NOT_FOUND');
    }
    return {
      id: row.id,
      role: row.role,
      mobileNumber: row.mobile_number,
      email: row.email,
      preferredLanguage: row.preferred_language,
      isVerified: row.is_verified,
      createdAt: row.created_at,
      farmerProfile:
        row.role === 'farmer'
          ? {
              fullName: row.full_name,
              district: row.farmer_district,
              village: row.village,
              preferredCrops: row.preferred_crops,
              alternatePhone: row.alternate_phone,
              farmingExperienceYears: row.farming_experience_years,
              primaryIrrigationType: row.primary_irrigation_type,
              soilType: row.soil_type,
            }
          : null,
      buyerProfile:
        row.role === 'buyer'
          ? {
              businessName: row.business_name,
              contactPerson: row.contact_person,
              businessLocation: row.business_location,
              cropsPurchased: row.crops_purchased,
              gstNumber: row.gst_number,
              businessType: row.business_type,
              preferredDistricts: row.preferred_districts,
            }
          : null,
    };
  },

  async updateFarmerProfile(userId, payload, db = pool) {
    if (payload.preferredLanguage) {
      await userModel.updateLanguage(userId, payload.preferredLanguage, db);
    }
    const updated = await userModel.upsertFarmerProfile(userId, payload, db);
    if (!updated) {
      throw new AppError('Farmer profile not found for this user.', 404, 'PROFILE_NOT_FOUND');
    }
    return this.getMyProfile(userId, db);
  },

  async updateBuyerProfile(userId, payload, db = pool) {
    if (payload.preferredLanguage) {
      await userModel.updateLanguage(userId, payload.preferredLanguage, db);
    }
    const updated = await userModel.upsertBuyerProfile(userId, payload, db);
    if (!updated) {
      throw new AppError('Buyer profile not found for this user.', 404, 'PROFILE_NOT_FOUND');
    }
    return this.getMyProfile(userId, db);
  },
};
