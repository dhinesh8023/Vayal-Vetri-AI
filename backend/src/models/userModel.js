import { pool } from '../config/db.js';

export const userModel = {
  async findByIdentifier(identifier, db = pool) {
    const cleaned = String(identifier).trim();
    const res = await db.query(
      `SELECT id, role, mobile_number, email, password_hash, preferred_language, is_verified, is_suspended
       FROM users
       WHERE mobile_number = $1 OR LOWER(email) = LOWER($1)`,
      [cleaned]
    );
    return res.rows[0] || null;
  },

  async findByIdWithProfile(userId, db = pool) {
    const res = await db.query(
      `SELECT u.id, u.role, u.mobile_number, u.email, u.preferred_language,
              u.is_verified, u.is_suspended, u.created_at,
              fp.full_name, fp.district AS farmer_district, fp.village, fp.preferred_crops,
              fp.alternate_phone, fp.farming_experience_years, fp.primary_irrigation_type, fp.soil_type,
              bp.business_name, bp.contact_person, bp.business_location, bp.crops_purchased,
              bp.gst_number, bp.business_type, bp.preferred_districts
       FROM users u
       LEFT JOIN farmer_profiles fp ON fp.user_id = u.id
       LEFT JOIN buyer_profiles bp ON bp.user_id = u.id
       WHERE u.id = $1`,
      [userId]
    );
    return res.rows[0] || null;
  },

  async updateLanguage(userId, preferredLanguage, db = pool) {
    const res = await db.query(
      `UPDATE users SET preferred_language = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, role, mobile_number, email, preferred_language`,
      [preferredLanguage, userId]
    );
    return res.rows[0] || null;
  },

  async upsertFarmerProfile(userId, fields, db = pool) {
    const {
      fullName,
      district,
      village,
      preferredCrops,
      alternatePhone,
      farmingExperienceYears,
      primaryIrrigationType,
      soilType,
    } = fields;

    const res = await db.query(
      `UPDATE farmer_profiles
       SET full_name = COALESCE($1, full_name),
           district = COALESCE($2, district),
           village = COALESCE($3, village),
           preferred_crops = COALESCE($4, preferred_crops),
           alternate_phone = COALESCE($5, alternate_phone),
           farming_experience_years = COALESCE($6, farming_experience_years),
           primary_irrigation_type = COALESCE($7, primary_irrigation_type),
           soil_type = COALESCE($8, soil_type),
           updated_at = NOW()
       WHERE user_id = $9
       RETURNING *`,
      [
        fullName ?? null,
        district ?? null,
        village ?? null,
        preferredCrops ?? null,
        alternatePhone ?? null,
        farmingExperienceYears ?? null,
        primaryIrrigationType ?? null,
        soilType ?? null,
        userId,
      ]
    );
    return res.rows[0] || null;
  },

  async upsertBuyerProfile(userId, fields, db = pool) {
    const {
      businessName,
      contactPerson,
      businessLocation,
      cropsPurchased,
      gstNumber,
      businessType,
      preferredDistricts,
    } = fields;

    const res = await db.query(
      `UPDATE buyer_profiles
       SET business_name = COALESCE($1, business_name),
           contact_person = COALESCE($2, contact_person),
           business_location = COALESCE($3, business_location),
           crops_purchased = COALESCE($4, crops_purchased),
           gst_number = COALESCE($5, gst_number),
           business_type = COALESCE($6, business_type),
           preferred_districts = COALESCE($7, preferred_districts),
           updated_at = NOW()
       WHERE user_id = $8
       RETURNING *`,
      [
        businessName ?? null,
        contactPerson ?? null,
        businessLocation ?? null,
        cropsPurchased ?? null,
        gstNumber ?? null,
        businessType ?? null,
        preferredDistricts ?? null,
        userId,
      ]
    );
    return res.rows[0] || null;
  },

  async saveRefreshToken({ userId, tokenHash, deviceInfo = null, expiresAt }, db = pool) {
    const res = await db.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, device_info, expires_at)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, expires_at`,
      [userId, tokenHash, deviceInfo, expiresAt]
    );
    return res.rows[0];
  },

  async findValidRefreshToken(tokenHash, db = pool) {
    const res = await db.query(
      `SELECT rt.id, rt.user_id, rt.expires_at, u.role, u.preferred_language, u.is_suspended
       FROM refresh_tokens rt
       JOIN users u ON u.id = rt.user_id
       WHERE rt.token_hash = $1
         AND rt.revoked_at IS NULL
         AND rt.expires_at > NOW()`,
      [tokenHash]
    );
    return res.rows[0] || null;
  },

  async revokeRefreshToken(tokenHash, db = pool) {
    await db.query(
      `UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL`,
      [tokenHash]
    );
  },
};
