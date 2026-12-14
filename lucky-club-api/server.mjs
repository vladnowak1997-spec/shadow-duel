import express from 'express';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import {
  INITIAL_BALANCE, TOP_UP_AMOUNT, SESSION_TTL_MS, normalizeUsername, validatePassword,
  hashIp, hashPassword, verifyPassword, hashSessionToken, sanitizeGameState, makePublicUser
} from './auth-core.mjs';
import { safeCompareSecret, summarizeUser, summarizePublicUser, normalizePagination } from './admin-core.mjs';

const Pool = pg.Pool;
const app = express();
const PORT = Number(process.env.PORT || 3000);
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'https://lucky-club-demo.onrender.com';
const COOKIE_NAME = 'lc_session';
const dbConfigured = Boolean(process.env.DATABASE_URL);
const secretsConfigured = typeof process.env.IP_HASH_SECRET === 'string' && process.env.IP_HASH_SECRET.length >= 32;
let dbReady = false;
let pool = null;
const authAttempts = new Map();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin === FRONTEND_ORIGIN || origin === 'http://localhost:3000' || origin === 'http://127.0.0.1:3000') {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Key');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '32kb', strict: true }));

function sendError(res, status, code, message) {
  return res.status(status).json({ error: { code, message } });
}

function currentIpHash(req) {
  return hashIp(req.ip || (req.socket && req.socket.remoteAddress) || 'unknown', process.env.IP_HASH_SECRET);
}

function cookieToken(req) {
  const cookie = String(req.headers.cookie || '');
  for (const part of cookie.split(';')) {
    const pieces = part.trim().split('=');
    const name = pieces.shift();
    if (name === COOKIE_NAME) return decodeURIComponent(pieces.join('='));
  }
  return null;
}

function setSessionCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true, secure: true, sameSite: 'none', path: '/',
    maxAge: SESSION_TTL_MS
  });
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, secure: true, sameSite: 'none', path: '/' });
}

function checkDependencies(res) {
  if (!dbConfigured || !secretsConfigured) {
    sendError(res, 503, 'AUTH_NOT_CONFIGURED', 'Сервер регистрации ещё не настроен. Администратор должен задать DATABASE_URL и IP_HASH_SECRET.');
    return false;
  }
  if (!dbReady || !pool) {
    sendError(res, 503, 'DATABASE_NOT_READY', 'База данных запускается. Повторите попытку через несколько секунд.');
    return false;
  }
  return true;
}

function rateLimit(req, res, next) {
  let key = 'unknown';
  try { key = currentIpHash(req); } catch {}
  const now = Date.now();
  const current = authAttempts.get(key) || { count: 0, resetAt: now + 900000 };
  if (now > current.resetAt) {
    current.count = 0;
    current.resetAt = now + 900000;
  }
  current.count += 1;
  authAttempts.set(key, current);
  if (authAttempts.size > 5000) {
    for (const entry of authAttempts) if (entry[1].resetAt < now) authAttempts.delete(entry[0]);
  }
  if (current.count > 20) return sendError(res, 429, 'RATE_LIMITED', 'Слишком много попыток. Попробуйте через 15 минут.');
  next();
}

async function createSession(userId, res) {
  const token = randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await pool.query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [tokenHash, userId, expiresAt]);
  setSessionCookie(res, token);
}

async function requireAuth(req, res, next) {
  if (!checkDependencies(res)) return;
  const token = cookieToken(req);
  if (!token) return sendError(res, 401, 'UNAUTHENTICATED', 'Войдите в аккаунт.');
  try {
    const result = await pool.query(
      'SELECT u.id, u.username, u.balance, u.registered_at, u.last_login_at, u.registered_ip_hash, u.game_state ' +
      'FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()',
      [hashSessionToken(token)]
    );
    if (!result.rowCount) {
      clearSessionCookie(res);
      return sendError(res, 401, 'SESSION_EXPIRED', 'Сессия завершена. Войдите снова.');
    }
    req.user = result.rows[0];
    next();
  } catch (error) {
    console.error('auth middleware error:', error.message);
    sendError(res, 503, 'DATABASE_ERROR', 'Не удалось проверить сессию. Повторите попытку.');
  }
}

