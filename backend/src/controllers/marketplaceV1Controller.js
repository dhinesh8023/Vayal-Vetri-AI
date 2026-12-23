import { pool } from '../config/db.js';
import { marketplaceModel } from '../models/marketplaceModel.js';
import { uploadModel } from '../models/uploadModel.js';
import { notificationService } from '../services/notificationService.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export const marketplaceV1Controller = {
  async listListings(req, res) {
    const viewer = req.user || null;
    const { crop, district, minQty, maxQty, minPrice, maxPrice, mineOnly } = req.query;

    if (mineOnly === 'true' && !viewer) {
      throw new AppError(
        'Authentication required to view your listings.',
        401,
        'UNAUTHORIZED'
      );
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const result = await marketplaceModel.listOpenListings({
      viewerId: viewer?.id || 0,
      isAdmin: viewer?.role === 'admin',
      crop,
      district,
      minQty,
      maxQty,
      minPrice,
      maxPrice,
      mineOnly: mineOnly === 'true',
      page,
      limit,
    });

    return sendSuccess(res, {
      data: { listings: result.listings },
      meta: result.meta,
    });
  },

  async getListing(req, res) {
    const listing = await marketplaceModel.findById(Number(req.params.id), {
      viewerId: req.user?.id || 0,
      isAdmin: req.user?.role === 'admin',
    });
    if (!listing) {
      throw new AppError('Produce listing not found.', 404, 'LISTING_NOT_FOUND');
    }
    return sendSuccess(res, { data: { listing } });
  },

  async createListing(req, res) {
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
      imageFileIds = [],
    } = req.body;

    const inserted = await pool.query(
      `INSERT INTO produce_listings
         (farmer_id, crop_id, quantity, unit, expected_price, grade, harvest_date, village, district, location, share_contact)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        req.user.id,
        Number(cropId),
        Number(quantity),
        String(unit).trim(),
        Number(expectedPrice),
        String(grade).trim(),
        harvestDate || null,
        String(village).trim(),
        String(district).trim(),
        location ? String(location).trim() : null,
        Boolean(shareContact),
      ]
    );
    const listing = inserted.rows[0];

    if (Array.isArray(imageFileIds)) {
      for (let i = 0; i < imageFileIds.length; i += 1) {
        await uploadModel.attachToListing(listing.id, Number(imageFileIds[i]), i === 0);
      }
    }

    return sendSuccess(res, {
      status: 201,
      message: 'Listing created.',
      data: { listing },
    });
  },

  async updateListing(req, res) {
    const listingId = Number(req.params.id);
    const existing = await pool.query(
      `SELECT farmer_id FROM produce_listings WHERE id = $1`,
      [listingId]
    );
    if (existing.rows.length === 0) {
      throw new AppError('Listing not found.', 404, 'LISTING_NOT_FOUND');
    }
    if (existing.rows[0].farmer_id !== req.user.id) {
      throw new AppError('You can only edit your own listings.', 403, 'FORBIDDEN');
    }

    const { quantity, expectedPrice, village, district, location, harvestDate, status, shareContact } =
      req.body;

    const updated = await pool.query(
      `UPDATE produce_listings
       SET quantity = COALESCE($1, quantity),
           expected_price = COALESCE($2, expected_price),
           village = COALESCE($3, village),
           district = COALESCE($4, district),
           location = COALESCE($5, location),
           harvest_date = COALESCE($6, harvest_date),
           status = COALESCE($7, status),
           share_contact = COALESCE($8, share_contact),
           updated_at = NOW()
       WHERE id = $9
       RETURNING *`,
      [
        quantity ?? null,
        expectedPrice ?? null,
        village ?? null,
        district ?? null,
        location ?? null,
        harvestDate || null,
        status ?? null,
        shareContact ?? null,
        listingId,
      ]
    );
    return sendSuccess(res, { message: 'Listing updated.', data: { listing: updated.rows[0] } });
  },

  async deleteListing(req, res) {
    const listingId = Number(req.params.id);
    const existing = await pool.query(
      `SELECT farmer_id FROM produce_listings WHERE id = $1`,
      [listingId]
    );
    if (existing.rows.length === 0) {
      throw new AppError('Listing not found.', 404, 'LISTING_NOT_FOUND');
    }
    if (req.user.role !== 'admin' && existing.rows[0].farmer_id !== req.user.id) {
      throw new AppError('You can only delete your own listings.', 403, 'FORBIDDEN');
    }

    await pool.query(`DELETE FROM produce_listings WHERE id = $1`, [listingId]);
    return sendSuccess(res, { message: 'Listing deleted.', data: { deleted: true } });
  },

  async createEnquiry(req, res) {
    const listingId = Number(req.params.id);
    const { offeredPrice, requestedQuantity, message } = req.body;

    const listingRes = await pool.query(
      `SELECT id, farmer_id, status, moderation_status FROM produce_listings WHERE id = $1`,
      [listingId]
    );
    if (listingRes.rows.length === 0 || listingRes.rows[0].moderation_status === 'removed') {
      throw new AppError('Produce listing not found.', 404, 'LISTING_NOT_FOUND');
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

    // Notify farmer cleanly (best effort)
    notificationService
      .send(listingRes.rows[0].farmer_id, {
        title: 'New Buyer Enquiry',
        message: String(message).trim().slice(0, 140),
        type: 'marketplace',
        metadata: { listingId, enquiryId: result.rows[0].id },
      })
      .catch(() => {});

    return sendSuccess(res, {
      status: 201,
      message: 'Enquiry sent to farmer.',
      data: { enquiry: result.rows[0] },
    });
  },

  async listEnquiries(req, res) {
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
      return sendSuccess(res, { data: { enquiries: result.rows } });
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
    return sendSuccess(res, { data: { enquiries: result.rows } });
  },

  async updateEnquiryStatus(req, res) {
    const enquiryId = Number(req.params.id);
    const { status } = req.body;

    const checkRes = await pool.query(
      `SELECT pl.farmer_id, be.buyer_id
       FROM buyer_enquiries be
       JOIN produce_listings pl ON pl.id = be.listing_id
       WHERE be.id = $1`,
      [enquiryId]
    );
    if (checkRes.rows.length === 0) {
      throw new AppError('Enquiry not found.', 404, 'ENQUIRY_NOT_FOUND');
    }
    if (checkRes.rows[0].farmer_id !== req.user.id) {
      throw new AppError('Not authorized to update this enquiry.', 403, 'FORBIDDEN');
    }

    await pool.query(`UPDATE buyer_enquiries SET status = $1 WHERE id = $2`, [status, enquiryId]);

    notificationService
      .send(checkRes.rows[0].buyer_id, {
        title: `Enquiry ${status}`,
        message: `Farmer marked your produce enquiry #${enquiryId} as ${status}.`,
        type: 'marketplace',
        metadata: { enquiryId, status },
      })
      .catch(() => {});

    return sendSuccess(res, {
      message: `Enquiry marked as ${status}.`,
      data: { id: enquiryId, status },
    });
  },
};
