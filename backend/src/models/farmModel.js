import { pool } from '../config/db.js';

export const farmModel = {
  async listByFarmer(farmerId, db = pool) {
    const res = await db.query(
      `SELECT f.*,
              (SELECT COUNT(*)::int FROM farm_crops fc WHERE fc.farm_id = f.id AND fc.status = 'active') AS active_crops_count
       FROM farms f
       WHERE f.farmer_id = $1
       ORDER BY f.is_primary DESC, f.created_at DESC`,
      [farmerId]
    );
    return res.rows;
  },

  async findByIdForFarmer(farmId, farmerId, db = pool) {
    const res = await db.query(
      `SELECT * FROM farms WHERE id = $1 AND farmer_id = $2`,
      [farmId, farmerId]
    );
    return res.rows[0] || null;
  },

  async create(farmerId, payload, db = pool) {
    const {
      farmName,
      areaAcres,
      soilType,
      irrigationType,
      village,
      district,
      state = 'Tamil Nadu',
      latitude = null,
      longitude = null,
      isPrimary = false,
    } = payload;

    if (isPrimary) {
      await db.query(`UPDATE farms SET is_primary = FALSE WHERE farmer_id = $1`, [farmerId]);
    }

    const res = await db.query(
      `INSERT INTO farms
        (farmer_id, farm_name, area_acres, soil_type, irrigation_type, village, district, state, latitude, longitude, is_primary)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        farmerId,
        farmName,
        areaAcres,
        soilType ?? null,
        irrigationType ?? null,
        village,
        district,
        state,
        latitude,
        longitude,
        Boolean(isPrimary),
      ]
    );
    return res.rows[0];
  },

  async update(farmId, farmerId, payload, db = pool) {
    if (payload.isPrimary === true) {
      await db.query(`UPDATE farms SET is_primary = FALSE WHERE farmer_id = $1`, [farmerId]);
    }
    const res = await db.query(
      `UPDATE farms
       SET farm_name = COALESCE($1, farm_name),
           area_acres = COALESCE($2, area_acres),
           soil_type = COALESCE($3, soil_type),
           irrigation_type = COALESCE($4, irrigation_type),
           village = COALESCE($5, village),
           district = COALESCE($6, district),
           state = COALESCE($7, state),
           latitude = COALESCE($8, latitude),
           longitude = COALESCE($9, longitude),
           is_primary = COALESCE($10, is_primary),
           updated_at = NOW()
       WHERE id = $11 AND farmer_id = $12
       RETURNING *`,
      [
        payload.farmName ?? null,
        payload.areaAcres ?? null,
        payload.soilType ?? null,
        payload.irrigationType ?? null,
        payload.village ?? null,
        payload.district ?? null,
        payload.state ?? null,
        payload.latitude ?? null,
        payload.longitude ?? null,
        payload.isPrimary !== undefined ? Boolean(payload.isPrimary) : null,
        farmId,
        farmerId,
      ]
    );
    return res.rows[0] || null;
  },

  async remove(farmId, farmerId, db = pool) {
    const res = await db.query(
      `DELETE FROM farms WHERE id = $1 AND farmer_id = $2 RETURNING id`,
      [farmId, farmerId]
    );
    return res.rows[0] || null;
  },

  async listFarmCrops(farmId, farmerId, db = pool) {
    const res = await db.query(
      `SELECT fc.*, c.name_en, c.name_ta, c.category
       FROM farm_crops fc
       JOIN crops c ON c.id = fc.crop_id
       WHERE fc.farm_id = $1 AND fc.farmer_id = $2
       ORDER BY fc.created_at DESC`,
      [farmId, farmerId]
    );
    return res.rows;
  },

  async addFarmCrop(farmId, farmerId, payload, db = pool) {
    const {
      cropId,
      season = null,
      sowingDate = null,
      expectedHarvestDate = null,
      areaAcres = null,
      estimatedYieldKg = null,
      status = 'active',
      notes = null,
    } = payload;

    const res = await db.query(
      `INSERT INTO farm_crops
        (farm_id, farmer_id, crop_id, season, sowing_date, expected_harvest_date, area_acres, estimated_yield_kg, status, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        farmId,
        farmerId,
        cropId,
        season,
        sowingDate,
        expectedHarvestDate,
        areaAcres,
        estimatedYieldKg,
        status,
        notes,
      ]
    );
    return res.rows[0];
  },

  async updateFarmCrop(cropCycleId, farmerId, payload, db = pool) {
    const res = await db.query(
      `UPDATE farm_crops
       SET status = COALESCE($1, status),
           estimated_yield_kg = COALESCE($2, estimated_yield_kg),
           expected_harvest_date = COALESCE($3, expected_harvest_date),
           notes = COALESCE($4, notes),
           updated_at = NOW()
       WHERE id = $5 AND farmer_id = $6
       RETURNING *`,
      [
        payload.status ?? null,
        payload.estimatedYieldKg ?? null,
        payload.expectedHarvestDate ?? null,
        payload.notes ?? null,
        cropCycleId,
        farmerId,
      ]
    );
    return res.rows[0] || null;
  },

  async removeFarmCrop(cropCycleId, farmerId, db = pool) {
    const res = await db.query(
      `DELETE FROM farm_crops WHERE id = $1 AND farmer_id = $2 RETURNING id`,
      [cropCycleId, farmerId]
    );
    return res.rows[0] || null;
  },
};
