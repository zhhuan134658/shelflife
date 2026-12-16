import express from 'express';
import multer from 'multer';
import pg from 'pg';
import { randomUUID, randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';
import { recognizeWithDeepSeek } from './deepseek-ocr.js';

const scrypt = promisify(scryptCallback);
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const app = express();
app.use((req, res, next) => {
  res.set({
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  });
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '100kb' }));
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 }, fileFilter(_req, file, cb) {
  cb(null, ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype));
} });
const baseUrl = (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '');
const fail = (status, message) => Object.assign(new Error(message), { status });
const hash = value => createHash('sha256').update(value).digest('hex');
const fileUrl = id => id ? `${baseUrl}/api/files/${id}` : '';
const fileId = value => {
  if (typeof value !== 'string') return null;
  const match = value.match(/\/api\/files\/([0-9a-f-]{36})$/i);
  return match ? match[1] : null;
};
async function deleteUnusedFiles(uid, ids) {
  if (!ids?.length) return;
  await pool.query(`DELETE FROM files f WHERE f.user_id=$1
    AND f.id=ANY($2::uuid[])
    AND NOT EXISTS (SELECT 1 FROM items i WHERE i.user_id=$1 AND f.id=ANY(i.photo_ids))
    AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id=$1 AND u.avatar_id=f.id)`, [uid, ids]);
}
const dates = row => ({ id: row.id, name: row.name, categoryId: row.category_id, expiryDate: row.expiry_date.toISOString().slice(0, 10), remindDays: row.remind_days, note: row.note, photos: row.photo_ids.map(fileUrl), createdAt: +row.created_at, updatedAt: +row.updated_at });
const settingsDto = row => ({ defaultRemindDays: row.default_remind_days, enableNotify: row.enable_notify, themeId: row.theme_id, customHue: row.custom_hue });
const userDto = row => ({ uid: row.id, username: row.username, nickname: row.nickname, avatar: fileUrl(row.avatar_id), register_date: +row.created_at });

async function passwordHash(password, salt = randomBytes(16).toString('hex')) {
  return `${salt}:${(await scrypt(password, salt, 64)).toString('hex')}`;
}
async function passwordMatches(password, stored) {
  const [salt, expected] = stored.split(':');
  const actual = Buffer.from((await passwordHash(password, salt)).split(':')[1], 'hex');
  const target = Buffer.from(expected, 'hex');
  return actual.length === target.length && timingSafeEqual(actual, target);
}
async function issueSession(user) {
  const token = randomBytes(32).toString('hex');
  const tokenExpired = Date.now() + 7 * 86400000;
  await pool.query('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2,$3)', [hash(token), user.id, new Date(tokenExpired)]);
  return { token, tokenExpired, ...userDto(user) };
}
async function auth(req, _res, next) {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer /i, '');
    const { rows } = await pool.query('SELECT user_id FROM sessions WHERE token_hash=$1 AND expires_at>now()', [hash(token)]);
    if (!rows.length) throw fail(401, '登录已过期，请重新登录');
    req.uid = rows[0].user_id;
    req.tokenHash = hash(token);
    next();
  } catch (e) { next(e); }
}
const route = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

