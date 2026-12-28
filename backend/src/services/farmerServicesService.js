import { pool } from '../config/db.js';
import { AppError } from '../utils/apiResponse.js';

export const EXPENSE_CATEGORIES = [
  'seeds',
  'fertilizer',
  'pesticide',
  'labor',
  'irrigation',
  'transport',
  'machinery',
  'packaging',
  'other',
];

export const INCOME_SOURCES = ['harvest_sale', 'marketplace_order', 'subsidy', 'other'];

/**
 * Pure P&L aggregator reusable in tests and server responses.
 */
export function computeProfitLossSummary(expenses = [], incomes = []) {
  let totalExpenses = 0;
  const byCategory = {};
  const byCropExpense = {};

  for (const e of expenses) {
    const amt = Number(e.amount || 0);
    if (!Number.isFinite(amt) || amt < 0) continue;
    totalExpenses += amt;
    const cat = e.category || 'other';
    byCategory[cat] = Number(((byCategory[cat] || 0) + amt).toFixed(2));
    const crop = (e.crop_name || e.cropName || 'General').trim() || 'General';
    byCropExpense[crop] = Number(((byCropExpense[crop] || 0) + amt).toFixed(2));
  }

  let totalIncome = 0;
  const bySource = {};
  const byCropIncome = {};

  for (const i of incomes) {
    const amt = Number(i.amount || 0);
    if (!Number.isFinite(amt) || amt < 0) continue;
    totalIncome += amt;
    const src = i.source_type || i.sourceType || 'harvest_sale';
    bySource[src] = Number(((bySource[src] || 0) + amt).toFixed(2));
    const crop = (i.crop_name || i.cropName || 'General').trim() || 'General';
    byCropIncome[crop] = Number(((byCropIncome[crop] || 0) + amt).toFixed(2));
  }

  totalExpenses = Number(totalExpenses.toFixed(2));
  totalIncome = Number(totalIncome.toFixed(2));
  const netProfit = Number((totalIncome - totalExpenses).toFixed(2));
  const profitMarginPct =
    totalIncome > 0 ? Number(((netProfit / totalIncome) * 100).toFixed(1)) : 0;

  const cropSet = new Set([...Object.keys(byCropExpense), ...Object.keys(byCropIncome)]);
  const byCrop = Array.from(cropSet).map((crop) => {
    const inc = byCropIncome[crop] || 0;
    const exp = byCropExpense[crop] || 0;
    return {
      crop,
      income: inc,
      expense: exp,
      netProfit: Number((inc - exp).toFixed(2)),
    };
  });

  return {
    totalIncome,
    totalExpenses,
    netProfit,
    profitMarginPct,
    status: netProfit > 0 ? 'profit' : netProfit < 0 ? 'loss' : 'breakeven',
    byCategory,
    bySource,
    byCrop,
  };
}

/**
 * Pure conflict-detection helper for offline-to-server synchronization.
 * Returns true if the incoming client timestamp is strictly older than the server timestamp.
 */
export function hasSyncConflict(serverUpdatedAt, clientUpdatedAt) {
  if (!serverUpdatedAt || !clientUpdatedAt) return false;
  const serverMs = new Date(serverUpdatedAt).getTime();
  const clientMs = new Date(clientUpdatedAt).getTime();
  if (!Number.isFinite(serverMs) || !Number.isFinite(clientMs)) return false;
  return clientMs < serverMs;
}

export async function listExpenses(farmerId, { from, to, db = pool } = {}) {
  const params = [farmerId];
  const where = ['farmer_id = $1'];
  if (from) {
    params.push(from);
    where.push(`expense_date >= $${params.length}`);
  }
  if (to) {
    params.push(to);
    where.push(`expense_date <= $${params.length}`);
  }
  const { rows } = await db.query(
    `SELECT * FROM farmer_expense_ledger
     WHERE ${where.join(' AND ')}
     ORDER BY expense_date DESC, id DESC`,
    params
  );
  return rows;
}

