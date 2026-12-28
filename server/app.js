import express from 'express';
import helmet from 'helmet';
import compression from 'compression';
import multer from 'multer';
import sharp from 'sharp';
import { rateLimit } from 'express-rate-limit';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createStore } from './store.js';
import { HOTEL, DEFAULT_PASSWORD, quote, fullNights, nightsBetween, addDays } from '../shared/hotel.js';
import { check } from '../shared/content.js';

const isDate = (s) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s + 'T00:00Z').toISOString().startsWith(s);
const todayIST = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
const clean = (s, n) => (typeof s === 'string' ? s.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, n) : '');
const hash = (pw, salt = crypto.randomBytes(16).toString('hex')) => new Promise((ok, no) => crypto.scrypt(String(pw).slice(0, 200), salt, 32, (e, k) => (e ? no(e) : ok(`${salt}:${k.toString('hex')}`))));
const matches = async (pw, saved) => crypto.timingSafeEqual(Buffer.from(await hash(pw, saved.split(':')[0])), Buffer.from(saved));

export async function createApp({ dataDir, dist, adminPassword, limits = true }) {
  const store = createStore(path.join(dataDir, 'cottage.json'), { bookings: [], content: null, password: null });
  await store.load();
  const startHash = await hash(adminPassword || DEFAULT_PASSWORD), content = () => store.get().content || HOTEL, stayOf = (id, c = content()) => c.stays.find((s) => s.id === id);
  const photoDir = path.join(dataDir, 'photos');
  await fs.mkdir(photoDir, { recursive: true });
  const app = express(), sessions = new Map();
  app.disable('x-powered-by');
  app.use(compression());
  app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], imgSrc: ["'self'", 'data:', 'blob:', 'https://royalblackpeppercottage.com', 'https://upload.wikimedia.org'], styleSrc: ["'self'", "'unsafe-inline'"], fontSrc: ["'self'", 'data:'], connectSrc: ["'self'"], upgradeInsecureRequests: null } } }));
  app.use('/api/admin/content', express.json({ limit: '400kb' }));
  app.use(express.json({ limit: '20kb' }));
  const limit = (max, minutes) => (limits ? rateLimit({ windowMs: minutes * 6e4, limit: max, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many tries. Wait a few minutes and try again.' } }) : (q, r, n) => n());

  /* guests */
  app.get('/api/availability', (req, res) => res.json(Object.fromEntries(content().stays.map((s) => [s.id, fullNights(store.get().bookings, s)]))));
  app.get('/api/content', (req, res) => res.set('Cache-Control', 'no-cache').json(content()));
  app.use('/photos', express.static(photoDir, { maxAge: '30d', immutable: true }));
  app.post('/api/enquiries', limit(8, 60), async (req, res) => {
    const b = req.body || {}, stay = stayOf(b.stay), adults = Number(b.adults), children = Number(b.children || 0), name = clean(b.name, 80), phone = clean(b.phone, 24), note = clean(b.note, 500);
    const bad = !stay ? 'Choose a stay.' : !isDate(b.arrive) || !isDate(b.leave) ? 'Choose your arrival and departure days.' : b.arrive < todayIST() ? 'The arrival day has already passed.' : b.leave <= b.arrive ? 'The departure day must be after you arrive.' : nightsBetween(b.arrive, b.leave) > 30 ? 'For stays over 30 nights, please call the cottage.'
      : !Number.isInteger(adults) || !Number.isInteger(children) || adults < 1 || children < 0 || adults + children > stay.max ? `This stay sleeps up to ${stay.max} guests.` : !name ? 'Enter your name.' : !/^\d{10,15}$/.test(phone.replace(/\D/g, '')) ? 'Enter a phone number with at least 10 digits.' : '';
    if (bad) return res.status(400).json({ error: bad });
    const full = new Set(fullNights(store.get().bookings, stay));
    for (let d = b.arrive; d < b.leave; d = addDays(d, 1)) if (full.has(d)) return res.status(409).json({ error: 'Those nights are taken. Choose different days or another stay.' });
    const extraBeds = b.extraBeds === true && children > 0;
    const item = { id: crypto.randomUUID(), ref: 'RBP-' + crypto.randomBytes(3).toString('hex').toUpperCase(), status: 'new', created: new Date().toISOString(), stay: stay.id, stayName: stay.name, arrive: b.arrive, leave: b.leave, adults, children, extraBeds, name, phone, note, ...quote(stay, b.arrive, b.leave, children, extraBeds, content().extraBedChild) };
    await store.update((d) => { d.bookings.push(item); });
    res.status(201).json({ ref: item.ref, nights: item.nights, total: item.total });
  });

  /* owner */
  app.post('/api/admin/login', limit(8, 15), async (req, res) => {
    const saved = store.get().password || startHash;
    if (typeof req.body?.password !== 'string' || !(await matches(req.body.password, saved))) return res.status(401).json({ error: 'That password is not right.' });
    const token = crypto.randomBytes(32).toString('base64url');
    sessions.set(token, Date.now() + 12 * 36e5);
    res.json({ token, weak: await matches(DEFAULT_PASSWORD, saved) });
  });
  const admin = express.Router();
  admin.use((req, res, next) => {
    const t = (req.get('authorization') || '').replace(/^Bearer /, ''), end = sessions.get(t);
    if (!end || end < Date.now()) { sessions.delete(t); return res.status(401).json({ error: 'Sign in again.' }); }
    next();
  });
  admin.get('/bookings', (req, res) => res.json([...store.get().bookings].reverse()));
  admin.patch('/bookings/:id', async (req, res) => {
    const { status } = req.body || {};
    if (!['new', 'confirmed', 'declined'].includes(status)) return res.status(400).json({ error: 'Unknown status.' });
    const out = await store.update((d) => {
      const b = d.bookings.find((x) => x.id === req.params.id);
      if (!b) return [404, 'Booking not found.'];
      if (status === 'confirmed' && b.status !== 'confirmed') {
        const full = new Set(fullNights(d.bookings, stayOf(b.stay, d.content || HOTEL) || { id: b.stay, units: Infinity }));
        for (let n = b.arrive; n < b.leave; n = addDays(n, 1)) if (full.has(n)) return [409, `The night of ${n} is already full.`];
      }
      b.status = status; return null;
    });
    out ? res.status(out[0]).json({ error: out[1] }) : res.json({ ok: true });
  });
  admin.delete('/bookings/:id', async (req, res) => { await store.update((d) => { d.bookings = d.bookings.filter((b) => b.id !== req.params.id); }); res.json({ ok: true }); });
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15e6, files: 12 } });
  // Pictures are re-encoded, which proves they are real pictures and drops location data
  admin.post('/images', upload.array('images', 12), async (req, res) => {
    const added = [];
    for (const f of req.files || []) {
      try {
        const id = crypto.randomUUID(), out = await sharp(f.buffer, { limitInputPixels: 6e7 }).rotate().resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
        await fs.writeFile(path.join(photoDir, id + '.webp'), out.data);
        added.push({ src: `/photos/${id}.webp`, w: out.info.width, h: out.info.height });
      } catch { /* not a picture: left out of the answer */ }
    }
    added.length ? res.status(201).json(added) : res.status(400).json({ error: 'Choose JPG, PNG or WebP pictures.' });
  });
  admin.put('/content', async (req, res) => {
    const { value, errors } = check(req.body);
    if (Object.keys(errors).length) return res.status(400).json({ error: 'Some boxes need fixing before this can be saved.', errors });
    await store.update((d) => { d.content = value; });
    // tidy away pictures nobody uses, leaving a day for ones still being arranged
    const used = JSON.stringify(value);
    for (const f of await fs.readdir(photoDir)) if (!used.includes(f)) { const p = path.join(photoDir, f), st = await fs.stat(p).catch(() => null); if (st && Date.now() - st.mtimeMs > 864e5) await fs.rm(p, { force: true }); }
    res.json(value);
  });
  admin.post('/password', limit(8, 15), async (req, res) => {
    const { current, next } = req.body || {};
    if (typeof current !== 'string' || !(await matches(current, store.get().password || startHash))) return res.status(400).json({ error: 'The current password is not right.' });
    if (typeof next !== 'string' || next.length < 8 || next.length > 200) return res.status(400).json({ error: 'Use at least 8 characters.' });
    if (next === DEFAULT_PASSWORD) return res.status(400).json({ error: 'Choose a password that is not the starting one.' });
    const h = await hash(next);
    await store.update((d) => { d.password = h; });
    const mine = (req.get('authorization') || '').slice(7);
    for (const t of sessions.keys()) if (t !== mine) sessions.delete(t);
    res.json({ ok: true });
  });
  app.use('/api/admin', admin);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

  if (dist) { app.use('/assets', express.static(path.join(dist, 'assets'), { maxAge: '1y', immutable: true })); app.use(express.static(dist, { maxAge: 0 })); app.get('/{*any}', (req, res) => res.sendFile(path.join(dist, 'index.html'))); }
  app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Each picture must be under 15 MB.' : 'Add up to 12 pictures at a time.' });
    if (err.status && err.status < 500) return res.status(err.status).json({ error: 'That request could not be read.' });
    console.error(err); res.status(500).json({ error: 'Something went wrong on the server. Try again.' });
  });
  return app;
}
