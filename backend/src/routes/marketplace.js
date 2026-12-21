import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { authenticateToken, authorizeRoles, getJwtSecret } from '../middleware/auth.js';

const router = Router();

function getOptionalUser(req) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token) return null;
  try {
    return jwt.verify(token, getJwtSecret());
  } catch {
    return null;
  }
}

router.get('/listings', async (req, res) => {
  const viewer = getOptionalUser(req);
  const { crop, district, minQty, maxQty, minPrice, maxPrice, mineOnly } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const offset = (page - 1) * limit;

  const params = [viewer?.id || 0, viewer?.role === 'admin'];
  const conditions = [`pl.moderation_status != 'removed'`];

  if (mineOnly === 'true') {
    if (!viewer) {
      return res.status(401).json({ error: 'Authentication required to view your listings.' });
    }
    params.push(viewer.id);
    conditions.push(`pl.farmer_id = $${params.length}`);
  } else {
    conditions.push(`pl.status = 'open'`);
  }

  if (crop) {
    params.push(`%${String(crop).trim().toLowerCase()}%`);
    conditions.push(`(LOWER(c.name_en) LIKE $${params.length} OR LOWER(c.name_ta) LIKE $${params.length})`);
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

  try {
    const queryParams = [...params, limit, offset];
    const result = await pool.query(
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
              END AS farmer_mobile
       FROM produce_listings pl
       JOIN crops c ON c.id = pl.crop_id
       JOIN users u ON u.id = pl.farmer_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = u.id
       WHERE ${conditions.join(' AND ')} AND u.is_suspended = FALSE
       ORDER BY pl.created_at DESC
       LIMIT $${queryParams.length - 1} OFFSET $${queryParams.length}`,
      queryParams
    );
    return res.json({ listings: result.rows, pagination: { page, limit } });
  } catch {
    return res.status(500).json({ error: 'Failed to retrieve produce listings.' });
  }
});

router.post('/listings', authenticateToken, authorizeRoles('farmer'), async (req, res) => {
  const {
    cropId,
    quantity,
    unit = 'kg',
    expectedPrice,
    grade = 'Grade A',
    harvestDate,
    village,
    district,
    location,
    shareContact = true,
  } = req.body;

  const qty = Number(quantity);
  const price = Number(expectedPrice);

  if (!cropId || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price <= 0) {
    return res.status(400).json({
      error: 'Valid crop, positive quantity, and positive expected price are required.',
    });
  }
  if (!village || !district) {
    return res.status(400).json({ error: 'Village and district are required.' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO produce_listings
         (farmer_id, crop_id, quantity, unit, expected_price, grade, harvest_date, village, district, location, share_contact)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        req.user.id,
        Number(cropId),
        qty,
        String(unit).trim(),
        price,
        String(grade).trim(),
        harvestDate || null,
        String(village).trim(),
        String(district).trim(),
        location ? String(location).trim() : null,
        Boolean(shareContact),
      ]
    );
    return res.status(201).json({ message: 'Listing created.', listing: result.rows[0] });
  } catch {
    return res.status(500).json({ error: 'Failed to create listing.' });
  }
});

router.put('/listings/:id', authenticateToken, authorizeRoles('farmer'), async (req, res) => {
  const listingId = Number(req.params.id);
  const {
    quantity,
    expectedPrice,
    village,
    district,
    location,
    harvestDate,
    status,
    shareContact,
  } = req.body;

  try {
    const existing = await pool.query(
      `SELECT farmer_id FROM produce_listings WHERE id = $1`,
      [listingId]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    if (existing.rows[0].farmer_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only edit your own listings.' });
    }

    const qty = Number(quantity);
    const price = Number(expectedPrice);
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ error: 'Quantity and expected price must be positive.' });
    }

    const updated = await pool.query(
      `UPDATE produce_listings
       SET quantity = $1,
           expected_price = $2,
           village = COALESCE($3, village),
           district = COALESCE($4, district),
           location = COALESCE($5, location),
           harvest_date = COALESCE($6, harvest_date),
           status = COALESCE($7, status),
           share_contact = COALESCE($8, share_contact),
           updated_at = NOW()
       WHERE id = $9
       RETURNING *`,
      [qty, price, village, district, location, harvestDate || null, status, shareContact, listingId]
    );
    return res.json({ message: 'Listing updated.', listing: updated.rows[0] });
  } catch {
    return res.status(500).json({ error: 'Failed to update listing.' });
  }
});

router.delete('/listings/:id', authenticateToken, authorizeRoles('farmer', 'admin'), async (req, res) => {
  const listingId = Number(req.params.id);

  try {
    const existing = await pool.query(
      `SELECT farmer_id FROM produce_listings WHERE id = $1`,
      [listingId]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    if (req.user.role !== 'admin' && existing.rows[0].farmer_id !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own listings.' });
    }

    await pool.query(`DELETE FROM produce_listings WHERE id = $1`, [listingId]);
    return res.json({ message: 'Listing deleted.' });
  } catch {
    return res.status(500).json({ error: 'Failed to delete listing.' });
  }
});

router.post('/listings/:id/report', authenticateToken, async (req, res) => {
  const listingId = Number(req.params.id);
  const { reason } = req.body;
  if (!reason || !String(reason).trim()) {
    return res.status(400).json({ error: 'Please provide a reason for reporting.' });
  }

  try {
    const result = await pool.query(
      `UPDATE produce_listings
       SET is_reported = TRUE, report_reason = $1, moderation_status = 'flagged', updated_at = NOW()
       WHERE id = $2
       RETURNING id`,
      [String(reason).trim(), listingId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    return res.json({ message: 'Listing reported for administrator review.' });
  } catch {
    return res.status(500).json({ error: 'Failed to report listing.' });
  }
});

router.post('/listings/:id/enquiries', authenticateToken, authorizeRoles('buyer'), async (req, res) => {
  const listingId = Number(req.params.id);
  const { offeredPrice, requestedQuantity, message } = req.body;

  if (!message || !String(message).trim()) {
    return res.status(400).json({ error: 'Enquiry message is required.' });
  }

  try {
    const listingRes = await pool.query(
      `SELECT id, status, moderation_status FROM produce_listings WHERE id = $1`,
      [listingId]
    );
    if (listingRes.rows.length === 0 || listingRes.rows[0].moderation_status === 'removed') {
      return res.status(404).json({ error: 'Produce listing not found.' });
    }

    const result = await pool.query(
      `INSERT INTO buyer_enquiries (listing_id, buyer_id, offered_price, requested_quantity, message)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        listingId,
        req.user.id,
        offeredPrice ? Number(offeredPrice) : null,
        requestedQuantity ? Number(requestedQuantity) : null,
        String(message).trim(),
      ]
    );
    return res.status(201).json({ message: 'Enquiry sent to farmer.', enquiry: result.rows[0] });
  } catch {
    return res.status(500).json({ error: 'Failed to send enquiry.' });
  }
});

