import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { pool } from '../config/db.js';
import { verifyFileSignature } from '../middleware/upload.js';
import { uploadModel } from '../models/uploadModel.js';
import { AppError } from '../utils/apiResponse.js';

const EXTENSION_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

export const storageService = {
  async saveUploadedFile({ file, uploaderId, entityType, entityId = null }, db = pool) {
    if (!file || !file.buffer) {
      throw new AppError('No file uploaded.', 400, 'VALIDATION_ERROR');
    }

    if (!verifyFileSignature(file.buffer, file.mimetype)) {
      throw new AppError(
        'File contents do not match the declared file format.',
        400,
        'INVALID_FILE_SIGNATURE'
      );
    }

    const checksumSha256 = crypto.createHash('sha256').update(file.buffer).digest('hex');
    const ext = EXTENSION_BY_MIME[file.mimetype] || '';
    const storageKey = `${entityType}/${uploaderId}/${crypto.randomUUID()}${ext}`;

    // Write staged object safely under OS temp directory (Vercel Blob/S3 hook can swap here in Phase 6/9)
    const uploadDir = path.join(os.tmpdir(), 'vayalvetri-uploads', entityType, String(uploaderId));
    await fs.mkdir(uploadDir, { recursive: true });
    const filePath = path.join(uploadDir, `${path.basename(storageKey)}`);
    await fs.writeFile(filePath, file.buffer);

    const record = await uploadModel.createRecord(
      {
        uploaderId,
        entityType,
        entityId: entityId ? Number(entityId) : null,
        originalName: path.basename(file.originalname).slice(0, 200),
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storageProvider: 'local_tmp',
        storageKey,
        publicUrl: `/api/v1/uploads/file/${storageKey}`,
        checksumSha256,
      },
      db
    );

    return record;
  },

  async getFileRecord(fileId, db = pool) {
    const file = await uploadModel.findById(fileId, db);
    if (!file) {
      throw new AppError('Uploaded file record not found.', 404, 'FILE_NOT_FOUND');
    }
    return file;
  },
};
