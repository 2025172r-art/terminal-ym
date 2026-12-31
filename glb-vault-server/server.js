'use strict';

const express = require('express');
const multer = require('multer');
const Database = require('better-sqlite3');
const crypto = require('node:crypto');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

const PORT = Number(process.env.PORT || 10000);
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const MODELS_DIR = path.join(DATA_DIR, 'models');
const TMP_DIR = path.join(DATA_DIR, 'tmp');
const PUBLIC_DIR = path.join(__dirname, 'public');
const MAX_UPLOAD_BYTES = Math.max(12, Number(process.env.MAX_UPLOAD_BYTES || 536870912));
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const SESSION_COOKIE = 'ym_glb_session';
const SESSION_SECRET = process.env.SESSION_SECRET || '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const CATEGORIES = new Set(['furniture', 'equipment', 'decoration', 'pc', 'other']);

if (ADMIN_PASSWORD.length < 14) {
  throw new Error('ADMIN_PASSWORD must be set to a password with at least 14 characters.');
}
if (SESSION_SECRET.length < 32) {
  throw new Error('SESSION_SECRET must be set (Render can generate this value automatically).');
}

for (const dir of [DATA_DIR, MODELS_DIR, TMP_DIR]) fs.mkdirSync(dir, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'catalog.sqlite'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');
db.exec(
  'CREATE TABLE IF NOT EXISTS models (' +
  ' model_no INTEGER PRIMARY KEY AUTOINCREMENT,' +
  ' name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 120),' +
  ' category TEXT NOT NULL CHECK(category IN (\'furniture\',\'equipment\',\'decoration\',\'pc\',\'other\')),' +
  ' description TEXT NOT NULL DEFAULT \'\',' +
  ' current_version INTEGER NOT NULL DEFAULT 0,' +
  ' status TEXT NOT NULL DEFAULT \'uploading\',' +
  ' is_active INTEGER NOT NULL DEFAULT 1,' +
  ' created_at TEXT NOT NULL DEFAULT (strftime(\'%Y-%m-%dT%H:%M:%fZ\',\'now\')),' +
  ' updated_at TEXT NOT NULL DEFAULT (strftime(\'%Y-%m-%dT%H:%M:%fZ\',\'now\'))' +
  ');' +
  'CREATE TABLE IF NOT EXISTS versions (' +
  ' id INTEGER PRIMARY KEY AUTOINCREMENT,' +
  ' model_no INTEGER NOT NULL REFERENCES models(model_no),' +
  ' version_no INTEGER NOT NULL,' +
  ' file_name TEXT NOT NULL UNIQUE,' +
  ' original_filename TEXT NOT NULL,' +
  ' storage_path TEXT NOT NULL UNIQUE,' +
  ' file_size_bytes INTEGER NOT NULL DEFAULT 0,' +
  ' sha256 TEXT NOT NULL DEFAULT \'\',' +
  ' status TEXT NOT NULL DEFAULT \'uploading\',' +
  ' created_at TEXT NOT NULL DEFAULT (strftime(\'%Y-%m-%dT%H:%M:%fZ\',\'now\')),' +
  ' completed_at TEXT,' +
  ' UNIQUE(model_no, version_no)' +
  ');' +
  'CREATE INDEX IF NOT EXISTS models_active_no_idx ON models(is_active, model_no DESC);' +
  'CREATE INDEX IF NOT EXISTS models_category_idx ON models(category);' +
  'CREATE INDEX IF NOT EXISTS models_name_idx ON models(name);' +
  'CREATE INDEX IF NOT EXISTS versions_model_version_idx ON versions(model_no, version_no DESC);' +
  'CREATE INDEX IF NOT EXISTS versions_status_idx ON versions(status);'
);

const statements = {
  insertModel: db.prepare(
    'INSERT INTO models (name, category, description, status, is_active) ' +
    'VALUES (@name, @category, @description, \'uploading\', 1)'
  ),
  getModel: db.prepare('SELECT * FROM models WHERE model_no = ?'),
  insertVersion: db.prepare(
    'INSERT INTO versions (model_no, version_no, file_name, original_filename, storage_path, file_size_bytes, status) ' +
    'VALUES (?, ?, ?, ?, ?, ?, \'uploading\')'
  ),
  nextVersion: db.prepare('SELECT COALESCE(MAX(version_no), 0) + 1 AS next_version FROM versions WHERE model_no = ?'),
  completeVersion: db.prepare(
    'UPDATE versions SET status = \'ready\', file_size_bytes = ?, sha256 = ?, ' +
    'completed_at = strftime(\'%Y-%m-%dT%H:%M:%fZ\',\'now\') WHERE model_no = ? AND version_no = ?'
  ),
  completeModel: db.prepare(
    'UPDATE models SET current_version = ?, status = \'ready\', ' +
    'updated_at = strftime(\'%Y-%m-%dT%H:%M:%fZ\',\'now\') WHERE model_no = ?'
  ),
  failVersion: db.prepare('UPDATE versions SET status = \'upload_failed\' WHERE model_no = ? AND version_no = ?'),
  failModel: db.prepare(
    'UPDATE models SET status = \'upload_failed\', updated_at = strftime(\'%Y-%m-%dT%H:%M:%fZ\',\'now\') ' +
    'WHERE model_no = ? AND current_version = 0'
  )
};

const reserveUpload = db.transaction((input) => {
  let modelNo;
  let model;

  if (input.modelNo == null) {
    const result = statements.insertModel.run({
      name: input.name,
      category: input.category,
      description: input.description
    });
    modelNo = Number(result.lastInsertRowid);
    model = statements.getModel.get(modelNo);
  } else {
    modelNo = Number(input.modelNo);
    model = statements.getModel.get(modelNo);
    if (!model) throw new Error('指定されたモデル番号が見つかりません。');
  }

  const versionNo = statements.nextVersion.get(modelNo).next_version;
  const modelId = String(modelNo).padStart(8, '0');
  const versionId = String(versionNo).padStart(3, '0');
  const fileName = model.category + '-' + modelId + '-v' + versionId + '.glb';
  const storagePath = path.posix.join('models', modelId, fileName);

  statements.insertVersion.run(
    modelNo, versionNo, fileName, input.originalFilename, storagePath, input.fileSize
  );

  return { modelNo, versionNo, fileName, storagePath, category: model.category };
});

const uploadStorage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, TMP_DIR),
  filename: (_req, _file, callback) => callback(null, crypto.randomUUID() + '.part')
});
const upload = multer({
  storage: uploadStorage,
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 4, parts: 5 },
  fileFilter: (_req, file, callback) => {
    if (!String(file.originalname || '').toLowerCase().endsWith('.glb')) {
      return callback(new Error('拡張子が .glb のファイルを選択してください。'));
    }
    callback(null, true);
  }
});

