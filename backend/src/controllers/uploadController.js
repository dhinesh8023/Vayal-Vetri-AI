import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs/promises';
import { storageService } from '../services/storageService.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export const uploadController = {
  async uploadFile(req, res) {
    const entityType = req.body.entityType || 'listing';
    const allowedEntities = ['listing', 'crop_scan', 'soil_report', 'profile'];
    if (!allowedEntities.includes(entityType)) {
      throw new AppError(
        `Invalid entityType. Allowed values: ${allowedEntities.join(', ')}`,
        400,
        'VALIDATION_ERROR'
      );
    }

    const record = await storageService.saveUploadedFile({
      file: req.file,
      uploaderId: req.user.id,
      entityType,
      entityId: req.body.entityId || null,
    });

    return sendSuccess(res, {
      status: 201,
      message: 'File uploaded and verified successfully.',
      data: { file: record },
    });
  },

  async getFileRecord(req, res) {
    const file = await storageService.getFileRecord(Number(req.params.id));
    return sendSuccess(res, { data: { file } });
  },

  async serveTempFile(req, res) {
    const { entityType, uploaderId, filename } = req.params;
    const safeFile = path.basename(filename);
    const fullPath = path.join(os.tmpdir(), 'vayalvetri-uploads', entityType, uploaderId, safeFile);

    try {
      await fs.access(fullPath);
      return res.sendFile(fullPath);
    } catch {
      throw new AppError('File not found in temporary storage.', 404, 'FILE_NOT_FOUND');
    }
  },
};
