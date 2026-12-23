import { pool } from '../config/db.js';

export const uploadModel = {
  async createRecord(payload, db = pool) {
    const {
      uploaderId,
      entityType,
      entityId = null,
      originalName,
      mimeType,
      sizeBytes,
      storageProvider,
      storageKey,
      publicUrl = null,
      checksumSha256,
    } = payload;

    const res = await db.query(
      `INSERT INTO uploaded_files
        (uploader_id, entity_type, entity_id, original_name, mime_type, size_bytes, storage_provider, storage_key, public_url, checksum_sha256)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        uploaderId,
        entityType,
        entityId,
        originalName,
        mimeType,
        sizeBytes,
        storageProvider,
        storageKey,
        publicUrl,
        checksumSha256,
      ]
    );
    return res.rows[0];
  },

  async findById(id, db = pool) {
    const res = await db.query(`SELECT * FROM uploaded_files WHERE id = $1`, [id]);
    return res.rows[0] || null;
  },

  async attachToListing(listingId, fileId, isPrimary = false, db = pool) {
    const res = await db.query(
      `INSERT INTO listing_images (listing_id, file_id, is_primary)
       VALUES ($1, $2, $3)
       ON CONFLICT (listing_id, file_id) DO UPDATE SET is_primary = EXCLUDED.is_primary
       RETURNING *`,
      [listingId, fileId, Boolean(isPrimary)]
    );
    return res.rows[0];
  },
};