function nowMs() { return Date.now(); }

function parseCookies(header) {
  const result = Object.create(null);
  for (const part of String(header || '').split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) result[key] = value;
  }
  return result;
}

function safeEqualStrings(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function createSessionToken() {
  const payload = Buffer.from(JSON.stringify({
    expires: nowMs() + SESSION_TTL_MS,
    nonce: crypto.randomBytes(24).toString('base64url')
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return payload + '.' + signature;
}

function validSession(req) {
  const token = parseCookies(req.headers.cookie)[SESSION_COOKIE];
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const payload = parts[0];
  const signature = parts[1];
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!safeEqualStrings(signature, expected)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return Number.isFinite(decoded.expires) && decoded.expires > nowMs();
  } catch {
    return false;
  }
}

function setSessionCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie',
    SESSION_COOKIE + '=' + token +
    '; Path=/; HttpOnly; SameSite=Strict' + secure + '; Max-Age=' + Math.floor(SESSION_TTL_MS / 1000)
  );
}

function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie',
    SESSION_COOKIE + '=; Path=/; HttpOnly; SameSite=Strict' + secure + '; Max-Age=0'
  );
}

function requireAdmin(req, res, next) {
  if (!validSession(req)) return res.status(401).json({ error: 'ログインしてください。' });
  next();
}

function sameOrigin(req, res, next) {
  const origin = req.get('origin');
  if (!origin) return res.status(403).json({ error: 'Originが確認できません。' });
  try {
    const parsed = new URL(origin);
    if (parsed.host !== req.get('host')) {
      return res.status(403).json({ error: '別のサイトからの操作は許可されていません。' });
    }
  } catch {
    return res.status(403).json({ error: 'Originが正しくありません。' });
  }
  next();
}

const loginAttempts = new Map();
function loginRateLimit(req, res, next) {
  const key = req.ip || 'unknown';
  const record = loginAttempts.get(key);
  if (record && record.blockedUntil > nowMs()) {
    const seconds = Math.ceil((record.blockedUntil - nowMs()) / 1000);
    return res.status(429).json({ error: 'ログイン試行が多すぎます。' + seconds + '秒後に再試行してください。' });
  }
  next();
}
setInterval(() => {
  const now = nowMs();
  for (const [key, record] of loginAttempts.entries()) {
    if (record.blockedUntil < now && record.windowStarted < now - 15 * 60 * 1000) loginAttempts.delete(key);
  }
}, 5 * 60 * 1000).unref();

