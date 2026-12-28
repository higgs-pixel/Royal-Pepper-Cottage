import { HOTEL, DEFAULT_PASSWORD, quote, fullNights, addDays } from '../../../shared/hotel.js';
import { check } from '../../../shared/content.js';
export const PREVIEW_FILE = import.meta.env.MODE === 'single'; // the one-file preview has no server, so it keeps changes in this browser
export const LOCAL_ONLY = PREVIEW_FILE || (typeof __VERCEL__ !== 'undefined' && __VERCEL__);
export const OWNER_LINK = PREVIEW_FILE ? '#owner' : '/owner';
const fail = (m, extra) => { throw Object.assign(new Error(m), extra); };
async function call(url, { method = 'GET', body, token } = {}) {
  let r;
  try { r = await fetch(url, { method, headers: { ...(body && !(body instanceof FormData) && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) }, body: body instanceof FormData ? body : body && JSON.stringify(body) }); }
  catch { fail('The server can’t be reached. Check your connection and try again.'); }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) fail(data.error || 'That didn’t work. Try again.', { status: r.status, errors: data.errors });
  return data;
}
const server = {
  content: () => call('/api/content'), availability: () => call('/api/availability'), enquire: (b) => call('/api/enquiries', { method: 'POST', body: b }),
  login: (password) => call('/api/admin/login', { method: 'POST', body: { password } }), bookings: (token) => call('/api/admin/bookings', { token }),
  setBooking: (token, id, status) => call('/api/admin/bookings/' + id, { method: 'PATCH', body: { status }, token }), dropBooking: (token, id) => call('/api/admin/bookings/' + id, { method: 'DELETE', token }),
  images: (token, files) => { const f = new FormData(); files.forEach((x) => f.append('images', x)); return call('/api/admin/images', { method: 'POST', body: f, token }); },
  save: (token, content) => call('/api/admin/content', { method: 'PUT', body: content, token }), password: (token, current, next) => call('/api/admin/password', { method: 'POST', body: { current, next }, token }),
};
// The same actions for the preview file
const get = (k, d) => { try { return JSON.parse(localStorage.getItem('rbp-' + k)) ?? d; } catch { return d; } };
const put = (k, v) => { try { localStorage.setItem('rbp-' + k, JSON.stringify(v)); } catch { fail('This browser has no room left. Remove a few photos and save again.'); } };
const signedIn = (t) => t === 'preview' || fail('Sign in again.', { status: 401 });
const local = {
  content: async () => get('content', HOTEL), availability: async () => { const b = get('bookings', []); return Object.fromEntries(HOTEL.stays.map((s) => [s.id, fullNights(b, s)])); },
  enquire: async (b) => { const s = HOTEL.stays.find((x) => x.id === b.stay), r = { ...b, id: String(Date.now()), ref: 'RBP-' + Math.random().toString(16).slice(2, 8).toUpperCase(), status: 'new', stayName: s.name, ...quote(s, b.arrive, b.leave, b.children, b.extraBeds, HOTEL.extraBedChild) }; try { put('bookings', [...get('bookings', []), r]); } catch { /* the preview still shows the message */ } return r; },
  login: async (p) => (p === get('password', DEFAULT_PASSWORD) ? { token: 'preview', weak: p === DEFAULT_PASSWORD } : fail('That password is not right.')), bookings: async (t) => signedIn(t) && get('bookings', []).reverse(),
  setBooking: async (t, id, status) => { signedIn(t); const l = get('bookings', []), b = l.find((x) => x.id === id), s = get('content', HOTEL).stays.find((x) => x.id === b.stay); if (status === 'confirmed' && s) { const f = new Set(fullNights(l.filter((x) => x !== b), s)); for (let n = b.arrive; n < b.leave; n = addDays(n, 1)) if (f.has(n)) fail(`The night of ${n} is already full.`); } b.status = status; put('bookings', l); },
  dropBooking: async (t, id) => signedIn(t) && put('bookings', get('bookings', []).filter((b) => b.id !== id)),
  images: async (t, files) => { signedIn(t); const out = []; for (const f of files) try { const b = await createImageBitmap(f), k = Math.min(1, 1200 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); out.push({ src: c.toDataURL('image/jpeg', 0.76), w: c.width, h: c.height }); } catch { /* not a picture */ } return out.length ? out : fail('Choose JPG, PNG or WebP pictures.'); },
  save: async (t, c) => { signedIn(t); const { value, errors } = check(c, { data: true }); if (Object.keys(errors).length) fail('Some boxes need fixing before this can be saved.', { errors }); put('content', value); return value; },
  password: async (t, cur, next) => { signedIn(t); if (cur !== get('password', DEFAULT_PASSWORD)) fail('The current password is not right.'); if (next.length < 8) fail('Use at least 8 characters.'); put('password', next); },
};
export const api = LOCAL_ONLY ? local : server;
export const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
export const showDate = (iso, o = { weekday: 'short', day: 'numeric', month: 'short' }) => new Date(iso + 'T12:00').toLocaleDateString('en-IN', o);
export const message = (b, q, ref) => { const s = HOTEL.stays.find((x) => x.id === b.stay); return `Hello ${HOTEL.name},\nI would like to book a stay.\n\nReference: ${ref}\nStay: ${s.name}\nArrive: ${showDate(b.arrive)}\nLeave: ${showDate(b.leave)} (${q.nights} night${q.nights > 1 ? 's' : ''})\nGuests: ${b.adults} adult${b.adults > 1 ? 's' : ''}${b.children ? `, ${b.children} child${b.children > 1 ? 'ren' : ''}` : ''}${b.extraBeds ? ' with extra bed' : ''}\nEstimate shown: ${inr(q.total)}${b.note ? `\nNote: ${b.note}` : ''}\n\nName: ${b.name}\nPhone: ${b.phone}`; };