async function initializeDatabase() {
  if (!dbConfigured) {
    console.warn('DATABASE_URL is not set; registration endpoints stay disabled.');
    return;
  }
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    ...(process.env.DATABASE_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {})
  });
  await pool.query('SELECT 1');
  await pool.query(
    'CREATE TABLE IF NOT EXISTS users (' +
    'id BIGSERIAL PRIMARY KEY, username TEXT NOT NULL, username_key TEXT NOT NULL UNIQUE, ' +
    'password_verifier TEXT NOT NULL, registered_ip_hash CHAR(64) NOT NULL, last_ip_hash CHAR(64) NOT NULL, ' +
    'registered_at TIMESTAMPTZ NOT NULL DEFAULT now(), last_login_at TIMESTAMPTZ, ' +
    'balance NUMERIC(14,2) NOT NULL DEFAULT 1000, ' +
    'game_state JSONB NOT NULL DEFAULT ' +
    '\'{"balance":1000,"machineId":"classic","selectedBet":20,"selectedSpinCount":1,"stats":{"spins":0,"wins":0,"totalBet":0,"totalPayout":0},"history":[]}\'::jsonb)'
  );
  await pool.query(
    'CREATE TABLE IF NOT EXISTS sessions (' +
    'token_hash CHAR(64) PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE, ' +
    'created_at TIMESTAMPTZ NOT NULL DEFAULT now(), expires_at TIMESTAMPTZ NOT NULL)'
  );
  await pool.query('CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id)');
  await pool.query('CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions(expires_at)');
  dbReady = true;
  console.log('Database schema is ready.');
}

app.get('/health', (_req, res) => {
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'ok' : 'waiting_for_configuration',
    databaseConfigured: dbConfigured,
    ipHashConfigured: secretsConfigured
  });
});

app.post('/api/auth/register', rateLimit, async (req, res) => {
  if (!checkDependencies(res)) return;
  let username;
  let password;
  let gameState;
  try {
    username = normalizeUsername(req.body && req.body.username);
    password = validatePassword(req.body && req.body.password);
    gameState = sanitizeGameState(req.body && req.body.gameState) || sanitizeGameState({ balance: INITIAL_BALANCE });
  } catch (error) {
    return sendError(res, 422, 'VALIDATION_ERROR', error.message);
  }
  try {
    const ipHash = currentIpHash(req);
    const verifier = await hashPassword(password);
    const inserted = await pool.query(
      'INSERT INTO users (username, username_key, password_verifier, registered_ip_hash, last_ip_hash, last_login_at, balance, game_state) ' +
      'VALUES ($1, $2, $3, $4, $4, now(), $5, $6::jsonb) ' +
      'RETURNING id, username, balance, registered_at, last_login_at, registered_ip_hash, game_state',
      [username, username.toLowerCase(), verifier, ipHash, gameState.balance, JSON.stringify(gameState)]
    );
    const user = inserted.rows[0];
    await createSession(user.id, res);
    res.status(201).json({ user: makePublicUser(user, ipHash), gameState: user.game_state });
  } catch (error) {
    if (error.code === '23505') return sendError(res, 409, 'USERNAME_TAKEN', 'Это имя пользователя уже занято.');
    console.error('registration error:', error.message);
    sendError(res, 500, 'REGISTRATION_FAILED', 'Не удалось создать аккаунт. Повторите попытку.');
  }
});

app.post('/api/auth/login', rateLimit, async (req, res) => {
  if (!checkDependencies(res)) return;
  let username;
  let password;
  try {
    username = normalizeUsername(req.body && req.body.username);
    if (typeof (req.body && req.body.password) !== 'string' || req.body.password.length > 128) {
      throw new Error('Проверьте имя пользователя и пароль.');
    }
    password = req.body.password;
  } catch (error) {
    return sendError(res, 422, 'VALIDATION_ERROR', error.message);
  }
  try {
    const result = await pool.query(
      'SELECT id, username, password_verifier, registered_ip_hash FROM users WHERE username_key = $1',
      [username.toLowerCase()]
    );
    if (!result.rowCount || !(await verifyPassword(password, result.rows[0].password_verifier))) {
      return sendError(res, 401, 'INVALID_CREDENTIALS', 'Неверное имя пользователя или пароль.');
    }
    const row = result.rows[0];
    const ipHash = currentIpHash(req);
    const updated = await pool.query(
      'UPDATE users SET last_ip_hash = $2, last_login_at = now() WHERE id = $1 ' +
      'RETURNING id, username, balance, registered_at, last_login_at, registered_ip_hash, game_state',
      [row.id, ipHash]
    );
    const user = updated.rows[0];
    await createSession(user.id, res);
    res.json({ user: makePublicUser(user, ipHash), gameState: user.game_state });
  } catch (error) {
    console.error('login error:', error.message);
    sendError(res, 500, 'LOGIN_FAILED', 'Не удалось выполнить вход. Повторите попытку.');
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  let ipHash;
  try { ipHash = currentIpHash(req); } catch { ipHash = null; }
  res.json({ user: makePublicUser(req.user, ipHash), gameState: req.user.game_state });
});

app.post('/api/auth/logout', requireAuth, async (req, res) => {
  const token = cookieToken(req);
  await pool.query('DELETE FROM sessions WHERE token_hash = $1', [hashSessionToken(token)]);
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.post('/api/wallet/top-up', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE users SET balance = balance + $2, ' +
      'game_state = jsonb_set(game_state, \'{balance}\', to_jsonb((balance + $2)::numeric), true) ' +
      'WHERE id = $1 RETURNING balance, game_state',
      [req.user.id, TOP_UP_AMOUNT]
    );
    res.json({ balance: Number(result.rows[0].balance), gameState: result.rows[0].game_state });
  } catch (error) {
    console.error('top-up error:', error.message);
    sendError(res, 500, 'TOP_UP_FAILED', 'Не удалось пополнить баланс.');
  }
});