app.get('/api/health', route(async (_req, res) => {
  await pool.query('SELECT 1'); res.json({ ok: true });
}));
app.post('/api/register', route(async (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const nickname = String(req.body.nickname || username).trim();
  if (username.length < 3 || username.length > 40 || password.length < 8 || password.length > 128 || !nickname || nickname.length > 20) throw fail(400, '用户名、密码或昵称格式不正确');
  try {
    const { rows } = await pool.query('INSERT INTO users(id,username,password_hash,nickname) VALUES($1,$2,$3,$4) RETURNING *', [randomUUID(), username, await passwordHash(password), nickname]);
    res.json({ data: await issueSession(rows[0]) });
  } catch (e) { if (e.code === '23505') throw fail(409, '用户名已存在'); throw e; }
}));
app.post('/api/login', route(async (req, res) => {
  const username = String(req.body.username || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const { rows } = await pool.query('SELECT * FROM users WHERE username=$1', [username]);
  if (!rows.length || !await passwordMatches(password, rows[0].password_hash)) throw fail(401, '用户名或密码错误');
  res.json({ data: await issueSession(rows[0]) });
}));
app.get('/api/files/:id', route(async (req, res) => {
  const { rows } = await pool.query('SELECT mime_type,content FROM files WHERE id=$1', [req.params.id]);
  if (!rows.length) throw fail(404, '图片不存在');
  res.type(rows[0].mime_type).set('Cache-Control', 'private, max-age=86400').send(rows[0].content);
}));
app.use('/api', auth);
app.post('/api/logout', route(async (req, res) => { await pool.query('DELETE FROM sessions WHERE token_hash=$1', [req.tokenHash]); res.json({ data: true }); }));
app.get('/api/me', route(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM users WHERE id=$1', [req.uid]);
  res.json({ data: userDto(rows[0]) });
}));
app.patch('/api/me', route(async (req, res) => {
  const nickname = req.body.nickname;
  const avatar = req.body.avatar;
  if (nickname !== undefined && (!String(nickname).trim() || String(nickname).trim().length > 20)) throw fail(400, '昵称不能为空且不得超过20字');
  const avatarId = avatar === undefined ? undefined : fileId(avatar);
  if (avatar !== undefined && avatar && !avatarId) throw fail(400, '头像地址无效');
  if (avatarId) {
    const check = await pool.query('SELECT 1 FROM files WHERE id=$1 AND user_id=$2', [avatarId, req.uid]);
    if (!check.rows.length) throw fail(400, '头像不存在');
  }
  const old = avatar !== undefined ? await pool.query('SELECT avatar_id FROM users WHERE id=$1', [req.uid]) : null;
  const { rows } = await pool.query('UPDATE users SET nickname=COALESCE($2,nickname), avatar_id=CASE WHEN $3 THEN $4 ELSE avatar_id END WHERE id=$1 RETURNING *', [req.uid, nickname?.trim() || null, avatar !== undefined, avatarId]);
  if (avatar !== undefined) await deleteUnusedFiles(req.uid, [old.rows[0]?.avatar_id].filter(Boolean));
  res.json({ data: userDto(rows[0]) });
}));
app.post('/api/files', upload.single('file'), route(async (req, res) => {
  if (!req.file) throw fail(400, '请选择 JPG、PNG、WebP 或 GIF 图片');
  const id = randomUUID();
  await pool.query('INSERT INTO files(id,user_id,mime_type,content) VALUES($1,$2,$3,$4)', [id, req.uid, req.file.mimetype, req.file.buffer]);
  res.json({ data: { url: fileUrl(id) } });
}));
app.post('/api/ocr/recognize', route(async (req, res) => {
  const id = fileId(req.body?.photoUrl);
  if (!id) throw fail(400, '请先上传照片');
  const { rows } = await pool.query('SELECT mime_type,content FROM files WHERE id=$1 AND user_id=$2', [id, req.uid]);
  if (!rows.length) throw fail(404, '照片不存在');
  res.json({ data: await recognizeWithDeepSeek(rows[0].content, rows[0].mime_type) });
}));
app.delete('/api/files/:id', route(async (req, res) => {
  const refs = await pool.query('SELECT 1 FROM items WHERE user_id=$1 AND $2=ANY(photo_ids) UNION ALL SELECT 1 FROM users WHERE id=$1 AND avatar_id=$2', [req.uid, req.params.id]);
  if (refs.rows.length) throw fail(409, '图片仍在使用中');
  await pool.query('DELETE FROM files WHERE id=$1 AND user_id=$2', [req.params.id, req.uid]);
  res.json({ data: true });
}));
app.get('/api/items', route(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM items WHERE user_id=$1 ORDER BY updated_at DESC', [req.uid]);
  res.json({ data: rows.map(dates) });
}));
app.get('/api/items/:id', route(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM items WHERE user_id=$1 AND id=$2', [req.uid, req.params.id]);
  res.json({ data: rows[0] ? dates(rows[0]) : null });
}));
app.put('/api/items/:id', route(async (req, res) => {
  const b = req.body;
  const name = String(b.name || '').trim();
  const expiry = String(b.expiryDate || '');
  const days = Number(b.remindDays);
  const photos = Array.isArray(b.photos) ? b.photos.map(fileId) : [];
  if (!name || name.length > 100 || !/^\d{4}-\d{2}-\d{2}$/.test(expiry) || !Number.isInteger(days) || days < 1 || days > 30 || photos.length > 9 || photos.some(x => !x)) throw fail(400, '物品信息格式不正确');
  if (photos.length) {
    const found = await pool.query('SELECT id FROM files WHERE user_id=$1 AND id=ANY($2::uuid[])', [req.uid, photos]);
    if (found.rows.length !== new Set(photos).size) throw fail(400, '照片不存在');
  }
  const old = await pool.query('SELECT photo_ids FROM items WHERE user_id=$1 AND id=$2', [req.uid, req.params.id]);
  const { rows } = await pool.query(`INSERT INTO items(id,user_id,name,category_id,expiry_date,remind_days,note,photo_ids)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(user_id,id) DO UPDATE SET name=$3,category_id=$4,expiry_date=$5,remind_days=$6,note=$7,photo_ids=$8,updated_at=now() RETURNING *`,
    [req.params.id, req.uid, name, b.categoryId || 'other', expiry, days, String(b.note || '').slice(0, 2000), photos]);
  await deleteUnusedFiles(req.uid, old.rows[0]?.photo_ids || []);
  res.json({ data: dates(rows[0]) });
}));
app.delete('/api/items/:id', route(async (req, res) => { const old = await pool.query('SELECT photo_ids FROM items WHERE user_id=$1 AND id=$2', [req.uid, req.params.id]); await pool.query('DELETE FROM items WHERE user_id=$1 AND id=$2', [req.uid, req.params.id]); await deleteUnusedFiles(req.uid, old.rows[0]?.photo_ids || []); res.json({ data: true }); }));
app.delete('/api/items', route(async (req, res) => { const old = await pool.query('SELECT photo_ids FROM items WHERE user_id=$1', [req.uid]); await pool.query('DELETE FROM items WHERE user_id=$1', [req.uid]); await deleteUnusedFiles(req.uid, old.rows.flatMap(row => row.photo_ids)); res.json({ data: true }); }));
app.get('/api/settings', route(async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM settings WHERE user_id=$1', [req.uid]);
  res.json({ data: rows.length ? settingsDto(rows[0]) : { defaultRemindDays: 7, enableNotify: true, themeId: 'teal', customHue: null } });
}));
app.patch('/api/settings', route(async (req, res) => {
  const b = req.body;
  if (b.defaultRemindDays !== undefined && (!Number.isInteger(b.defaultRemindDays) || b.defaultRemindDays < 1 || b.defaultRemindDays > 30)) throw fail(400, '提醒天数无效');
  if (b.enableNotify !== undefined && typeof b.enableNotify !== 'boolean') throw fail(400, '提醒开关无效');
  if (b.customHue !== undefined && (!Number.isInteger(b.customHue) || b.customHue < 0 || b.customHue > 360)) throw fail(400, '主题色无效');
  if (b.themeId !== undefined && !['teal','blue','purple','rose','amber','indigo','custom'].includes(b.themeId)) throw fail(400, '主题无效');
  await pool.query(`INSERT INTO settings(user_id) VALUES($1) ON CONFLICT(user_id) DO NOTHING`, [req.uid]);
  const updated = await pool.query(`UPDATE settings SET default_remind_days=COALESCE($2,default_remind_days), enable_notify=COALESCE($3,enable_notify), theme_id=COALESCE($4,theme_id), custom_hue=COALESCE($5,custom_hue) WHERE user_id=$1 RETURNING *`, [req.uid, b.defaultRemindDays ?? null, b.enableNotify ?? null, b.themeId ?? null, b.customHue ?? null]);
  res.json({ data: settingsDto(updated.rows[0]) });
}));
app.use((err, _req, res, _next) => { if (!err.status || err.status >= 500) console.error(err); res.status(err.status || 500).json({ message: err.status ? err.message : '服务器错误' }); });

await pool.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
app.listen(process.env.PORT || 3000, '0.0.0.0', () => console.log(`Freshguard API listening on ${process.env.PORT || 3000}`));