router.get('/enquiries', authenticateToken, authorizeRoles('farmer', 'buyer', 'admin'), async (req, res) => {
  try {
    if (req.user.role === 'farmer') {
      const result = await pool.query(
        `SELECT be.id, be.listing_id, be.offered_price, be.requested_quantity, be.message, be.status, be.created_at,
                c.name_en, c.name_ta, pl.unit,
                bp.business_name, bp.contact_person, bp.business_location
         FROM buyer_enquiries be
         JOIN produce_listings pl ON pl.id = be.listing_id
         JOIN crops c ON c.id = pl.crop_id
         LEFT JOIN buyer_profiles bp ON bp.user_id = be.buyer_id
         WHERE pl.farmer_id = $1
         ORDER BY be.created_at DESC`,
        [req.user.id]
      );
      return res.json({ enquiries: result.rows });
    }

    const result = await pool.query(
      `SELECT be.id, be.listing_id, be.offered_price, be.requested_quantity, be.message, be.status, be.created_at,
              c.name_en, c.name_ta, pl.unit, pl.district, fp.full_name AS farmer_name
       FROM buyer_enquiries be
       JOIN produce_listings pl ON pl.id = be.listing_id
       JOIN crops c ON c.id = pl.crop_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = pl.farmer_id
       WHERE be.buyer_id = $1
       ORDER BY be.created_at DESC`,
      [req.user.id]
    );
    return res.json({ enquiries: result.rows });
  } catch {
    return res.status(500).json({ error: 'Failed to load enquiries.' });
  }
});

router.patch('/enquiries/:id/status', authenticateToken, authorizeRoles('farmer'), async (req, res) => {
  const enquiryId = Number(req.params.id);
  const { status } = req.body;
  if (!['accepted', 'declined'].includes(status)) {
    return res.status(400).json({ error: 'Status must be accepted or declined.' });
  }

  try {
    const checkRes = await pool.query(
      `SELECT pl.farmer_id
       FROM buyer_enquiries be
       JOIN produce_listings pl ON pl.id = be.listing_id
       WHERE be.id = $1`,
      [enquiryId]
    );
    if (checkRes.rows.length === 0) {
      return res.status(404).json({ error: 'Enquiry not found.' });
    }
    if (checkRes.rows[0].farmer_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to update this enquiry.' });
    }

    await pool.query(`UPDATE buyer_enquiries SET status = $1 WHERE id = $2`, [status, enquiryId]);
    return res.json({ message: `Enquiry marked as ${status}.` });
  } catch {
    return res.status(500).json({ error: 'Failed to update enquiry status.' });
  }
});

export default router;
