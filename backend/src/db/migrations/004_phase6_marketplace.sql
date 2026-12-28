-- Phase 6 Farmer-to-Buyer Marketplace Schema Additions
-- Non-destructive migration preserving all Phase 1–5 tables and existing records.

-- 1. Orders (Full Lifecycle + Cancellation & Dispute Handling)
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_code VARCHAR(32) UNIQUE NOT NULL,
  listing_id INTEGER NOT NULL REFERENCES produce_listings(id) ON DELETE RESTRICT,
  enquiry_id INTEGER REFERENCES buyer_enquiries(id) ON DELETE SET NULL,
  farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  quantity NUMERIC(10, 2) NOT NULL CHECK (quantity > 0),
  unit VARCHAR(20) NOT NULL DEFAULT 'kg',
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price > 0),
  total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount > 0),
  payment_method VARCHAR(30) NOT NULL DEFAULT 'upi_direct'
    CHECK (payment_method IN ('cash_on_delivery', 'upi_direct', 'bank_transfer')),
  payment_status VARCHAR(30) NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'awaiting_confirmation', 'paid', 'refunded', 'disputed')),
  delivery_address TEXT,
  delivery_notes TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'pending'
    CHECK (status IN (
      'pending',
      'accepted',
      'processing',
      'ready_for_delivery',
      'delivered',
      'completed',
      'cancelled',
      'disputed'
    )),
  cancellation_reason TEXT,
  dispute_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Order Status History (Immutable lifecycle transition audit trail)
CREATE TABLE IF NOT EXISTS order_status_history (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  previous_status VARCHAR(30),
  new_status VARCHAR(30) NOT NULL,
  changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Price Negotiation Messages (Enquiry-scoped farmer-buyer threads)
CREATE TABLE IF NOT EXISTS negotiation_messages (
  id SERIAL PRIMARY KEY,
  enquiry_id INTEGER NOT NULL REFERENCES buyer_enquiries(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  proposed_price NUMERIC(10, 2) CHECK (proposed_price IS NULL OR proposed_price > 0),
  proposed_quantity NUMERIC(10, 2) CHECK (proposed_quantity IS NULL OR proposed_quantity > 0),
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Payment Records (Cash / UPI / Bank Transfer arrangements)
CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  payer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  payee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  method VARCHAR(30) NOT NULL
    CHECK (method IN ('cash_on_delivery', 'upi_direct', 'bank_transfer')),
  reference_id VARCHAR(120),
  status VARCHAR(30) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'awaiting_confirmation', 'paid', 'refunded', 'disputed')),
  confirmed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  confirmed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Marketplace Reviews (Buyer reviews on completed orders)
CREATE TABLE IF NOT EXISTS marketplace_reviews (
  id SERIAL PRIMARY KEY,
  order_id INTEGER UNIQUE NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  listing_id INTEGER NOT NULL REFERENCES produce_listings(id) ON DELETE CASCADE,
  farmer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  buyer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Complaints & Disputes (Moderated by Admin)
CREATE TABLE IF NOT EXISTS complaints (
  id SERIAL PRIMARY KEY,
  reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
  listing_id INTEGER REFERENCES produce_listings(id) ON DELETE SET NULL,
  category VARCHAR(60) NOT NULL DEFAULT 'quality'
    CHECK (category IN ('quality', 'payment', 'delivery', 'fraud', 'other')),
  description TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'in_review', 'resolved', 'dismissed')),
  resolution_notes TEXT,
  resolved_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Phase 6 Performance Indexes
CREATE INDEX IF NOT EXISTS idx_orders_farmer_status ON orders(farmer_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_status ON orders(buyer_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_listing ON orders(listing_id);
CREATE INDEX IF NOT EXISTS idx_order_history_order ON order_status_history(order_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_negotiation_enquiry ON negotiation_messages(enquiry_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_farmer ON marketplace_reviews(farmer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status, created_at DESC);
