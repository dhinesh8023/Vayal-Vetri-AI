import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { getJwtSecret } from '../middleware/auth.js';
import { userModel } from '../models/userModel.js';
import { AppError } from '../utils/apiResponse.js';

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function issueAccessToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, preferred_language: user.preferred_language },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export const authService = {
  async createSessionTokens(user, deviceInfo = null, db = pool) {
    const accessToken = issueAccessToken(user);
    const rawRefresh = crypto.randomBytes(40).toString('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    await userModel.saveRefreshToken(
      {
        userId: user.id,
        tokenHash: hashToken(rawRefresh),
        deviceInfo,
        expiresAt,
      },
      db
    );

    return {
      token: accessToken,
      refreshToken: rawRefresh,
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    };
  },

  async login({ identifier, password, deviceInfo }, db = pool) {
    const user = await userModel.findByIdentifier(identifier, db);
    if (!user) {
      throw new AppError('Invalid credentials.', 401, 'INVALID_CREDENTIALS');
    }
    if (user.is_suspended) {
      throw new AppError(
        'This account has been suspended by an administrator.',
        403,
        'ACCOUNT_SUSPENDED'
      );
    }
    const isMatch = await bcrypt.compare(String(password), user.password_hash);
    if (!isMatch) {
      throw new AppError('Invalid credentials.', 401, 'INVALID_CREDENTIALS');
    }

    const tokens = await this.createSessionTokens(user, deviceInfo, db);
    return {
      ...tokens,
      user: {
        id: user.id,
        role: user.role,
        mobileNumber: user.mobile_number,
        email: user.email,
        preferredLanguage: user.preferred_language,
      },
    };
  },

  async refresh({ refreshToken, deviceInfo }, db = pool) {
    if (!refreshToken) {
      throw new AppError('Refresh token is required.', 400, 'VALIDATION_ERROR');
    }
    const tokenHash = hashToken(String(refreshToken));
    const record = await userModel.findValidRefreshToken(tokenHash, db);

    if (!record) {
      throw new AppError('Invalid or expired refresh token.', 401, 'INVALID_REFRESH_TOKEN');
    }
    if (record.is_suspended) {
      throw new AppError('This account has been suspended.', 403, 'ACCOUNT_SUSPENDED');
    }

    // Rotate refresh token
    await userModel.revokeRefreshToken(tokenHash, db);
    const nextTokens = await this.createSessionTokens(
      {
        id: record.user_id,
        role: record.role,
        preferred_language: record.preferred_language,
      },
      deviceInfo,
      db
    );
    return nextTokens;
  },

  async revokeRefreshToken(refreshToken, db = pool) {
    if (!refreshToken) return;
    await userModel.revokeRefreshToken(hashToken(String(refreshToken)), db);
  },
};
