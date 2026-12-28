import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createApp } from './app.js';
import { addDays, HOTEL } from '../shared/hotel.js';
const day = (n) => addDays(new Date().toISOString().slice(0, 10), n);
const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'rbp-'));
const server = (await createApp({ dataDir: dir, limits: false })).listen(0);
const url = `http://127.0.0.1:${server.address().port}`;
test.after(async () => { server.close(); await fs.rm(dir, { recursive: true }); });
const call = async (p, method = 'GET', body, token) => { const r = await fetch(url + p, { method, headers: { ...(body && !(body instanceof FormData) && { 'content-type': 'application/json' }), ...(token && { authorization: 'Bearer ' + token }) }, body: body instanceof FormData ? body : body && JSON.stringify(body) }); return [r.status, await r.json()]; };
const good = { stay: 'family', arrive: day(10), leave: day(13), adults: 2, children: 1, extraBeds: true, name: 'Asha', phone: '90000 00000' };
let token;
test('accepts an enquiry and prices it on the server', async () => { const [s, b] = await call('/api/enquiries', 'POST', { ...good, total: 1 }); assert.equal(s, 201); assert.equal(b.total, 3 * 4500 + 3 * 500); });
test('rejects bad input', async () => { for (const x of [{ stay: 'x' }, { arrive: day(-3) }, { leave: day(10) }, { adults: 9 }, { adults: 1.5 }, { name: ' ' }, { phone: '12' }, { arrive: '2027-02-31' }]) assert.equal((await call('/api/enquiries', 'POST', { ...good, ...x }))[0], 400, JSON.stringify(x)); });
test('owner pages need the password', async () => { assert.equal((await call('/api/admin/bookings'))[0], 401); assert.equal((await call('/api/admin/login', 'POST', { password: 'wrong' }))[0], 401); const [s, b] = await call('/api/admin/login', 'POST', { password: 'owner123' }); assert.equal(s, 200); token = b.token; });
test('a confirmed booking blocks its nights, and the leaving day stays free', async () => {
  const [, list] = await call('/api/admin/bookings', 'GET', null, token);
  assert.equal((await call('/api/admin/bookings/' + list[0].id, 'PATCH', { status: 'confirmed' }, token))[0], 200);
  assert.deepEqual((await call('/api/availability'))[1].family, [day(10), day(11), day(12)]);
  assert.equal((await call('/api/enquiries', 'POST', good))[0], 409);
  assert.equal((await call('/api/enquiries', 'POST', { ...good, arrive: day(13), leave: day(14) }))[0], 201);
});
test('the starting content passes its own checks and can be edited', async () => {
  const [s, saved] = await call('/api/admin/content', 'PUT', HOTEL, token); assert.equal(s, 200, JSON.stringify(saved)); assert.deepEqual(saved.stays, HOTEL.stays);
  const c = structuredClone(saved); c.stays[1].rate = 5000; c.extraBedChild = 700; c.extra = 'dropped';
  c.stays.push({ ...c.stays[0], id: 'room-abc', name: 'Attic', units: 1 });
  assert.equal((await call('/api/admin/content', 'PUT', c, token))[0], 200);
  const [, pub] = await call('/api/content'); assert.equal(pub.stays[1].rate, 5000); assert.equal(pub.extra, undefined);
  assert.equal((await call('/api/enquiries', 'POST', { ...good, arrive: day(20), leave: day(22) }))[1].total, 2 * 5000 + 2 * 700);
  assert.equal((await call('/api/enquiries', 'POST', { ...good, stay: 'room-abc', children: 0, arrive: day(20), leave: day(22) }))[0], 201);
});
test('unsafe or broken content is refused', async () => {
  for (const f of [(c) => { c.stays = []; }, (c) => { c.stays[0].rate = -1; }, (c) => { c.stays[0].rate = ''; }, (c) => { c.maps = 'javascript:alert(1)'; }, (c) => { c.rooms[0].photo.src = 'https://evil.example/x.jpg'; }, (c) => { c.places[0].link = 'data:text/html,x'; }, (c) => { c.name = ''; }, (c) => { c.captions.pop(); }]) { const c = structuredClone(HOTEL); f(c); const [s, b] = await call('/api/admin/content', 'PUT', c, token); assert.equal(s, 400, f.toString()); assert.ok(Object.keys(b.errors).length); }
  assert.equal((await call('/api/admin/content', 'PUT', HOTEL))[0], 401);
});
test('pictures: real ones in, other files out', async () => {
  const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#123' } }).png().toBuffer(), f = new FormData();
  f.append('images', new Blob([png]), 'a.png'); f.append('images', new Blob(['<script>']), 'b.png');
  const [s, b] = await call('/api/admin/images', 'POST', f, token); assert.equal(s, 201); assert.equal(b.length, 1); assert.equal(b[0].w, 40);
  assert.equal((await fetch(url + b[0].src)).headers.get('content-type'), 'image/webp');
  const c = structuredClone(HOTEL); c.rooms.unshift({ photo: b[0], caption: 'New' }); assert.equal((await call('/api/admin/content', 'PUT', c, token))[0], 200);
});
test('the owner can change the password', async () => {
  assert.equal((await call('/api/admin/login', 'POST', { password: 'owner123' }))[1].weak, true);
  assert.equal((await call('/api/admin/password', 'POST', { current: 'nope', next: 'pepper-hill-20' }, token))[0], 400);
  assert.equal((await call('/api/admin/password', 'POST', { current: 'owner123', next: 'pepper-hill-20' }, token))[0], 200);
  assert.equal((await call('/api/admin/login', 'POST', { password: 'owner123' }))[0], 401);
  assert.equal((await call('/api/admin/login', 'POST', { password: 'pepper-hill-20' }))[1].weak, false);
});