export async function createExpense(farmerId, payload, db = pool) {
  const amount = Number(payload.amount);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new AppError('Expense amount must be a non-negative number.', 400, 'VALIDATION_ERROR');
  }
  const category = EXPENSE_CATEGORIES.includes(payload.category) ? payload.category : 'other';
  const clientUpdatedAt = payload.clientUpdatedAt || new Date().toISOString();

  const { rows } = await db.query(
    `INSERT INTO farmer_expense_ledger
      (farmer_id, farm_id, client_id, category, crop_name, amount, expense_date, notes, client_updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7::date, CURRENT_DATE), $8, $9)
     ON CONFLICT (farmer_id, client_id) DO UPDATE SET
       farm_id = EXCLUDED.farm_id,
       category = EXCLUDED.category,
       crop_name = EXCLUDED.crop_name,
       amount = EXCLUDED.amount,
       expense_date = EXCLUDED.expense_date,
       notes = EXCLUDED.notes,
       client_updated_at = EXCLUDED.client_updated_at,
       updated_at = NOW()
     RETURNING *`,
    [
      farmerId,
      payload.farmId || null,
      payload.clientId || null,
      category,
      payload.cropName ? String(payload.cropName).trim() : null,
      amount,
      payload.expenseDate || null,
      payload.notes ? String(payload.notes).trim() : null,
      clientUpdatedAt,
    ]
  );
  return rows[0];
}

export async function deleteExpense(farmerId, expenseId, db = pool) {
  const { rowCount } = await db.query(
    `DELETE FROM farmer_expense_ledger WHERE id = $1 AND farmer_id = $2`,
    [expenseId, farmerId]
  );
  if (!rowCount) throw new AppError('Expense record not found.', 404, 'NOT_FOUND');
  return { deleted: true, id: Number(expenseId) };
}

export async function listHarvests(farmerId, db = pool) {
  const { rows } = await db.query(
    `SELECT * FROM harvest_records
     WHERE farmer_id = $1
     ORDER BY harvest_date DESC, id DESC`,
    [farmerId]
  );
  return rows;
}

export async function createHarvest(farmerId, payload, db = pool) {
  const qty = Number(payload.quantityKg);
  if (!payload.cropName || !Number.isFinite(qty) || qty <= 0) {
    throw new AppError('cropName and positive quantityKg are required.', 400, 'VALIDATION_ERROR');
  }
  const unitPrice =
    payload.unitPricePerKg !== undefined && payload.unitPricePerKg !== ''
      ? Number(payload.unitPricePerKg)
      : null;
  const computedTotal =
    payload.totalIncome !== undefined && payload.totalIncome !== ''
      ? Number(payload.totalIncome)
      : unitPrice !== null && Number.isFinite(unitPrice)
        ? Number((qty * unitPrice).toFixed(2))
        : null;

  const { rows } = await db.query(
    `INSERT INTO harvest_records
      (farmer_id, farm_id, farm_crop_id, client_id, crop_name, harvest_date, quantity_kg, quality_grade, market_name, unit_price_per_kg, total_income, notes, client_updated_at)
     VALUES ($1, $2, $3, $4, $5, COALESCE($6::date, CURRENT_DATE), $7, $8, $9, $10, $11, $12, $13)
     ON CONFLICT (farmer_id, client_id) DO UPDATE SET
       crop_name = EXCLUDED.crop_name,
       harvest_date = EXCLUDED.harvest_date,
       quantity_kg = EXCLUDED.quantity_kg,
       quality_grade = EXCLUDED.quality_grade,
       market_name = EXCLUDED.market_name,
       unit_price_per_kg = EXCLUDED.unit_price_per_kg,
       total_income = EXCLUDED.total_income,
       notes = EXCLUDED.notes,
       client_updated_at = EXCLUDED.client_updated_at,
       updated_at = NOW()
     RETURNING *`,
    [
      farmerId,
      payload.farmId || null,
      payload.farmCropId || null,
      payload.clientId || null,
      String(payload.cropName).trim(),
      payload.harvestDate || null,
      qty,
      payload.qualityGrade ? String(payload.qualityGrade).trim() : 'Standard',
      payload.marketName ? String(payload.marketName).trim() : null,
      unitPrice,
      computedTotal,
      payload.notes ? String(payload.notes).trim() : null,
      payload.clientUpdatedAt || new Date().toISOString(),
    ]
  );

  const harvest = rows[0];

  // Auto-record linked income when total_income is provided on a brand-new harvest
  if (computedTotal !== null && computedTotal > 0 && payload.recordIncome !== false) {
    const incomeClientId = payload.clientId ? `harvest-${payload.clientId}` : null;
    await db.query(
      `INSERT INTO farmer_income_entries
        (farmer_id, farm_id, harvest_id, client_id, crop_name, source_type, amount, entry_date, buyer_or_market, notes)
       VALUES ($1, $2, $3, $4, $5, 'harvest_sale', $6, COALESCE($7::date, CURRENT_DATE), $8, $9)
       ON CONFLICT (farmer_id, client_id) DO NOTHING`,
      [
        farmerId,
        payload.farmId || null,
        harvest.id,
        incomeClientId,
        harvest.crop_name,
        computedTotal,
        payload.harvestDate || null,
        harvest.market_name,
        `Auto-linked from harvest #${harvest.id}`,
      ]
    );
  }

  return harvest;
}

