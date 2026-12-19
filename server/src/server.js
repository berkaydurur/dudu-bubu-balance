import http from 'node:http';
import { pool, initDatabase, withTransaction } from './db.js';
import { getTcmbInterestRates } from './ratesService.js';
import { isVisionConfigured, parseStatementImagesWithGemini } from './visionOcrService.js';
import {
  checkAuthRateLimit,
  clearAuthRateLimit,
  createSession,
  deleteSession,
  generatePairCode,
  getSessionFromRequest,
  hashPassword,
  mapPublicUser,
  verifyPassword,
} from './authService.js';

const PORT = Number(process.env.PORT || 3001);
const DEFAULT_PAIR_CODE = 'BUBU-7429';

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-pair-code',
  });
  res.end(JSON.stringify(payload));
}

function readBody(req, maxBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > maxBytes) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function addMonthsToISODate(isoDate, monthsToAdd) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m - 1) + monthsToAdd, d || 1);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function mapCoupleRow(row) {
  return {
    id: row.id,
    partner1: {
      id: 'dudu',
      name: row.partner1_name,
      avatarMood: 'happy',
      color: '#5C4033',
      themeColor: '#8D6E63',
    },
    partner2: {
      id: 'bubu',
      name: row.partner2_name,
      avatarMood: 'love',
      color: '#DB2777',
      themeColor: '#EC4899',
    },
    coupleSince: row.couple_since instanceof Date
      ? row.couple_since.toISOString().split('T')[0]
      : String(row.couple_since).slice(0, 10),
    pairCode: row.pair_code,
    currency: row.currency,
    isSynced: true,
    lastSyncedAt: 'PostgreSQL ile senkronize',
    monthlyBudget: Number(row.monthly_budget),
    salaryDay: Number(row.salary_day || 1),
  };
}

function mapCardRow(row) {
  const totalLimit = Number(row.total_limit);
  const currentDebt = Number(row.current_debt);
  return {
    id: row.id,
    bank: row.bank,
    bankName: row.bank_name,
    cardName: row.card_name,
    cardType: row.card_type,
    owner: row.owner,
    cardNumberLast4: row.card_number_last4,
    totalLimit,
    currentDebt,
    availableLimit: Math.max(0, totalLimit - currentDebt),
    statementDay: row.statement_day,
    dueDay: row.due_day,
    interestRateMonthly: Number(row.interest_rate_monthly),
    minimumPaymentRate: Number(row.minimum_payment_rate),
    color: row.color,
    accentColor: row.accent_color,
  };
}

function mapTransactionRow(row) {
  return {
    id: row.id,
    title: row.title,
    amount: Number(row.amount),
    type: row.type,
    category: row.category,
    categoryLabel: row.category_label,
    paidBy: row.paid_by,
    split: {
      type: row.split_type,
      duduAmount: Number(row.dudu_amount),
      bubuAmount: Number(row.bubu_amount),
    },
    cardId: row.card_id || undefined,
    date: row.tx_date instanceof Date
      ? row.tx_date.toISOString().split('T')[0]
      : String(row.tx_date).slice(0, 10),
    note: row.note || undefined,
    isRecurring: row.is_recurring,
    isInterestOrFee: row.is_interest_or_fee,
    interestDetails: row.interest_details || undefined,
    installmentCount: row.installment_count || 1,
    installmentIndex: row.installment_index || 1,
    installmentGroupId: row.installment_group_id || undefined,
    tags: Array.isArray(row.tags) ? row.tags : [],
  };
}

function mapGoalRow(row, historyRows) {
  return {
    id: row.id,
    title: row.title,
    targetAmount: Number(row.target_amount),
    currentAmount: Number(row.current_amount),
    monthlyTarget: Number(row.monthly_target),
    targetDate: row.target_date,
    category: row.category,
    icon: row.icon,
    duduContribution: Number(row.dudu_contribution),
    bubuContribution: Number(row.bubu_contribution),
    history: historyRows
      .filter((h) => h.goal_id === row.id)
      .map((h) => ({
        id: h.id,
        date: h.entry_date instanceof Date
          ? h.entry_date.toISOString().split('T')[0]
          : String(h.entry_date).slice(0, 10),
        amount: Number(h.amount),
        by: h.by_partner,
        note: h.note || undefined,
      })),
  };
}

function mapCategoryBudgetRow(row) {
  return {
    id: row.id,
    category: row.category,
    monthlyLimit: Number(row.monthly_limit),
  };
}

function mapSettlementRow(row) {
  return {
    id: row.id,
    amount: Number(row.amount),
    fromPartner: row.from_partner,
    toPartner: row.to_partner,
    settledAt: row.settled_at instanceof Date
      ? row.settled_at.toISOString().split('T')[0]
      : String(row.settled_at).slice(0, 10),
    note: row.note || undefined,
  };
}

function mapOverdraftRow(row) {
  const totalLimit = Number(row.total_limit);
  const usedAmount = Number(row.used_amount);
  return {
    id: row.id,
    bankName: row.bank_name,
    accountName: row.account_name,
    owner: row.owner,
    totalLimit,
    usedAmount,
    availableLimit: Math.max(0, totalLimit - usedAmount),
    interestRateMonthly: Number(row.interest_rate_monthly),
    note: row.note || undefined,
  };
}

