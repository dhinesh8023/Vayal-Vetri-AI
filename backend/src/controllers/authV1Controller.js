import bcrypt from 'bcryptjs';
import { pool } from '../config/db.js';
import { authService } from '../services/authService.js';
import { profileService } from '../services/profileService.js';
import { AppError, sendSuccess } from '../utils/apiResponse.js';

export const authV1Controller = {
  async register(req, res) {
    const { role, mobileNumber, email, password, preferredLanguage = 'en' } = req.body;

    if (role === 'admin') {
      throw new AppError(
        'Administrator accounts cannot be created through public registration.',
        403,
        'FORBIDDEN_ROLE'
      );
    }
    if (role !== 'farmer' && role !== 'buyer') {
      throw new AppError('Invalid role. Must be farmer or buyer.', 400, 'VALIDATION_ERROR');
    }

    if (role === 'farmer') {
      const { fullName, district, village, preferredCrops } = req.body;
      if (!fullName || !district || !village || !preferredCrops) {
        throw new AppError(
          'Full name, district, village, and preferred crops are required for farmers.',
          400,
          'VALIDATION_ERROR'
        );
      }
    }

    if (role === 'buyer') {
      const { businessName, contactPerson, businessLocation, cropsPurchased } = req.body;
      if (!email || !businessName || !contactPerson || !businessLocation || !cropsPurchased) {
        throw new AppError(
          'Email, business name, contact person, business location, and crops purchased are required for buyers.',
          400,
          'VALIDATION_ERROR'
        );
      }
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const passwordHash = await bcrypt.hash(String(password), 10);
      const cleanEmail = email ? String(email).trim().toLowerCase() : null;
      const cleanMobile = String(mobileNumber).trim();
      const lang = preferredLanguage === 'ta' ? 'ta' : 'en';

      const userResult = await client.query(
        `INSERT INTO users (role, mobile_number, email, password_hash, preferred_language)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, role, mobile_number, email, preferred_language, created_at`,
        [role, cleanMobile, cleanEmail, passwordHash, lang]
      );
      const user = userResult.rows[0];

      if (role === 'farmer') {
        const { fullName, district, village, preferredCrops } = req.body;
        await client.query(
          `INSERT INTO farmer_profiles (user_id, full_name, district, village, preferred_crops)
           VALUES ($1, $2, $3, $4, $5)`,
          [user.id, fullName.trim(), district.trim(), village.trim(), String(preferredCrops).trim()]
        );
      } else {
        const { businessName, contactPerson, businessLocation, cropsPurchased } = req.body;
        await client.query(
          `INSERT INTO buyer_profiles (user_id, business_name, contact_person, business_location, crops_purchased)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            user.id,
            businessName.trim(),
            contactPerson.trim(),
            businessLocation.trim(),
            String(cropsPurchased).trim(),
          ]
        );
      }

      const tokens = await authService.createSessionTokens(
        user,
        req.headers['user-agent'] || null,
        client
      );
      await client.query('COMMIT');

      return sendSuccess(res, {
        status: 201,
        message: 'Registration successful.',
        data: {
          ...tokens,
          user: {
            id: user.id,
            role: user.role,
            mobileNumber: user.mobile_number,
            email: user.email,
            preferredLanguage: user.preferred_language,
          },
        },
      });
    } catch (error) {
      await client.query('ROLLBACK');
      if (error.code === '23505') {
        throw new AppError(
          'An account with this mobile number or email already exists.',
          409,
          'CONFLICT'
        );
      }
      throw error;
    } finally {
      client.release();
    }
  },

  async login(req, res) {
    const { identifier, password } = req.body;
    const result = await authService.login({
      identifier,
      password,
      deviceInfo: req.headers['user-agent'] || null,
    });
    return sendSuccess(res, { message: 'Login successful.', data: result });
  },

  async refresh(req, res) {
    const { refreshToken } = req.body;
    const tokens = await authService.refresh({
      refreshToken,
      deviceInfo: req.headers['user-agent'] || null,
    });
    return sendSuccess(res, { message: 'Session refreshed.', data: tokens });
  },

  async logout(req, res) {
    const { refreshToken } = req.body || {};
    await authService.revokeRefreshToken(refreshToken);
    return sendSuccess(res, { message: 'Logged out successfully.', data: { loggedOut: true } });
  },

  async me(req, res) {
    const profile = await profileService.getMyProfile(req.user.id);
    return sendSuccess(res, { data: { user: profile } });
  },
};