export async function deleteHarvest(farmerId, harvestId, db = pool) {
  const { rowCount } = await db.query(
    `DELETE FROM harvest_records WHERE id = $1 AND farmer_id = $2`,
    [harvestId, farmerId]
  );
  if (!rowCount) throw new AppError('Harvest record not found.', 404, 'NOT_FOUND');
  return { deleted: true, id: Number(harvestId) };
}

export async function listIncomes(farmerId, { from, to, db = pool } = {}) {
  const params = [farmerId];
  const where = ['farmer_id = $1'];
  if (from) {
    params.push(from);
    where.push(`entry_date >= $${params.length}`);
  }
  if (to) {
    params.push(to);
    where.push(`entry_date <= $${params.length}`);
  }
  const { rows } = await db.query(
    `SELECT * FROM farmer_income_entries
     WHERE ${where.join(' AND ')}
     ORDER BY entry_date DESC, id DESC`,
    params
  );
  return rows;
}

export async function createIncome(farmerId, payload, db = pool) {
  const amount = Number(payload.amount);
  if (!Number.isFinite(amount) || amount < 0) {
    throw new AppError('Income amount must be a non-negative number.', 400, 'VALIDATION_ERROR');
  }
  const sourceType = INCOME_SOURCES.includes(payload.sourceType)
    ? payload.sourceType
    : 'harvest_sale';

  const { rows } = await db.query(
    `INSERT INTO farmer_income_entries
      (farmer_id, farm_id, harvest_id, client_id, crop_name, source_type, amount, entry_date, buyer_or_market, notes, client_updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8::date, CURRENT_DATE), $9, $10, $11)
     ON CONFLICT (farmer_id, client_id) DO UPDATE SET
       crop_name = EXCLUDED.crop_name,
       source_type = EXCLUDED.source_type,
       amount = EXCLUDED.amount,
       entry_date = EXCLUDED.entry_date,
       buyer_or_market = EXCLUDED.buyer_or_market,
       notes = EXCLUDED.notes,
       client_updated_at = EXCLUDED.client_updated_at,
       updated_at = NOW()
     RETURNING *`,
    [
      farmerId,
      payload.farmId || null,
      payload.harvestId || null,
      payload.clientId || null,
      payload.cropName ? String(payload.cropName).trim() : null,
      sourceType,
      amount,
      payload.entryDate || null,
      payload.buyerOrMarket ? String(payload.buyerOrMarket).trim() : null,
      payload.notes ? String(payload.notes).trim() : null,
      payload.clientUpdatedAt || new Date().toISOString(),
    ]
  );
  return rows[0];
}

export async function deleteIncome(farmerId, incomeId, db = pool) {
  const { rowCount } = await db.query(
    `DELETE FROM farmer_income_entries WHERE id = $1 AND farmer_id = $2`,
    [incomeId, farmerId]
  );
  if (!rowCount) throw new AppError('Income record not found.', 404, 'NOT_FOUND');
  return { deleted: true, id: Number(incomeId) };
}

export async function getProfitLossReport(farmerId, { from, to, db = pool } = {}) {
  const [expenses, incomes] = await Promise.all([
    listExpenses(farmerId, { from, to, db }),
    listIncomes(farmerId, { from, to, db }),
  ]);
  return {
    period: { from: from || null, to: to || null },
    counts: { expenses: expenses.length, incomes: incomes.length },
    ...computeProfitLossSummary(expenses, incomes),
  };
}

/**
 * Conflict-safe offline batch sync using client_id idempotency and updated_at checks.
 */