function mapLoanRow(row) {
  const monthlyPayment = Number(row.monthly_payment);
  const totalInstallments = Number(row.total_installments || 12);
  const paidInstallments = Number(row.paid_installments || 0);
  const remainingInstallments = Math.max(0, totalInstallments - paidInstallments);
  return {
    id: row.id,
    bankName: row.bank_name,
    loanName: row.loan_name,
    loanType: row.loan_type,
    owner: row.owner,
    principalAmount: Number(row.principal_amount),
    monthlyPayment,
    totalInstallments,
    paidInstallments,
    remainingInstallments,
    remainingTotal: remainingInstallments * monthlyPayment,
    interestRateMonthly: Number(row.interest_rate_monthly),
    dueDay: Number(row.due_day || 15),
    startDate: row.start_date instanceof Date
      ? row.start_date.toISOString().split('T')[0]
      : String(row.start_date).slice(0, 10),
    note: row.note || undefined,
  };
}

async function getOrCreateCouple(pairCodeRaw) {
  const pairCode = (pairCodeRaw || DEFAULT_PAIR_CODE).trim().toUpperCase();
  const existing = await pool.query('SELECT * FROM couples WHERE pair_code = $1', [pairCode]);
  if (existing.rows.length > 0) {
    return existing.rows[0];
  }
  const id = `couple-${Date.now()}`;
  const inserted = await pool.query(
    `INSERT INTO couples (id, pair_code, partner1_name, partner2_name)
     VALUES ($1, $2, 'Berkay', 'Sultan')
     RETURNING *`,
    [id, pairCode]
  );
  return inserted.rows[0];
}

async function insertSingleTransactionRow(client, coupleId, tx, skipCardUpdate = false) {
  await client.query(
    `INSERT INTO transactions (
      id, couple_id, title, amount, type, category, category_label,
      paid_by, split_type, dudu_amount, bubu_amount, card_id,
      tx_date, note, is_recurring, is_interest_or_fee, interest_details,
      installment_count, installment_index, installment_group_id, tags
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)`,
    [
      tx.id,
      coupleId,
      tx.title,
      tx.amount,
      tx.type,
      tx.category,
      tx.categoryLabel || tx.category,
      tx.paidBy,
      tx.split?.type || 'equal',
      tx.split?.duduAmount ?? 0,
      tx.split?.bubuAmount ?? 0,
      tx.cardId || null,
      tx.date,
      tx.note || null,
      Boolean(tx.isRecurring),
      Boolean(tx.isInterestOrFee),
      tx.interestDetails ? JSON.stringify(tx.interestDetails) : null,
      tx.installmentCount || 1,
      tx.installmentIndex || 1,
      tx.installmentGroupId || null,
      Array.isArray(tx.tags) ? tx.tags : [],
    ]
  );

  if (!skipCardUpdate && tx.cardId && (tx.type === 'expense' || tx.type === 'interest_fee')) {
    await client.query(
      `UPDATE cards
       SET current_debt = current_debt + $1
       WHERE id = $2 AND couple_id = $3`,
      [tx.amount, tx.cardId, coupleId]
    );
  }
}