app.post('/api/game/state', requireAuth, async (req, res) => {
  const gameState = sanitizeGameState(req.body && req.body.gameState);
  if (!gameState) return sendError(res, 422, 'INVALID_GAME_STATE', 'Данные игрового прогресса некорректны.');
  try {
    const result = await pool.query(
      'UPDATE users SET balance = $2, game_state = $3::jsonb WHERE id = $1 RETURNING balance',
      [req.user.id, gameState.balance, JSON.stringify(gameState)]
    );
    res.json({ balance: Number(result.rows[0].balance), saved: true });
  } catch (error) {
    console.error('game state save error:', error.message);
    sendError(res, 500, 'SAVE_FAILED', 'Не удалось сохранить игровой прогресс.');
  }
});

app.get('/api/players', async (req, res) => {
  if (!checkDependencies(res)) return;
  const { limit, offset } = normalizePagination(req.query.limit, req.query.offset);
  try {
    const [playersResult, countResult] = await Promise.all([
      pool.query(
        'SELECT username, balance, game_state FROM users ' +
        'ORDER BY balance DESC, registered_at ASC, username_key ASC LIMIT $1 OFFSET $2',
        [limit, offset]
      ),
      pool.query('SELECT COUNT(*)::int AS total FROM users')
    ]);
    const total = Number(countResult.rows[0]?.total || 0);
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=30');
    res.json({
      players: playersResult.rows.map(summarizePublicUser),
      pagination: {
        limit, offset, total,
        hasPrevious: offset > 0,
        hasNext: offset + playersResult.rows.length < total
      }
    });
  } catch (error) {
    console.error('public players list error:', error.message);
    sendError(res, 500, 'PLAYERS_LIST_FAILED', 'Не удалось загрузить список игроков.');
  }
});

function requireAdmin(req, res, next) {
  const expected = process.env.ADMIN_API_KEY;
  if (typeof expected !== 'string' || expected.length < 32) {
    return sendError(res, 503, 'ADMIN_NOT_CONFIGURED', 'Административный доступ ещё не настроен.');
  }
  const candidate = req.get('x-admin-key') || '';
  if (!safeCompareSecret(candidate, expected)) {
    return sendError(res, 401, 'ADMIN_UNAUTHORIZED', 'Неверный ключ администратора.');
  }
  next();
}

app.get('/api/admin/users', requireAdmin, async (req, res) => {
  if (!checkDependencies(res)) return;
  const { limit, offset } = normalizePagination(req.query.limit, req.query.offset);
  try {
    const [usersResult, countResult] = await Promise.all([
      pool.query(
        'SELECT id, username, balance, registered_at, last_login_at, game_state ' +
        'FROM users ORDER BY registered_at DESC, id DESC LIMIT $1 OFFSET $2',
        [limit, offset]
      ),
      pool.query('SELECT COUNT(*)::int AS total FROM users')
    ]);
    const total = Number(countResult.rows[0]?.total || 0);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      users: usersResult.rows.map(summarizeUser),
      pagination: {
        limit, offset, total,
        hasPrevious: offset > 0,
        hasNext: offset + usersResult.rows.length < total
      }
    });
  } catch (error) {
    console.error('admin users list error:', error.message);
    sendError(res, 500, 'ADMIN_USERS_FAILED', 'Не удалось загрузить список пользователей.');
  }
});

app.use((_req, res) => sendError(res, 404, 'NOT_FOUND', 'Адрес не найден.'));

app.listen(PORT, '0.0.0.0', () => {
  console.log('LUCKY CLUB API listening on port ' + PORT);
  initializeDatabase().catch((error) => {
    dbReady = false;
    console.error('Database initialization failed:', error.message);
  });
});