export async function syncOfflineChanges(farmerId, payload = {}, db = pool) {
  const applied = { expenses: 0, harvests: 0, incomes: 0 };
  const conflicts = [];

  for (const exp of payload.expenses || []) {
    if (exp.clientId) {
      const existing = await db.query(
        `SELECT id, updated_at, amount, category FROM farmer_expense_ledger
         WHERE farmer_id = $1 AND client_id = $2`,
        [farmerId, exp.clientId]
      );
      if (existing.rows[0] && hasSyncConflict(existing.rows[0].updated_at, exp.clientUpdatedAt)) {
        conflicts.push({ entity: 'expense', clientId: exp.clientId, serverRecord: existing.rows[0] });
        continue;
      }
    }
    await createExpense(farmerId, exp, db);
    applied.expenses += 1;
  }

  for (const harv of payload.harvests || []) {
    if (harv.clientId) {
      const existing = await db.query(
        `SELECT id, updated_at, quantity_kg, crop_name FROM harvest_records
         WHERE farmer_id = $1 AND client_id = $2`,
        [farmerId, harv.clientId]
      );
      if (existing.rows[0] && hasSyncConflict(existing.rows[0].updated_at, harv.clientUpdatedAt)) {
        conflicts.push({ entity: 'harvest', clientId: harv.clientId, serverRecord: existing.rows[0] });
        continue;
      }
    }
    await createHarvest(farmerId, harv, db);
    applied.harvests += 1;
  }

  for (const inc of payload.incomes || []) {
    if (inc.clientId) {
      const existing = await db.query(
        `SELECT id, updated_at, amount, source_type FROM farmer_income_entries
         WHERE farmer_id = $1 AND client_id = $2`,
        [farmerId, inc.clientId]
      );
      if (existing.rows[0] && hasSyncConflict(existing.rows[0].updated_at, inc.clientUpdatedAt)) {
        conflicts.push({ entity: 'income', clientId: inc.clientId, serverRecord: existing.rows[0] });
        continue;
      }
    }
    await createIncome(farmerId, inc, db);
    applied.incomes += 1;
  }

  const [expenses, harvests, incomes] = await Promise.all([
    listExpenses(farmerId, { db }),
    listHarvests(farmerId, { db }),
    listIncomes(farmerId, { db }),
  ]);

  return {
    syncedAt: new Date().toISOString(),
    applied,
    conflicts,
    snapshot: {
      expenses,
      harvests,
      incomes,
      profitLoss: computeProfitLossSummary(expenses, incomes),
    },
  };
}

export async function getNotificationPreferences(userId, db = pool) {
  const { rows } = await db.query(
    `SELECT * FROM notification_preferences WHERE user_id = $1`,
    [userId]
  );
  const fcmConfigured = Boolean(process.env.FIREBASE_SERVER_KEY || process.env.FCM_SERVICE_ACCOUNT);
  if (rows[0]) {
    return { ...rows[0], pushProvider: fcmConfigured ? 'firebase_fcm' : 'in_app_and_web_push_ready' };
  }
  return {
    user_id: userId,
    weather_alerts: true,
    price_alerts: true,
    order_updates: true,
    expert_replies: true,
    push_enabled: false,
    preferred_language: 'en',
    fcm_token: null,
    pushProvider: fcmConfigured ? 'firebase_fcm' : 'in_app_and_web_push_ready',
  };
}

export async function updateNotificationPreferences(userId, payload, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO notification_preferences
      (user_id, weather_alerts, price_alerts, order_updates, expert_replies, push_enabled, preferred_language, fcm_token, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       weather_alerts = COALESCE($2, notification_preferences.weather_alerts),
       price_alerts = COALESCE($3, notification_preferences.price_alerts),
       order_updates = COALESCE($4, notification_preferences.order_updates),
       expert_replies = COALESCE($5, notification_preferences.expert_replies),
       push_enabled = COALESCE($6, notification_preferences.push_enabled),
       preferred_language = COALESCE($7, notification_preferences.preferred_language),
       fcm_token = COALESCE($8, notification_preferences.fcm_token),
       updated_at = NOW()
     RETURNING *`,
    [
      userId,
      typeof payload.weatherAlerts === 'boolean' ? payload.weatherAlerts : true,
      typeof payload.priceAlerts === 'boolean' ? payload.priceAlerts : true,
      typeof payload.orderUpdates === 'boolean' ? payload.orderUpdates : true,
      typeof payload.expertReplies === 'boolean' ? payload.expertReplies : true,
      typeof payload.pushEnabled === 'boolean' ? payload.pushEnabled : false,
      payload.preferredLanguage === 'ta' ? 'ta' : 'en',
      payload.fcmToken || null,
    ]
  );
  const fcmConfigured = Boolean(process.env.FIREBASE_SERVER_KEY || process.env.FCM_SERVICE_ACCOUNT);
  return { ...rows[0], pushProvider: fcmConfigured ? 'firebase_fcm' : 'in_app_and_web_push_ready' };
}

export async function listGovernmentSchemes({ category, level, db = pool } = {}) {
  const params = [];
  const where = ['is_active = TRUE'];
  if (category) {
    params.push(category);
    where.push(`category = $${params.length}`);
  }
  if (level) {
    params.push(level);
    where.push(`level = $${params.length}`);
  }
  const { rows } = await db.query(
    `SELECT * FROM government_schemes WHERE ${where.join(' AND ')} ORDER BY level DESC, name_en ASC`,
    params
  );
  return rows;
}

export async function createConsultation(farmerId, payload, db = pool) {
  if (!payload.cropName || !payload.topic || !payload.question) {
    throw new AppError('cropName, topic, and question are required.', 400, 'VALIDATION_ERROR');
  }
  const urgency = ['low', 'normal', 'high'].includes(payload.urgency) ? payload.urgency : 'normal';
  const { rows } = await db.query(
    `INSERT INTO expert_consultations (farmer_id, crop_name, topic, question, urgency)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      farmerId,
      String(payload.cropName).trim(),
      String(payload.topic).trim(),
      String(payload.question).trim(),
      urgency,
    ]
  );
  return rows[0];
}

