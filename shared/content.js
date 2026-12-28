// Describes everything the owner can edit. The owner page draws its forms from this, and the server checks every save against it.
const text = (label, max = 90, o = {}) => ({ type: 'text', label, max, ...o }), area = (label, max = 260, o = {}) => ({ type: 'text', long: true, label, max, ...o }), num = (label, min, max, o = {}) => ({ type: 'num', label, min, max, ...o }), img = (label) => ({ type: 'img', label }), opt = { optional: true };
export const SCHEMA = {
  stays: { type: 'list', label: 'Rooms and prices', one: 'room', min: 1, max: 8, id: true, fields: { photo: img('Main photo'), name: text('Name', 50), rate: num('Price a night (₹)', 1, 500000), max: num('Sleeps up to', 1, 30), units: num('How many of these you have', 1, 99), size: text('Size', 20, opt), doubleBeds: num('Double beds', 0, 12), sofaBeds: num('Sofa beds', 0, 12), bedText: text('Beds, in words', 80), note: area('Description') } },
  extraBedChild: num('Extra bed for a child, a night (₹)', 0, 20000),
  rooms: { type: 'list', label: 'Room photos', one: 'photo', gallery: true, min: 0, max: 30, fields: { photo: img('Photo'), caption: text('Caption', 80, opt) } },
  grounds: { type: 'list', label: 'Outside photos', one: 'photo', gallery: true, min: 0, max: 30, fields: { photo: img('Photo'), caption: text('Caption', 80, opt) } },
  places: { type: 'list', label: 'Nearby places', one: 'place', min: 0, max: 12, fields: { photo: img('Photo'), name: text('Name', 50), km: num('Distance (km)', 0, 200, { step: 0.1 }), text: area('Description', 220), credit: text('Photo credit', 90, opt), link: { type: 'url', label: 'Photo source link', optional: true } } },
  statement: area('Large sentence after the film', 220),
  captions: { type: 'list', label: 'Words in the opening film', one: 'caption', min: 5, max: 5, fields: { title: text('Title', 40), text: area('Line below', 140) } },
  stats: { type: 'list', label: 'Numbers', one: 'number', min: 0, max: 4, fields: { value: text('Number', 12), label: text('What it means', 50) } },
  facilities: { type: 'list', label: 'Everyone gets', one: 'line', min: 0, max: 24, fields: { label: text('Label', 40), value: text('Detail', 90) } },
  questions: { type: 'list', label: 'Questions', one: 'question', min: 0, max: 20, fields: { q: text('Question', 90), a: area('Answer', 500) } },
  name: text('Name', 60), phone: text('Phone', 24), whatsapp: text('WhatsApp number, digits only with 91 in front', 15, { digits: true }), email: text('Email', 90), address: area('Address', 200), maps: { type: 'url', label: 'Google Maps link' },
  live: { type: 'bool', label: 'The website is official' },
};
const okImage = (s, data) => /^\/photos\/[0-9a-f-]{36}\.webp$/.test(s) || /^https:\/\/(royalblackpeppercottage\.com|upload\.wikimedia\.org)\/[^\s"'<>\\]+$/.test(s) || (data && /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(s));
// Returns a cleaned copy with unknown keys dropped, plus a message for each problem, keyed by its place such as "stays.0.rate"
export function check(input, { data = false } = {}) {
  const errors = {};
  const one = (d, v, at) => {
    if (d.type === 'text') { const s = typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim() : ''; if (!s && !d.optional) errors[at] = 'Fill this in.'; else if (s.length > d.max) errors[at] = `Keep this under ${d.max} characters.`; else if (d.digits && !/^\d{11,15}$/.test(s)) errors[at] = 'Use digits only, such as 919994080165.'; return s; }
    if (d.type === 'num') { const n = typeof v === 'string' && !v.trim() ? NaN : Number(v); if (!Number.isFinite(n) || n < d.min || n > d.max || (!d.step && !Number.isInteger(n))) errors[at] = `Enter a ${d.step ? '' : 'whole '}number from ${d.min} to ${d.max.toLocaleString('en-IN')}.`; return n; }
    if (d.type === 'bool') return v === true;
    if (d.type === 'url') { const s = typeof v === 'string' ? v.trim() : ''; if (!s && d.optional) return ''; if (!/^https:\/\/[^\s"'<>\\]{4,600}$/.test(s)) errors[at] = 'Use a full link that starts with https://'; return s; }
    if (d.type === 'img') { const s = v && typeof v.src === 'string' ? v.src : '', w = Math.round(Number(v?.w)), h = Math.round(Number(v?.h)); if (!okImage(s, data)) errors[at] = 'Add a photo.'; return { src: s, w: w > 0 && w < 20000 ? w : 1600, h: h > 0 && h < 20000 ? h : 1000 }; }
    const l = Array.isArray(v) ? v : []; if (l.length < d.min || l.length > d.max) errors[at] = d.min === d.max ? `There must be ${d.min}.` : `Keep between ${d.min} and ${d.max}.`;
    const seen = new Set();
    return l.slice(0, d.max).map((x, i) => { const o = Object.fromEntries(Object.entries(d.fields).map(([k, f]) => [k, one(f, x?.[k], `${at}.${i}.${k}`)])); if (d.id) { let id = /^[a-z0-9-]{1,40}$/.test(x?.id) ? x.id : ''; if (!id || seen.has(id)) errors[`${at}.${i}.name`] = 'This room could not be saved. Delete it and add it again.'; seen.add(id); o.id = id; } return o; });
  };
  const value = Object.fromEntries(Object.entries(SCHEMA).map(([k, d]) => [k, one(d, input?.[k], k)]));
  return { value, errors };
}
export const blank = (d) => Object.fromEntries([...(d.id ? [['id', 'room-' + Math.random().toString(36).slice(2, 10)]] : []), ...Object.entries(d.fields).map(([k, f]) => [k, f.type === 'num' ? (f.min > 0 ? f.min : 0) : f.type === 'img' ? { src: '', w: 0, h: 0 } : ''])]);