async function insertTransactionWithInstallments(client, coupleId, tx) {
  const count = Math.max(1, Math.min(24, Number(tx.installmentCount || 1)));

  if (count === 1) {
    await insertSingleTransactionRow(client, coupleId, tx, false);
    return;
  }

  // Split into monthly installments; full debt hits the card immediately
  const groupId = tx.installmentGroupId || `inst-${Date.now()}`;
  const perAmount = Number((tx.amount / count).toFixed(2));
  const perDudu = Number(((tx.split?.duduAmount ?? 0) / count).toFixed(2));
  const perBubu = Number(((tx.split?.bubuAmount ?? 0) / count).toFixed(2));

  for (let i = 0; i < count; i++) {
    const instTx = {
      ...tx,
      id: `${tx.id}-p${i + 1}`,
      amount: perAmount,
      split: {
        type: tx.split?.type || 'equal',
        duduAmount: perDudu,
        bubuAmount: perBubu,
      },
      date: addMonthsToISODate(tx.date, i),
      installmentCount: count,
      installmentIndex: i + 1,
      installmentGroupId: groupId,
    };
    await insertSingleTransactionRow(client, coupleId, instTx, true);
  }

  if (tx.cardId && (tx.type === 'expense' || tx.type === 'interest_fee')) {
    await client.query(
      `UPDATE cards
       SET current_debt = current_debt + $1
       WHERE id = $2 AND couple_id = $3`,
      [tx.amount, tx.cardId, coupleId]
    );
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 204, {});
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const pairCode = req.headers['x-pair-code'];

  try {
    if (req.method === 'GET' && pathname === '/health') {
      await pool.query('SELECT 1');
      return sendJson(res, 200, { ok: true, db: 'postgresql' });
    }

    if (req.method === 'GET' && pathname === '/api/rates') {
      const forceRefresh = url.searchParams.get('refresh') === '1';
      const rates = await getTcmbInterestRates({ forceRefresh });
      return sendJson(res, 200, rates);
    }

    const clientIp =
      (req.headers['x-forwarded-for'] || '').toString().split(',')[0].trim() ||
      req.socket?.remoteAddress ||
      'unknown';

    // --- Authentication Endpoints ---
    if (req.method === 'POST' && pathname === '/api/auth/register') {
      if (!checkAuthRateLimit(clientIp)) {
        return sendJson(res, 429, { error: 'Çok fazla deneme. Lütfen biraz bekleyin.' });
      }
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const displayName = String(body.displayName || '').trim();
      const requestedPartner = body.partnerId === 'bubu' ? 'bubu' : 'dudu';
      const requestedPairCode = String(body.pairCode || '').trim().toUpperCase();

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return sendJson(res, 400, { error: 'Geçerli bir e-posta adresi girin.' });
      }
      if (password.length < 6) {
        return sendJson(res, 400, { error: 'Şifre en az 6 karakter olmalıdır.' });
      }
      if (!displayName || displayName.length < 2) {
        return sendJson(res, 400, { error: 'Adınızı girin (en az 2 karakter).' });
      }

      const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
      if (existingUser.rows.length > 0) {
        return sendJson(res, 409, { error: 'Bu e-posta adresi zaten kayıtlı.' });
      }

      const passwordHash = hashPassword(password);
      const userId = `usr-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      const result = await withTransaction(async (client) => {
        let coupleRow;
        if (requestedPairCode) {
          const found = await client.query('SELECT * FROM couples WHERE pair_code = $1', [
            requestedPairCode,
          ]);
          if (found.rows.length === 0) {
            throw new Error('PAIR_CODE_NOT_FOUND');
          }
          coupleRow = found.rows[0];
        } else {
          const newCoupleId = `couple-${Date.now()}`;
          const newPairCode = generatePairCode();
          const p1Name = requestedPartner === 'dudu' ? displayName : 'Partner 1';
          const p2Name = requestedPartner === 'bubu' ? displayName : 'Partner 2';
          const inserted = await client.query(
            `INSERT INTO couples (id, pair_code, partner1_name, partner2_name)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [newCoupleId, newPairCode, p1Name, p2Name]
          );
          coupleRow = inserted.rows[0];
        }

        const insertedUser = await client.query(
          `INSERT INTO users (id, couple_id, email, password_hash, display_name, partner_id)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING id, couple_id, email, display_name, partner_id`,
          [userId, coupleRow.id, email, passwordHash, displayName, requestedPartner]
        );

        return { userRow: insertedUser.rows[0], coupleRow };
      }).catch((err) => {
        if (err.message === 'PAIR_CODE_NOT_FOUND') {
          return { error: 'Girilen eşleştirme kodu bulunamadı.' };
        }
        throw err;
      });

      if (result.error) {
        return sendJson(res, 404, { error: result.error });
      }

      clearAuthRateLimit(clientIp);
      const session = await createSession(result.userRow.id, result.coupleRow.id);
      return sendJson(res, 201, {
        token: session.token,
        expiresAt: session.expiresAt,
        user: mapPublicUser(result.userRow),
        profile: mapCoupleRow(result.coupleRow),
      });
    }

    if (req.method === 'POST' && pathname === '/api/auth/login') {
      if (!checkAuthRateLimit(clientIp)) {
        return sendJson(res, 429, { error: 'Çok fazla deneme. Lütfen biraz bekleyin.' });
      }
      const body = await readBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!email || !password) {
        return sendJson(res, 400, { error: 'E-posta ve şifre gereklidir.' });
      }

      const userRes = await pool.query(
        `SELECT u.id, u.couple_id, u.email, u.password_hash, u.display_name, u.partner_id
         FROM users u
         WHERE u.email = $1`,
        [email]
      );
      if (userRes.rows.length === 0 || !verifyPassword(password, userRes.rows[0].password_hash)) {
        return sendJson(res, 401, { error: 'E-posta veya şifre hatalı.' });
      }

      const userRow = userRes.rows[0];
      const coupleRes = await pool.query('SELECT * FROM couples WHERE id = $1', [userRow.couple_id]);
      if (coupleRes.rows.length === 0) {
        return sendJson(res, 404, { error: 'Hesaba bağlı bütçe bulunamadı.' });
      }

      clearAuthRateLimit(clientIp);
      const session = await createSession(userRow.id, userRow.couple_id);
      return sendJson(res, 200, {
        token: session.token,
        expiresAt: session.expiresAt,
        user: mapPublicUser(userRow),
        profile: mapCoupleRow(coupleRes.rows[0]),
      });
    }

    if (req.method === 'POST' && pathname === '/api/auth/logout') {
      const authHeader = req.headers.authorization || '';
      const rawToken = typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';
      await deleteSession(rawToken);
      return sendJson(res, 200, { ok: true });
    }

    // Require valid authenticated session for all remaining /api/* endpoints
    const sessionRow = await getSessionFromRequest(req);
    if (!sessionRow) {
      return sendJson(res, 401, { error: 'Oturum gerekli. Lütfen giriş yapın.' });
    }

    if (req.method === 'GET' && pathname === '/api/auth/me') {
      return sendJson(res, 200, {
        user: mapPublicUser(sessionRow),
        profile: mapCoupleRow(sessionRow),
      });
    }

    if (req.method === 'GET' && pathname === '/api/ocr/status') {
      return sendJson(res, 200, { visionEnabled: isVisionConfigured() });
    }

    if (req.method === 'POST' && pathname === '/api/ocr/parse-images') {
      const body = await readBody(req, 20 * 1024 * 1024);
      console.log(`[API] POST /api/ocr/parse-images files=${Array.isArray(body.files) ? body.files.length : 0}`);
      try {
        const result = await parseStatementImagesWithGemini(body.files);
        return sendJson(res, 200, result);
      } catch (err) {
        console.error('[API /api/ocr/parse-images error]', err.message);
        if (err.code === 'GEMINI_NOT_CONFIGURED') {
          return sendJson(res, 503, {
            code: 'GEMINI_NOT_CONFIGURED',
            error: err.message,
          });
        }
        return sendJson(res, 502, {
          error: err.message || 'AI OCR işlemi başarısız oldu.',
        });
      }
    }

    const couple = sessionRow;

    if (req.method === 'GET' && pathname === '/api/sync') {
      const [cardsRes, txRes, goalsRes, historyRes, catBudgetsRes, settlementsRes, overdraftRes, loansRes] = await Promise.all([
        pool.query('SELECT * FROM cards WHERE couple_id = $1 ORDER BY created_at ASC', [couple.id]),
        pool.query('SELECT * FROM transactions WHERE couple_id = $1 ORDER BY tx_date DESC, created_at DESC', [couple.id]),
        pool.query('SELECT * FROM savings_goals WHERE couple_id = $1 ORDER BY created_at ASC', [couple.id]),
        pool.query('SELECT * FROM goal_history WHERE couple_id = $1 ORDER BY entry_date DESC, created_at DESC', [couple.id]),
        pool.query('SELECT * FROM category_budgets WHERE couple_id = $1 ORDER BY category ASC', [couple.id]),
        pool.query('SELECT * FROM settlements WHERE couple_id = $1 ORDER BY settled_at DESC, created_at DESC', [couple.id]),
        pool.query('SELECT * FROM overdraft_accounts WHERE couple_id = $1 ORDER BY created_at ASC', [couple.id]),
        pool.query('SELECT * FROM loans WHERE couple_id = $1 ORDER BY created_at ASC', [couple.id]),
      ]);

      return sendJson(res, 200, {
        profile: mapCoupleRow(couple),
        cards: cardsRes.rows.map(mapCardRow),
        transactions: txRes.rows.map(mapTransactionRow),
        goals: goalsRes.rows.map((g) => mapGoalRow(g, historyRes.rows)),
        categoryBudgets: catBudgetsRes.rows.map(mapCategoryBudgetRow),
        settlements: settlementsRes.rows.map(mapSettlementRow),
        overdraftAccounts: overdraftRes.rows.map(mapOverdraftRow),
        loans: loansRes.rows.map(mapLoanRow),
      });
    }

    if (req.method === 'PUT' && pathname === '/api/profile') {
      const body = await readBody(req);
      const updated = await pool.query(
        `UPDATE couples
         SET partner1_name = COALESCE($1, partner1_name),
             partner2_name = COALESCE($2, partner2_name),
             monthly_budget = COALESCE($3, monthly_budget),
             salary_day = COALESCE($4, salary_day),
             updated_at = NOW()
         WHERE id = $5
         RETURNING *`,
        [
          body.partner1?.name || null,
          body.partner2?.name || null,
          body.monthlyBudget ?? null,
          body.salaryDay ?? null,
          couple.id,
        ]
      );
      return sendJson(res, 200, { profile: mapCoupleRow(updated.rows[0]) });
    }

    if (req.method === 'POST' && pathname === '/api/transactions') {
      const tx = await readBody(req);
      await withTransaction(async (client) => {
        await insertTransactionWithInstallments(client, couple.id, tx);
      });
      return sendJson(res, 201, { ok: true, id: tx.id });
    }

    if (req.method === 'POST' && pathname === '/api/transactions/batch') {
      const body = await readBody(req);
      const list = Array.isArray(body.transactions) ? body.transactions : [];
      const syncCardId = typeof body.cardId === 'string' && body.cardId ? body.cardId : null;
      const statementTotalDebt =
        typeof body.statementTotalDebt === 'number' && Number.isFinite(body.statementTotalDebt) && body.statementTotalDebt >= 0
          ? body.statementTotalDebt
          : null;
      const shouldSetStatementDebt = Boolean(syncCardId && statementTotalDebt !== null);

      await withTransaction(async (client) => {
        for (const tx of list) {
          if (shouldSetStatementDebt && tx.cardId === syncCardId) {
            // Skip incremental debt add; we'll set exact statement total debt below
            await insertSingleTransactionRow(client, couple.id, tx, true);
          } else {
            await insertTransactionWithInstallments(client, couple.id, tx);
          }
        }
        if (shouldSetStatementDebt) {
          await client.query(
            `UPDATE cards
             SET current_debt = $1
             WHERE id = $2 AND couple_id = $3`,
            [statementTotalDebt, syncCardId, couple.id]
          );
        }
      });
      return sendJson(res, 201, {
        ok: true,
        count: list.length,
        updatedCardDebt: shouldSetStatementDebt ? statementTotalDebt : null,
      });
    }

    if (req.method === 'POST' && pathname === '/api/transactions/batch-delete') {
      const body = await readBody(req);
      const ids = Array.isArray(body.ids) ? body.ids.filter((id) => typeof id === 'string' && id) : [];
      if (ids.length === 0) {
        return sendJson(res, 400, { error: 'Silinecek işlem seçilmedi.' });
      }
      await withTransaction(async (client) => {
        const oldRes = await client.query(
          'SELECT id, card_id, type, amount FROM transactions WHERE couple_id = $1 AND id = ANY($2::text[])',
          [couple.id, ids]
        );
        for (const old of oldRes.rows) {
          if (old.card_id && (old.type === 'expense' || old.type === 'interest_fee')) {
            await client.query(
              'UPDATE cards SET current_debt = GREATEST(0, current_debt - $1) WHERE id = $2 AND couple_id = $3',
              [Number(old.amount), old.card_id, couple.id]
            );
          }
        }
        await client.query(
          'DELETE FROM transactions WHERE couple_id = $1 AND id = ANY($2::text[])',
          [couple.id, ids]
        );
      });
      return sendJson(res, 200, { ok: true, deletedCount: ids.length });
    }

    if (req.method === 'POST' && pathname === '/api/transactions/batch-update') {
      const body = await readBody(req);
      const ids = Array.isArray(body.ids) ? body.ids.filter((id) => typeof id === 'string' && id) : [];
      const paidBy = body.paidBy; // 'dudu' | 'bubu' | 'joint'
      const category = body.category;
      const categoryLabel = body.categoryLabel;

      if (ids.length === 0) {
        return sendJson(res, 400, { error: 'Güncellenecek işlem seçilmedi.' });
      }

      await withTransaction(async (client) => {
        if (paidBy === 'dudu' || paidBy === 'bubu' || paidBy === 'joint') {
          const splitType = paidBy === 'joint' ? 'equal' : paidBy === 'dudu' ? 'dudu_100' : 'bubu_100';
          await client.query(
            `UPDATE transactions
             SET paid_by = $1,
                 split_type = $2,
                 dudu_amount = CASE WHEN $1 = 'joint' THEN amount / 2 WHEN $1 = 'dudu' THEN amount ELSE 0 END,
                 bubu_amount = CASE WHEN $1 = 'joint' THEN amount / 2 WHEN $1 = 'bubu' THEN amount ELSE 0 END
             WHERE couple_id = $3 AND id = ANY($4::text[])`,
            [paidBy, splitType, couple.id, ids]
          );
        }
        if (category && typeof category === 'string') {
          await client.query(
            `UPDATE transactions
             SET category = $1,
                 category_label = COALESCE($2, category_label),
                 is_interest_or_fee = ($1 = 'interest_fee'),
                 type = CASE WHEN $1 = 'interest_fee' THEN 'interest_fee' WHEN type = 'interest_fee' THEN 'expense' ELSE type END
             WHERE couple_id = $3 AND id = ANY($4::text[])`,
            [category, categoryLabel || null, couple.id, ids]
          );
        }
      });

      return sendJson(res, 200, { ok: true, updatedCount: ids.length });
    }

    if (req.method === 'PUT' && pathname.startsWith('/api/transactions/')) {
      const txId = decodeURIComponent(pathname.replace('/api/transactions/', ''));
      const tx = await readBody(req);
      await withTransaction(async (client) => {
        const oldRes = await client.query(
          'SELECT * FROM transactions WHERE id = $1 AND couple_id = $2',
          [txId, couple.id]
        );
        if (oldRes.rows.length === 0) {
          throw new Error('Transaction not found');
        }
        const old = oldRes.rows[0];

        // Reverse old card debt if applicable
        if (old.card_id && (old.type === 'expense' || old.type === 'interest_fee')) {
          await client.query(
            'UPDATE cards SET current_debt = GREATEST(0, current_debt - $1) WHERE id = $2 AND couple_id = $3',
            [Number(old.amount), old.card_id, couple.id]
          );
        }

        await client.query(
          `UPDATE transactions
           SET title = $1, amount = $2, type = $3, category = $4, category_label = $5,
               paid_by = $6, split_type = $7, dudu_amount = $8, bubu_amount = $9,
               card_id = $10, tx_date = $11, note = $12, is_recurring = $13,
               is_interest_or_fee = $14, tags = $15
           WHERE id = $16 AND couple_id = $17`,
          [
            tx.title,
            tx.amount,
            tx.type,
            tx.category,
            tx.categoryLabel || tx.category,
            tx.paidBy,
            tx.split?.type || 'equal',
            tx.split?.duduAmount ?? 0,
            tx.split?.bubuAmount ?? 0,
            tx.cardId || null,
            tx.date,
            tx.note || null,
            Boolean(tx.isRecurring),
            Boolean(tx.isInterestOrFee),
            Array.isArray(tx.tags) ? tx.tags : [],
            txId,
            couple.id,
          ]
        );

        // Apply new card debt if applicable
        if (tx.cardId && (tx.type === 'expense' || tx.type === 'interest_fee')) {
          await client.query(
            'UPDATE cards SET current_debt = current_debt + $1 WHERE id = $2 AND couple_id = $3',
            [tx.amount, tx.cardId, couple.id]
          );
        }
      });
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/transactions/')) {
      const txId = decodeURIComponent(pathname.replace('/api/transactions/', ''));
      await withTransaction(async (client) => {
        const oldRes = await client.query(
          'SELECT * FROM transactions WHERE id = $1 AND couple_id = $2',
          [txId, couple.id]
        );
        if (oldRes.rows.length > 0) {
          const old = oldRes.rows[0];
          if (old.card_id && (old.type === 'expense' || old.type === 'interest_fee')) {
            await client.query(
              'UPDATE cards SET current_debt = GREATEST(0, current_debt - $1) WHERE id = $2 AND couple_id = $3',
              [Number(old.amount), old.card_id, couple.id]
            );
          }
          await client.query('DELETE FROM transactions WHERE id = $1 AND couple_id = $2', [txId, couple.id]);
        }
      });
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/cards') {
      const card = await readBody(req);
      await pool.query(
        `INSERT INTO cards (
          id, couple_id, bank, bank_name, card_name, card_type, owner,
          card_number_last4, total_limit, current_debt, statement_day, due_day,
          interest_rate_monthly, minimum_payment_rate, color, accent_color
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
        [
          card.id,
          couple.id,
          card.bank,
          card.bankName,
          card.cardName,
          card.cardType || 'credit',
          card.owner,
          card.cardNumberLast4,
          card.totalLimit,
          card.currentDebt || 0,
          card.statementDay || 15,
          card.dueDay || 25,
          card.interestRateMonthly || 4.25,
          card.minimumPaymentRate || 20,
          card.color || '#27272A',
          card.accentColor || '#3F3F46',
        ]
      );
      return sendJson(res, 201, { ok: true, id: card.id });
    }

    if (req.method === 'POST' && pathname === '/api/goals') {
      const goal = await readBody(req);
      await pool.query(
        `INSERT INTO savings_goals (
          id, couple_id, title, target_amount, current_amount, monthly_target,
          target_date, category, icon, dudu_contribution, bubu_contribution
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          goal.id,
          couple.id,
          goal.title,
          goal.targetAmount,
          goal.currentAmount || 0,
          goal.monthlyTarget || 0,
          goal.targetDate,
          goal.category || 'other',
          goal.icon || 'sparkles-outline',
          goal.duduContribution || 0,
          goal.bubuContribution || 0,
        ]
      );
      return sendJson(res, 201, { ok: true, id: goal.id });
    }

    if (req.method === 'POST' && pathname.match(/^\/api\/goals\/[^/]+\/contribute$/)) {
      const goalId = decodeURIComponent(pathname.split('/')[3]);
      const { amount, by, note } = await readBody(req);
      const isJoint = by === 'joint';
      const duduAdd = isJoint ? amount / 2 : by === 'dudu' ? amount : 0;
      const bubuAdd = isJoint ? amount / 2 : by === 'bubu' ? amount : 0;
      const today = new Date().toISOString().split('T')[0];

      await withTransaction(async (client) => {
        const goalRes = await client.query(
          `UPDATE savings_goals
           SET current_amount = current_amount + $1,
               dudu_contribution = dudu_contribution + $2,
               bubu_contribution = bubu_contribution + $3
           WHERE id = $4 AND couple_id = $5
           RETURNING title`,
          [amount, duduAdd, bubuAdd, goalId, couple.id]
        );
        if (goalRes.rows.length === 0) {
          throw new Error('Goal not found');
        }

        await client.query(
          `INSERT INTO goal_history (id, goal_id, couple_id, amount, by_partner, note, entry_date)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [`gh-${Date.now()}`, goalId, couple.id, amount, isJoint ? 'dudu' : by, note || null, today]
        );

        await insertSingleTransactionRow(client, couple.id, {
          id: `savings-tx-${Date.now()}`,
          title: `${goalRes.rows[0].title} Kumbarası`,
          amount,
          type: 'savings',
          category: 'savings',
          categoryLabel: 'Düzenli Birikim',
          paidBy: by,
          split: {
            type: isJoint ? 'equal' : by === 'dudu' ? 'dudu_100' : 'bubu_100',
            duduAmount: duduAdd,
            bubuAmount: bubuAdd,
          },
          date: today,
          note,
        }, true);
      });

      return sendJson(res, 201, { ok: true });
    }

    if (req.method === 'PUT' && pathname === '/api/category-budgets') {
      const { category, monthlyLimit } = await readBody(req);
      const id = `cb-${couple.id}-${category}`;
      await pool.query(
        `INSERT INTO category_budgets (id, couple_id, category, monthly_limit, updated_at)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (couple_id, category)
         DO UPDATE SET monthly_limit = EXCLUDED.monthly_limit, updated_at = NOW()`,
        [id, couple.id, category, monthlyLimit]
      );
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/settlements') {
      const { amount, fromPartner, toPartner, note } = await readBody(req);
      const id = `stl-${Date.now()}`;
      const today = new Date().toISOString().split('T')[0];
      await pool.query(
        `INSERT INTO settlements (id, couple_id, amount, from_partner, to_partner, settled_at, note)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [id, couple.id, amount, fromPartner, toPartner, today, note || 'Hesaplaşıldı']
      );
      return sendJson(res, 201, { ok: true, id });
    }

    if (req.method === 'POST' && pathname === '/api/overdraft-accounts') {
      const acc = await readBody(req);
      await pool.query(
        `INSERT INTO overdraft_accounts (
          id, couple_id, bank_name, account_name, owner, total_limit, used_amount, interest_rate_monthly, note
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          acc.id,
          couple.id,
          acc.bankName,
          acc.accountName,
          acc.owner,
          acc.totalLimit,
          acc.usedAmount || 0,
          acc.interestRateMonthly || 4.25,
          acc.note || null,
        ]
      );
      return sendJson(res, 201, { ok: true, id: acc.id });
    }

    if (req.method === 'PUT' && pathname.startsWith('/api/overdraft-accounts/')) {
      const accId = decodeURIComponent(pathname.replace('/api/overdraft-accounts/', ''));
      const acc = await readBody(req);
      await pool.query(
        `UPDATE overdraft_accounts
         SET bank_name = $1, account_name = $2, owner = $3,
             total_limit = $4, used_amount = $5, interest_rate_monthly = $6, note = $7
         WHERE id = $8 AND couple_id = $9`,
        [
          acc.bankName,
          acc.accountName,
          acc.owner,
          acc.totalLimit,
          acc.usedAmount || 0,
          acc.interestRateMonthly || 4.25,
          acc.note || null,
          accId,
          couple.id,
        ]
      );
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/overdraft-accounts/')) {
      const accId = decodeURIComponent(pathname.replace('/api/overdraft-accounts/', ''));
      await pool.query('DELETE FROM overdraft_accounts WHERE id = $1 AND couple_id = $2', [accId, couple.id]);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/loans') {
      const loan = await readBody(req);
      await pool.query(
        `INSERT INTO loans (
          id, couple_id, bank_name, loan_name, loan_type, owner,
          principal_amount, monthly_payment, total_installments, paid_installments,
          interest_rate_monthly, due_day, start_date, note
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
        [
          loan.id,
          couple.id,
          loan.bankName,
          loan.loanName,
          loan.loanType || 'ihtiyac',
          loan.owner,
          loan.principalAmount || 0,
          loan.monthlyPayment,
          loan.totalInstallments || 12,
          loan.paidInstallments || 0,
          loan.interestRateMonthly || 0,
          loan.dueDay || 15,
          loan.startDate || new Date().toISOString().split('T')[0],
          loan.note || null,
        ]
      );
      return sendJson(res, 201, { ok: true, id: loan.id });
    }

    if (req.method === 'PUT' && pathname.startsWith('/api/loans/')) {
      const loanId = decodeURIComponent(pathname.replace('/api/loans/', ''));
      const loan = await readBody(req);
      await pool.query(
        `UPDATE loans
         SET bank_name = $1, loan_name = $2, loan_type = $3, owner = $4,
             principal_amount = $5, monthly_payment = $6, total_installments = $7,
             paid_installments = $8, interest_rate_monthly = $9, due_day = $10,
             start_date = $11, note = $12
         WHERE id = $13 AND couple_id = $14`,
        [
          loan.bankName,
          loan.loanName,
          loan.loanType || 'ihtiyac',
          loan.owner,
          loan.principalAmount || 0,
          loan.monthlyPayment,
          loan.totalInstallments || 12,
          loan.paidInstallments || 0,
          loan.interestRateMonthly || 0,
          loan.dueDay || 15,
          loan.startDate || new Date().toISOString().split('T')[0],
          loan.note || null,
          loanId,
          couple.id,
        ]
      );
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname.match(/^\/api\/loans\/[^/]+\/pay$/)) {
      const loanId = decodeURIComponent(pathname.split('/')[3]);
      const today = new Date().toISOString().split('T')[0];

      await withTransaction(async (client) => {
        const loanRes = await client.query(
          'SELECT * FROM loans WHERE id = $1 AND couple_id = $2',
          [loanId, couple.id]
        );
        if (loanRes.rows.length === 0) throw new Error('Loan not found');
        const loan = loanRes.rows[0];
        if (loan.paid_installments >= loan.total_installments) return;

        const nextPaid = Number(loan.paid_installments) + 1;
        await client.query(
          'UPDATE loans SET paid_installments = $1 WHERE id = $2 AND couple_id = $3',
          [nextPaid, loanId, couple.id]
        );

        const monthly = Number(loan.monthly_payment);
        const owner = loan.owner;
        const duduAmount = owner === 'joint' ? monthly / 2 : owner === 'dudu' ? monthly : 0;
        const bubuAmount = owner === 'joint' ? monthly / 2 : owner === 'bubu' ? monthly : 0;
        const splitType = owner === 'joint' ? 'equal' : owner === 'dudu' ? 'dudu_100' : 'bubu_100';

        await insertSingleTransactionRow(client, couple.id, {
          id: `loan-tx-${Date.now()}`,
          title: `${loan.bank_name} - ${loan.loan_name} (${nextPaid}/${loan.total_installments})`,
          amount: monthly,
          type: 'expense',
          category: 'bills',
          categoryLabel: 'Kredi Taksiti',
          paidBy: owner,
          split: { type: splitType, duduAmount, bubuAmount },
          date: today,
          isRecurring: true,
          installmentCount: Number(loan.total_installments),
          installmentIndex: nextPaid,
          installmentGroupId: loanId,
          tags: ['#kredi'],
          note: `${nextPaid}. taksit ödemesi`,
        }, true);
      });

      return sendJson(res, 201, { ok: true });
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/loans/')) {
      const loanId = decodeURIComponent(pathname.replace('/api/loans/', ''));
      await pool.query('DELETE FROM loans WHERE id = $1 AND couple_id = $2', [loanId, couple.id]);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'POST' && pathname === '/api/couple/join') {
      const body = await readBody(req);
      const targetCode = String(body.pairCode || '').trim().toUpperCase();
      if (!targetCode) {
        return sendJson(res, 400, { error: 'Lütfen eşleştirme kodunu girin.' });
      }

      const result = await withTransaction(async (client) => {
        const targetRes = await client.query('SELECT * FROM couples WHERE pair_code = $1', [
          targetCode,
        ]);
        if (targetRes.rows.length === 0) {
          throw new Error('PAIR_CODE_NOT_FOUND');
        }
        let targetCouple = targetRes.rows[0];

        // Fill placeholder partner name in target couple if needed
        const userName = sessionRow.display_name;
        if (sessionRow.partner_id === 'dudu' && targetCouple.partner1_name === 'Partner 1') {
          const upd = await client.query(
            'UPDATE couples SET partner1_name = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
            [userName, targetCouple.id]
          );
          targetCouple = upd.rows[0];
        } else if (sessionRow.partner_id === 'bubu' && targetCouple.partner2_name === 'Partner 2') {
          const upd = await client.query(
            'UPDATE couples SET partner2_name = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
            [userName, targetCouple.id]
          );
          targetCouple = upd.rows[0];
        }

        await client.query('UPDATE users SET couple_id = $1 WHERE id = $2', [
          targetCouple.id,
          sessionRow.user_id,
        ]);
        await client.query('UPDATE sessions SET couple_id = $1 WHERE user_id = $2', [
          targetCouple.id,
          sessionRow.user_id,
        ]);

        const updatedUserRes = await client.query(
          'SELECT id, couple_id, email, display_name, partner_id FROM users WHERE id = $1',
          [sessionRow.user_id]
        );

        return { userRow: updatedUserRes.rows[0], coupleRow: targetCouple };
      }).catch((err) => {
        if (err.message === 'PAIR_CODE_NOT_FOUND') {
          return { error: 'Girilen eşleştirme kodu bulunamadı.' };
        }
        throw err;
      });

      if (result.error) {
        return sendJson(res, 404, { error: result.error });
      }

      return sendJson(res, 200, {
        user: mapPublicUser(result.userRow),
        profile: mapCoupleRow(result.coupleRow),
      });
    }

    if (req.method === 'DELETE' && pathname === '/api/couple/reset') {
      await withTransaction(async (client) => {
        await client.query('DELETE FROM loans WHERE couple_id = $1', [couple.id]);
        await client.query('DELETE FROM overdraft_accounts WHERE couple_id = $1', [couple.id]);
        await client.query('DELETE FROM settlements WHERE couple_id = $1', [couple.id]);
        await client.query('DELETE FROM category_budgets WHERE couple_id = $1', [couple.id]);
        await client.query('DELETE FROM goal_history WHERE couple_id = $1', [couple.id]);
        await client.query('DELETE FROM savings_goals WHERE couple_id = $1', [couple.id]);
        await client.query('DELETE FROM transactions WHERE couple_id = $1', [couple.id]);
        await client.query('DELETE FROM cards WHERE couple_id = $1', [couple.id]);
      });
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    console.error('[API Error]', err);
    return sendJson(res, 500, { error: err.message || 'Internal server error' });
  }
});

initDatabase()
  .then(() => {
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`[dudu-bubu-server] PostgreSQL connected & API listening on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('[dudu-bubu-server] Failed to initialize database:', err);
    process.exit(1);
  });
