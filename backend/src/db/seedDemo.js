import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { pool } from '../config/db.js';

dotenv.config();

async function seedDemoAccounts() {
  const demoPassword = process.env.DEMO_SEED_PASSWORD;
  if (!demoPassword) {
    console.error('Set DEMO_SEED_PASSWORD in your environment before running seedDemo.js');
    process.exit(1);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const hash = await bcrypt.hash(demoPassword, 10);

    // 1. Sample Farmer Account
    const farmerRes = await client.query(
      `INSERT INTO users (role, mobile_number, email, password_hash, preferred_language, is_verified, is_demo)
       VALUES ('farmer', '9000000001', 'farmer.demo@vayalvetri.local', $1, 'ta', TRUE, TRUE)
       ON CONFLICT (mobile_number) DO UPDATE SET is_demo = TRUE
       RETURNING id`,
      [hash]
    );
    const farmerId = farmerRes.rows[0].id;

    await client.query(
      `INSERT INTO farmer_profiles (user_id, full_name, district, village, preferred_crops)
       VALUES ($1, 'Karthikeyan S (Demo)', 'Thanjavur', 'Orathanadu', 'Paddy, Tomato')
       ON CONFLICT (user_id) DO NOTHING`,
      [farmerId]
    );

    // 2. Sample Buyer Account
    const buyerRes = await client.query(
      `INSERT INTO users (role, mobile_number, email, password_hash, preferred_language, is_verified, is_demo)
       VALUES ('buyer', '9000000002', 'buyer.demo@vayalvetri.local', $1, 'en', TRUE, TRUE)
       ON CONFLICT (mobile_number) DO UPDATE SET is_demo = TRUE
       RETURNING id`,
      [hash]
    );
    const buyerId = buyerRes.rows[0].id;

    await client.query(
      `INSERT INTO buyer_profiles (user_id, business_name, contact_person, business_location, crops_purchased)
       VALUES ($1, 'Cauvery Agro Traders (Demo)', 'Senthil Kumar', 'Erode, Tamil Nadu', 'Tomato, Paddy, Turmeric')
       ON CONFLICT (user_id) DO NOTHING`,
      [buyerId]
    );

    // 3. Sample Admin Account
    await client.query(
      `INSERT INTO users (role, mobile_number, email, password_hash, preferred_language, is_verified, is_demo)
       VALUES ('admin', '9000000009', 'admin.demo@vayalvetri.local', $1, 'en', TRUE, TRUE)
       ON CONFLICT (mobile_number) DO NOTHING`,
      [hash]
    );

    // 4. Sample Produce Listing
    const cropRes = await client.query(
      `SELECT id FROM crops WHERE LOWER(name_en) LIKE 'tomato%' LIMIT 1`
    );
    if (cropRes.rows.length > 0) {
      const cropId = cropRes.rows[0].id;
      const listingRes = await client.query(
        `INSERT INTO produce_listings
           (farmer_id, crop_id, quantity, unit, expected_price, grade, harvest_date, village, district, location, share_contact, status, is_demo)
         VALUES ($1, $2, 500, 'kg', 23.50, 'Grade A', CURRENT_DATE, 'Orathanadu', 'Thanjavur', 'Orathanadu Main Road', TRUE, 'open', TRUE)
         RETURNING id`,
        [farmerId, cropId]
      );
      const listingId = listingRes.rows[0].id;

      await client.query(
        `INSERT INTO buyer_enquiries (listing_id, buyer_id, offered_price, requested_quantity, message)
         VALUES ($1, $2, 23.00, 500, 'Interested in purchasing the full 500 kg lot with farm pickup.')`,
        [listingId, buyerId]
      );
    }

    await client.query('COMMIT');
    console.log('Demo farmer, buyer, admin accounts and sample listing seeded.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seedDemoAccounts();
