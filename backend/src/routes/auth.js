import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { authenticateToken, getJwtSecret } from '../middleware/auth.js';

const router = Router();

function isValidMobile(mobile) {
  return /^[0-9]{10,15}$/.test(String(mobile || '').trim());
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, preferred_language: user.preferred_language },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

router.post('/register', async (req, res) => {
  const { role, mobileNumber, email, password, preferredLanguage = 'en' } = req.body;

  if (role === 'admin') {
    return res.status(403).json({
      error: 'Administrator accounts cannot be created through public registration.',
    });
  }

  if (role !== 'farmer' && role !== 'buyer') {
    return res.status(400).json({ error: 'Invalid role. Must be farmer or buyer.' });
  }

  if (!isValidMobile(mobileNumber)) {
    return res.status(400).json({ error: 'Please provide a valid 10-15 digit mobile number.' });
  }

  if (!password || String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  if (role === 'buyer' && (!email || !isValidEmail(email))) {
    return res.status(400).json({ error: 'A valid email address is required for buyers.' });
  }

  if (email && !isValidEmail(email)) {
    return res.status(400).json({ error: 'Invalid email address format.' });
  }

  if (role === 'farmer') {
    const { fullName, district, village, preferredCrops } = req.body;
    if (!fullName || !district || !village || !preferredCrops) {
      return res.status(400).json({
        error: 'Full name, district, village, and preferred crops are required for farmers.',
      });
    }
  }

  if (role === 'buyer') {
    const { businessName, contactPerson, businessLocation, cropsPurchased } = req.body;
    if (!businessName || !contactPerson || !businessLocation || !cropsPurchased) {
      return res.status(400).json({
        error: 'Business name, contact person, business location, and crops purchased are required for buyers.',
      });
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

    await client.query('COMMIT');
    const token = signToken(user);

    return res.status(201).json({
      message: 'Registration successful.',
      token,
      user: {
        id: user.id,
        role: user.role,
        mobileNumber: user.mobile_number,
        email: user.email,
        preferredLanguage: user.preferred_language,
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    if (error.code === '23505') {
      return res.status(409).json({
        error: 'An account with this mobile number or email already exists.',
      });
    }
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  } finally {
    client.release();
  }
});

router.post('/login', async (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    return res.status(400).json({ error: 'Mobile number/email and password are required.' });
  }

  try {
    const cleanId = String(identifier).trim().toLowerCase();
    const result = await pool.query(
      `SELECT id, role, mobile_number, email, password_hash, preferred_language, is_suspended
       FROM users
       WHERE mobile_number = $1 OR LOWER(email) = $1
       LIMIT 1`,
      [cleanId]
    );

    const user = result.rows[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    if (user.is_suspended) {
      return res.status(403).json({ error: 'This account has been suspended by an administrator.' });
    }

    const isMatch = await bcrypt.compare(String(password), user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const token = signToken(user);
    return res.json({
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        role: user.role,
        mobileNumber: user.mobile_number,
        email: user.email,
        preferredLanguage: user.preferred_language,
      },
    });
  } catch {
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

router.get('/me', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, role, mobile_number, email, preferred_language, created_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );
    const user = result.rows[0];
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    return res.json({
      user: {
        id: user.id,
        role: user.role,
        mobileNumber: user.mobile_number,
        email: user.email,
        preferredLanguage: user.preferred_language,
      },
    });
  } catch {
    return res.status(500).json({ error: 'Failed to load user profile.' });
  }
});

router.post('/logout', (_req, res) => {
  return res.json({ message: 'Logged out successfully.' });
});

export default router;