function formatVersion(version) {
  return {
    version_no: version.version_no,
    file_name: version.file_name,
    original_filename: version.original_filename,
    file_size_bytes: version.file_size_bytes,
    sha256: version.sha256,
    status: version.status,
    created_at: version.created_at,
    completed_at: version.completed_at,
    download_url: version.status === 'ready' ? '/files/' + encodeURIComponent(version.file_name) : null
  };
}

function formatModel(model, versions) {
  const current = versions.find((v) => v.version_no === model.current_version && v.status === 'ready') || null;
  return {
    model_no: model.model_no,
    model_id: 'YM-' + String(model.model_no).padStart(8, '0'),
    name: model.name,
    category: model.category,
    description: model.description,
    current_version: model.current_version,
    status: model.status,
    is_active: Boolean(model.is_active),
    created_at: model.created_at,
    updated_at: model.updated_at,
    current: current ? formatVersion(current) : null,
    versions: versions.map(formatVersion)
  };
}

function escapeLike(value) {
  return String(value).replace(/[\\%_]/g, '\\$&');
}

async function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  for await (const chunk of fs.createReadStream(filePath)) hash.update(chunk);
  return hash.digest('hex');
}

async function validateGlb(file) {
  if (!file || !file.path) throw new Error('GLBファイルがありません。');
  if (file.size < 12) throw new Error('ファイルサイズが小さすぎます。');
  const handle = await fsp.open(file.path, 'r');
  try {
    const header = Buffer.alloc(12);
    const readResult = await handle.read(header, 0, 12, 0);
    if (readResult.bytesRead !== 12 || header.toString('ascii', 0, 4) !== 'glTF') {
      throw new Error('GLBヘッダー（glTF）が確認できません。');
    }
    if (header.readUInt32LE(4) !== 2) throw new Error('GLB version 2 のファイルを選択してください。');
    if (header.readUInt32LE(8) !== file.size) {
      throw new Error('GLB内部のファイル長と実際のサイズが一致しません。');
    }
  } finally {
    await handle.close();
  }
}

function uploadHandler(isVersion) {
  return [
    requireAdmin,
    sameOrigin,
    upload.single('file'),
    async (req, res, next) => {
      let reservation = null;
      let finalPath = null;
      try {
        const file = req.file;
        if (!file) throw new Error('GLBファイルを選択してください。');
        await validateGlb(file);

        const category = isVersion ? undefined : String(req.body.category || 'other').toLowerCase();
        if (!isVersion && !CATEGORIES.has(category)) throw new Error('カテゴリが正しくありません。');

        const name = String(req.body.name || '').trim();
        const description = String(req.body.description || '').trim();
        if (!isVersion && (name.length < 1 || name.length > 120)) {
          throw new Error('モデル名は1〜120文字で入力してください。');
        }
        if (description.length > 1000) throw new Error('説明は1000文字以内にしてください。');

        reservation = reserveUpload({
          modelNo: isVersion ? Number(req.params.modelNo) : null,
          name,
          category,
          description,
          originalFilename: String(file.originalname || 'model.glb').slice(0, 255),
          fileSize: file.size
        });

        const modelId = String(reservation.modelNo).padStart(8, '0');
        const targetDirectory = path.join(MODELS_DIR, modelId);
        finalPath = path.join(targetDirectory, reservation.fileName);
        await fsp.mkdir(targetDirectory, { recursive: true });
        await fsp.rename(file.path, finalPath);

        const checksum = await sha256File(finalPath);
        statements.completeVersion.run(file.size, checksum, reservation.modelNo, reservation.versionNo);
        statements.completeModel.run(reservation.versionNo, reservation.modelNo);

        const publicBase = req.protocol + '://' + req.get('host');
        return res.status(201).json({
          ok: true,
          model_no: reservation.modelNo,
          model_id: 'YM-' + String(reservation.modelNo).padStart(8, '0'),
          version_no: reservation.versionNo,
          file_name: reservation.fileName,
          file_size_bytes: file.size,
          sha256: checksum,
          download_url: publicBase + '/files/' + encodeURIComponent(reservation.fileName)
        });
      } catch (error) {
        if (reservation) {
          try {
            statements.failVersion.run(reservation.modelNo, reservation.versionNo);
            statements.failModel.run(reservation.modelNo);
          } catch (dbError) {
            console.error('Failed to mark incomplete upload:', dbError);
          }
        }
        if (finalPath) await fsp.rm(finalPath, { force: true }).catch(() => {});
        if (req.file && req.file.path) await fsp.rm(req.file.path, { force: true }).catch(() => {});
        next(error);
      }
    }
  ];
}

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.path.startsWith('/files/') || req.path.startsWith('/api/public/')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Range, Content-Type');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Length, Content-Range, Accept-Ranges, ETag');
  }
  if (req.method === 'OPTIONS' && (req.path.startsWith('/files/') || req.path.startsWith('/api/public/'))) {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json({ limit: '32kb' }));
