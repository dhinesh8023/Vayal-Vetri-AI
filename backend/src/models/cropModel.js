import { pool } from '../config/db.js';

export const cropModel = {
  async listAll({ category } = {}, db = pool) {
    const params = [];
    const conditions = [];
    if (category) {
      params.push(category);
      conditions.push(`LOWER(category) = LOWER($${params.length})`);
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await db.query(
      `SELECT id, name_en, name_ta, category, default_unit, created_at
       FROM crops ${whereClause}
       ORDER BY name_en`,
      params
    );
    return res.rows;
  },

  async findById(id, db = pool) {
    const res = await db.query(
      `SELECT id, name_en, name_ta, category, default_unit, created_at FROM crops WHERE id = $1`,
      [id]
    );
    return res.rows[0] || null;
  },

  async create({ nameEn, nameTa, category = 'Vegetables', defaultUnit = 'quintal' }, db = pool) {
    const res = await db.query(
      `INSERT INTO crops (name_en, name_ta, category, default_unit)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [nameEn.trim(), nameTa.trim(), category, defaultUnit]
    );
    return res.rows[0];
  },

  async update(id, { nameEn, nameTa, category, defaultUnit }, db = pool) {
    const res = await db.query(
      `UPDATE crops
       SET name_en = COALESCE($1, name_en),
           name_ta = COALESCE($2, name_ta),
           category = COALESCE($3, category),
           default_unit = COALESCE($4, default_unit)
       WHERE id = $5
       RETURNING *`,
      [nameEn ?? null, nameTa ?? null, category ?? null, defaultUnit ?? null, id]
    );
    return res.rows[0] || null;
  },
};
