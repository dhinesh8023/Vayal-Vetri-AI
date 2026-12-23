import { pool } from '../config/db.js';

export const marketplaceModel = {
  async listOpenListings(
    { viewerId = 0, isAdmin = false, crop, district, minQty, maxQty, minPrice, maxPrice, mineOnly, page = 1, limit = 20 },
    db = pool
  ) {
    const offset = (page - 1) * limit;
    const params = [viewerId, isAdmin];
    const conditions = [`pl.moderation_status != 'removed'`];

    if (mineOnly) {
      params.push(viewerId);
      conditions.push(`pl.farmer_id = $${params.length}`);
    } else {
      conditions.push(`pl.status = 'open'`);
    }

    if (crop) {
      params.push(`%${String(crop).trim().toLowerCase()}%`);
      conditions.push(
        `(LOWER(c.name_en) LIKE $${params.length} OR LOWER(c.name_ta) LIKE $${params.length})`
      );
    }
    if (district) {
      params.push(String(district).trim().toLowerCase());
      conditions.push(`LOWER(pl.district) = $${params.length}`);
    }
    if (minQty) {
      params.push(Number(minQty));
      conditions.push(`pl.quantity >= $${params.length}`);
    }
    if (maxQty) {
      params.push(Number(maxQty));
      conditions.push(`pl.quantity <= $${params.length}`);
    }
    if (minPrice) {
      params.push(Number(minPrice));
      conditions.push(`pl.expected_price >= $${params.length}`);
    }
    if (maxPrice) {
      params.push(Number(maxPrice));
      conditions.push(`pl.expected_price <= $${params.length}`);
    }

    const whereClause = conditions.join(' AND ');
    const countRes = await db.query(
      `SELECT COUNT(*)::int AS total
       FROM produce_listings pl
       JOIN crops c ON c.id = pl.crop_id
       JOIN users u ON u.id = pl.farmer_id
       WHERE ${whereClause} AND u.is_suspended = FALSE`,
      params
    );
    const total = countRes.rows[0]?.total || 0;

    const queryParams = [...params, limit, offset];
    const res = await db.query(
      `SELECT pl.id, pl.farmer_id, pl.crop_id, c.name_en, c.name_ta,
              pl.quantity, pl.unit, pl.expected_price, pl.grade,
              pl.harvest_date, pl.village, pl.district, pl.location,
              pl.share_contact, pl.status, pl.is_reported, pl.moderation_status,
              pl.is_demo, pl.created_at,
              fp.full_name AS farmer_name,
              CASE
                WHEN pl.share_contact = TRUE OR pl.farmer_id = $1 OR $2 = TRUE
                THEN u.mobile_number
                ELSE NULL
              END AS farmer_mobile,
              COALESCE(
                (SELECT json_agg(json_build_object('fileId', uf.id, 'url', uf.public_url, 'isPrimary', li.is_primary))
                 FROM listing_images li
                 JOIN uploaded_files uf ON uf.id = li.file_id
                 WHERE li.listing_id = pl.id),
                '[]'::json
              ) AS images
       FROM produce_listings pl
       JOIN crops c ON c.id = pl.crop_id
       JOIN users u ON u.id = pl.farmer_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = u.id
       WHERE ${whereClause} AND u.is_suspended = FALSE
       ORDER BY pl.created_at DESC
       LIMIT $${queryParams.length - 1} OFFSET $${queryParams.length}`,
      queryParams
    );

    return {
      listings: res.rows,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async findById(listingId, { viewerId = 0, isAdmin = false } = {}, db = pool) {
    const res = await db.query(
      `SELECT pl.*, c.name_en, c.name_ta, fp.full_name AS farmer_name,
              CASE
                WHEN pl.share_contact = TRUE OR pl.farmer_id = $2 OR $3 = TRUE
                THEN u.mobile_number
                ELSE NULL
              END AS farmer_mobile
       FROM produce_listings pl
       JOIN crops c ON c.id = pl.crop_id
       JOIN users u ON u.id = pl.farmer_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = u.id
       WHERE pl.id = $1 AND pl.moderation_status != 'removed'`,
      [listingId, viewerId, isAdmin]
    );
    return res.rows[0] || null;
  },
};