app.use(express.static(PUBLIC_DIR, {
  index: 'index.html',
  etag: true,
  maxAge: '1h',
  setHeaders(res, filePath) {
    if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-store');
  }
}));

app.get('/api/health', (_req, res) => {
  try {
    db.prepare('SELECT 1').get();
    fs.accessSync(DATA_DIR, fs.constants.R_OK | fs.constants.W_OK);
    res.json({ ok: true, service: 'ym-glb-storage', storage: 'local-persistent-disk' });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(503).json({ ok: false });
  }
});

app.post('/api/admin/login', loginRateLimit, sameOrigin, (req, res) => {
  const password = String(req.body && req.body.password || '');
  if (!safeEqualStrings(password, ADMIN_PASSWORD)) {
    const key = req.ip || 'unknown';
    const current = loginAttempts.get(key) || { count: 0, windowStarted: nowMs(), blockedUntil: 0 };
    current.count += 1;
    if (current.count >= 5) {
      current.blockedUntil = nowMs() + 15 * 60 * 1000;
      current.count = 0;
      current.windowStarted = nowMs();
    }
    loginAttempts.set(key, current);
    return res.status(401).json({ error: 'パスワードが正しくありません。' });
  }
  loginAttempts.delete(req.ip || 'unknown');
  setSessionCookie(res, createSessionToken());
  res.json({ ok: true });
});

app.get('/api/admin/me', (req, res) => {
  res.json({ authenticated: validSession(req) });
});

app.post('/api/admin/logout', requireAdmin, sameOrigin, (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/admin/stats', requireAdmin, (_req, res) => {
  const models = db.prepare('SELECT COUNT(*) AS count FROM models').get().count;
  const active = db.prepare("SELECT COUNT(*) AS count FROM models WHERE is_active = 1 AND status = 'ready'").get().count;
  const versions = db.prepare("SELECT COUNT(*) AS count FROM versions WHERE status = 'ready'").get().count;
  const bytes = db.prepare("SELECT COALESCE(SUM(file_size_bytes), 0) AS bytes FROM versions WHERE status = 'ready'").get().bytes;
  let disk = { total_bytes: 0, free_bytes: 0 };
  try {
    const info = fs.statfsSync(DATA_DIR);
    disk = {
      total_bytes: Number(info.bsize) * Number(info.blocks),
      free_bytes: Number(info.bsize) * Number(info.bavail)
    };
  } catch (error) {
    console.warn('Disk usage is unavailable:', error.message);
  }
  res.json({ models, active, versions, stored_bytes: Number(bytes), disk });
});

function getModelRows(options) {
  const where = [];
  const params = [];
  if (options.activeOnly) where.push("m.is_active = 1 AND m.status = 'ready'");
  if (options.category) {
    where.push('m.category = ?');
    params.push(options.category);
  }
  if (options.search) {
    where.push("m.name LIKE ? ESCAPE '\\'");
    params.push('%' + escapeLike(options.search) + '%');
  }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const total = db.prepare('SELECT COUNT(*) AS count FROM models m ' + whereSql).get(...params).count;
  const rows = db.prepare(
    'SELECT m.* FROM models m ' + whereSql +
    ' ORDER BY m.model_no DESC LIMIT ? OFFSET ?'
  ).all(...params, options.pageSize, options.page * options.pageSize);
  const getVersions = db.prepare('SELECT * FROM versions WHERE model_no = ? ORDER BY version_no DESC');
  const data = rows.map((model) => formatModel(model, getVersions.all(model.model_no)));
  return { total, data };
}

app.get('/api/admin/models', requireAdmin, (req, res) => {
  const page = Math.max(0, Number.parseInt(req.query.page || '0', 10) || 0);
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(req.query.limit || '30', 10) || 30));
  const search = String(req.query.search || '').trim().slice(0, 120);
  const category = CATEGORIES.has(String(req.query.category || '')) ? String(req.query.category) : '';
  const result = getModelRows({ page, pageSize, search, category, activeOnly: false });
  res.json({ total: result.total, data: result.data, page, page_size: pageSize });
});