export async function listConsultations(user, db = pool) {
  if (user.role === 'admin') {
    const { rows } = await db.query(
      `SELECT c.*, fp.full_name AS farmer_name, u.mobile_number AS farmer_mobile
       FROM expert_consultations c
       JOIN users u ON u.id = c.farmer_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = c.farmer_id
       ORDER BY c.created_at DESC`
    );
    return rows;
  }
  const { rows } = await db.query(
    `SELECT * FROM expert_consultations WHERE farmer_id = $1 ORDER BY created_at DESC`,
    [user.id]
  );
  return rows;
}

export async function respondConsultation(adminId, consultationId, responseText, db = pool) {
  if (!responseText || !String(responseText).trim()) {
    throw new AppError('Expert response text is required.', 400, 'VALIDATION_ERROR');
  }
  const { rows } = await db.query(
    `UPDATE expert_consultations
     SET expert_response = $1, responded_by = $2, responded_at = NOW(), status = 'answered', updated_at = NOW()
     WHERE id = $3
     RETURNING *`,
    [String(responseText).trim(), adminId, consultationId]
  );
  if (!rows[0]) throw new AppError('Consultation not found.', 404, 'NOT_FOUND');
  return rows[0];
}

export async function getAdminAnalytics(db = pool) {
  const safeCount = async (sql) => {
    try {
      const { rows } = await db.query(sql);
      return Number(rows[0]?.count || 0);
    } catch {
      return 0;
    }
  };

  const [
    totalUsers,
    farmers,
    buyers,
    admins,
    activeListings,
    totalOrders,
    completedOrders,
    assistantConversations,
    diseaseScans,
    soilReports,
    openConsultations,
    totalFarms,
  ] = await Promise.all([
    safeCount(`SELECT COUNT(*) AS count FROM users`),
    safeCount(`SELECT COUNT(*) AS count FROM users WHERE role = 'farmer'`),
    safeCount(`SELECT COUNT(*) AS count FROM users WHERE role = 'buyer'`),
    safeCount(`SELECT COUNT(*) AS count FROM users WHERE role = 'admin'`),
    safeCount(`SELECT COUNT(*) AS count FROM produce_listings WHERE status = 'active'`),
    safeCount(`SELECT COUNT(*) AS count FROM marketplace_orders`),
    safeCount(`SELECT COUNT(*) AS count FROM marketplace_orders WHERE status = 'completed'`),
    safeCount(`SELECT COUNT(*) AS count FROM assistant_conversations`),
    safeCount(`SELECT COUNT(*) AS count FROM disease_reports`),
    safeCount(`SELECT COUNT(*) AS count FROM soil_reports`),
    safeCount(`SELECT COUNT(*) AS count FROM expert_consultations WHERE status = 'open'`),
    safeCount(`SELECT COUNT(*) AS count FROM farms`),
  ]);

  let orderValue = 0;
  try {
    const rev = await db.query(
      `SELECT COALESCE(SUM(total_amount), 0) AS total FROM marketplace_orders WHERE status NOT IN ('cancelled')`
    );
    orderValue = Number(rev.rows[0]?.total || 0);
  } catch {
    orderValue = 0;
  }

  return {
    generatedAt: new Date().toISOString(),
    users: { total: totalUsers, farmers, buyers, admins },
    marketplace: {
      activeListings,
      totalOrders,
      completedOrders,
      totalOrderValueInr: Number(orderValue.toFixed(2)),
    },
    farming: { totalFarms, openConsultations },
    aiUsage: {
      assistantConversations,
      diseaseScans,
      soilReports,
      totalInteractions: assistantConversations + diseaseScans + soilReports,
    },
  };
}