app.post('/api/admin/models', ...uploadHandler(false));
app.post('/api/admin/models/:modelNo/versions', ...uploadHandler(true));

app.patch('/api/admin/models/:modelNo', requireAdmin, sameOrigin, (req, res) => {
  const modelNo = Number(req.params.modelNo);
  const isActive = req.body && req.body.is_active;
  if (!Number.isSafeInteger(modelNo) || modelNo < 1 || typeof isActive !== 'boolean') {
    return res.status(400).json({ error: '更新内容が正しくありません。' });
  }
  const result = db.prepare(
    "UPDATE models SET is_active = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE model_no = ?"
  ).run(isActive ? 1 : 0, modelNo);
  if (!result.changes) return res.status(404).json({ error: 'モデルが見つかりません。' });
  res.json({ ok: true });
});

app.get('/api/public/models', (req, res) => {
  const page = Math.max(0, Number.parseInt(req.query.page || '0', 10) || 0);
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(req.query.limit || '50', 10) || 50));
  const search = String(req.query.search || '').trim().slice(0, 120);
  const category = CATEGORIES.has(String(req.query.category || '')) ? String(req.query.category) : '';
  const result = getModelRows({ page, pageSize, search, category, activeOnly: true });
  const base = req.protocol + '://' + req.get('host');
  const data = result.data.map((model) => ({
    id: model.model_no,
    model_id: model.model_id,
    name: model.name,
    category: model.category,
    description: model.description,
    version: model.current_version,
    file_name: model.current ? model.current.file_name : null,
    file_size_bytes: model.current ? model.current.file_size_bytes : 0,
    url: model.current ? base + model.current.download_url : null
  }));
  res.json({ data, total: result.total, page, page_size: pageSize });
});

app.get('/api/public/models/:modelNo', (req, res) => {
  const modelNo = Number(req.params.modelNo);
  if (!Number.isSafeInteger(modelNo) || modelNo < 1) return res.status(400).json({ error: 'モデル番号が正しくありません。' });
  const model = statements.getModel.get(modelNo);
  if (!model || !model.is_active || model.status !== 'ready') return res.status(404).json({ error: 'モデルが見つかりません。' });
  const versions = db.prepare(
    "SELECT * FROM versions WHERE model_no = ? AND status = 'ready' ORDER BY version_no DESC"
  ).all(modelNo);
  const formatted = formatModel(model, versions);
  const base = req.protocol + '://' + req.get('host');
  res.json({
    id: formatted.model_no,
    model_id: formatted.model_id,
    name: formatted.name,
    category: formatted.category,
    description: formatted.description,
    version: formatted.current_version,
    file_name: formatted.current ? formatted.current.file_name : null,
    url: formatted.current ? base + formatted.current.download_url : null,
    versions: formatted.versions
  });
});

app.get('/files/:fileName', (req, res, next) => {
  const fileName = String(req.params.fileName || '');
  if (!/^[a-z0-9-]+-[0-9]{8}-v[0-9]{3}\.glb$/i.test(fileName)) {
    return res.status(400).json({ error: 'ファイル名が正しくありません。' });
  }
  const record = db.prepare(
    "SELECT storage_path FROM versions WHERE file_name = ? AND status = 'ready'"
  ).get(fileName);
  if (!record) return res.status(404).json({ error: 'GLBファイルが見つかりません。' });
  const absolutePath = path.resolve(DATA_DIR, record.storage_path);
  if (!absolutePath.startsWith(MODELS_DIR + path.sep)) {
    return res.status(400).json({ error: '保存パスが正しくありません。' });
  }
  res.setHeader('Content-Type', 'model/gltf-binary');
  res.setHeader('Content-Disposition', 'inline; filename="' + fileName + '"');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Accept-Ranges', 'bytes');
  res.sendFile(absolutePath, (error) => {
    if (error && !res.headersSent) next(error);
  });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  if (res.headersSent) return;
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'ファイルがアップロード上限を超えています。' });
    }
    return res.status(400).json({ error: 'アップロードを処理できませんでした: ' + error.message });
  }
  const status = error.statusCode || 400;
  res.status(status).json({ error: error.message || '処理に失敗しました。' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('YM GLB Storage listening on port ' + PORT);
  console.log('Persistent data directory: ' + DATA_DIR);
  console.log('Maximum upload size: ' + MAX_UPLOAD_BYTES + ' bytes');
});

process.on('SIGTERM', () => {
  try { db.pragma('wal_checkpoint(TRUNCATE)'); } catch (error) { console.error(error); }
  try { db.close(); } catch (error) { console.error(error); }
  process.exit(0);
});
