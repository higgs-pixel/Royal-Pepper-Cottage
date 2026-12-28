import * as THREE from 'three';
// A compact family SUV, about 4.3 m long, modelled from scratch. +z is forward.
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// Skins a smooth surface over cross-sections: [z, half width at base, half width at top, y base, y top]
function loft(st, n = 46, m = 40, pow = 5) {
  const pos = [], ix = [], at = (u) => { const f = u * (st.length - 1), i = Math.min(st.length - 2, Math.floor(f)), t = f - i, g = (k) => st[Math.min(st.length - 1, Math.max(0, k))]; return st[0].map((_, k) => cr(g(i - 1)[k], g(i)[k], g(i + 1)[k], g(i + 2)[k], t)); };
  for (let i = 0; i <= n; i++) { const [z, wb, wt, y0, y1] = at(i / n), cy = (y0 + y1) / 2, hy = (y1 - y0) / 2; for (let j = 0; j < m; j++) { const a = (j / m) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), sx = Math.sign(c) * Math.abs(c) ** (2 / pow), sy = Math.sign(s) * Math.abs(s) ** (2 / pow), w = wb + (wt - wb) * (sy * 0.5 + 0.5); pos.push(sx * w, cy + sy * hy, z); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m), c = a + m, d = b + m; ix.push(a, b, c, b, d, c); }
  for (const e of [0, n]) { const c = pos.length / 3, [z, , , y0, y1] = at(e / n); pos.push(0, (y0 + y1) / 2, z); for (let j = 0; j < m; j++) { const a = e * m + j, b = e * m + ((j + 1) % m); e ? ix.push(a, b, c) : ix.push(b, a, c); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function createCar(env) {
  const S = (color, o = {}) => new THREE.MeshStandardMaterial({ color, envMap: env, envMapIntensity: 0.16, ...o }), G = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: '#8e9698', metalness: 0.45, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.05, envMap: env, envMapIntensity: 0.13, side: 2 });
  const glass = S('#0b1114', { roughness: 0.06, metalness: 0.4, envMapIntensity: 0.26, side: 2 }), trim = S('#121516', { roughness: 0.62, envMapIntensity: 0.07 }), chrome = S('#cfd4d6', { metalness: 1, roughness: 0.16 }), rubber = S('#0d0e0f', { roughness: 0.9, envMapIntensity: 0.05 }), alloy = S('#a9b0b4', { metalness: 0.95, roughness: 0.24 }), gap = S('#0a0c0d', { roughness: 1, envMapIntensity: 0 });
  const lit = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }), head = lit('#fff3d8', 3), drl = lit('#eaf2ff', 2.2), tail = lit('#ff1d12', 1.6), amber = lit('#ff9a2a', 0.7), plate = S('#a8a698', { roughness: 0.6 });
  const add = (g, m, x = 0, y = 0, z = 0, r) => { const e = new THREE.Mesh(g, m); e.position.set(x, y, z); if (r) e.rotation.set(...r); G.add(e); return e; }, box = (w, h, d, m, x, y, z, r) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, r);
  const both = (f) => { f(1); f(-1); };
  // lower body: rear, doors, sloping bonnet
  add(loft([[-2.14, 0.7, 0.66, 0.46, 0.9], [-2.08, 0.82, 0.78, 0.36, 1.0], [-1.85, 0.88, 0.85, 0.31, 1.06], [-1.35, 0.905, 0.875, 0.28, 1.07], [-0.6, 0.905, 0.875, 0.27, 1.05], [0.3, 0.905, 0.87, 0.27, 1.03], [0.95, 0.9, 0.85, 0.28, 1.02], [1.4, 0.89, 0.81, 0.3, 0.98], [1.8, 0.86, 0.76, 0.33, 0.9], [2.05, 0.79, 0.69, 0.38, 0.8], [2.14, 0.68, 0.58, 0.44, 0.7]], 64, 48, 5.5), paint);
  // cabin glass, painted roof and pillars
  add(loft([[-2.0, 0.76, 0.7, 0.96, 1.05], [-1.86, 0.8, 0.68, 0.96, 1.32], [-1.6, 0.82, 0.67, 0.96, 1.54], [-1.1, 0.83, 0.67, 0.96, 1.6], [-0.4, 0.83, 0.67, 0.96, 1.62], [0.1, 0.83, 0.66, 0.96, 1.57], [0.52, 0.82, 0.68, 0.96, 1.33], [0.98, 0.8, 0.74, 0.96, 1.03]], 44, 40, 6), glass);
  add(loft([[-1.86, 0.6, 0.56, 1.46, 1.5], [-1.72, 0.7, 0.64, 1.52, 1.6], [-1.1, 0.705, 0.65, 1.57, 1.655], [-0.4, 0.705, 0.65, 1.585, 1.67], [0.02, 0.695, 0.64, 1.56, 1.63], [0.16, 0.63, 0.58, 1.52, 1.56]], 30, 28, 4), paint);
  const bar = (a, b, r, m) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), e = add(new THREE.CylinderGeometry(r, r, p.distanceTo(q), 8), m); e.position.copy(p).lerp(q, 0.5); e.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize()); };
  both((s) => {
    bar([s * 0.8, 1.0, 0.95], [s * 0.665, 1.57, 0.1], 0.035, paint); bar([s * 0.845, 1.02, -0.42], [s * 0.69, 1.6, -0.48], 0.034, trim); bar([s * 0.845, 1.03, -1.32], [s * 0.69, 1.58, -1.22], 0.045, paint); bar([s * 0.77, 1.03, -1.98], [s * 0.64, 1.52, -1.68], 0.055, paint);
    bar([s * 0.86, 1.035, 0.9], [s * 0.86, 1.055, -1.9], 0.014, chrome); bar([s * 0.63, 1.71, -0.05], [s * 0.63, 1.7, -1.6], 0.018, chrome); for (const z of [-0.08, -0.8, -1.56]) box(0.03, 0.07, 0.07, trim, s * 0.63, 1.675, z);
    // door gaps, handles, sill, mirror
    for (const z of [0.78, -0.42, -1.18]) box(0.012, 0.6, 0.012, gap, s * 0.9, 0.72, z); for (const z of [-0.24, -1.02]) box(0.03, 0.028, 0.17, chrome, s * 0.905, 0.9, z);
    box(0.05, 0.13, 1.9, trim, s * 0.895, 0.33, 0); box(0.016, 0.05, 1.75, trim, s * 0.912, 0.56, -0.05);
    const mir = add(new THREE.SphereGeometry(0.1, 18, 12), paint, s * 0.99, 1.09, 0.66); mir.scale.set(1.15, 0.8, 0.62); box(0.12, 0.025, 0.05, trim, s * 0.9, 1.05, 0.68);
    // lights
    const h = add(new THREE.SphereGeometry(0.115, 20, 14), head, s * 0.61, 0.76, 2.01); h.scale.set(1.35, 0.62, 0.5); const hs = add(new THREE.SphereGeometry(0.15, 20, 14), trim, s * 0.62, 0.76, 1.975); hs.scale.set(1.45, 0.72, 0.5); box(0.3, 0.022, 0.03, drl, s * 0.63, 0.86, 1.98, [0, s * 0.35, 0]); add(new THREE.SphereGeometry(0.05, 12, 8), amber, s * 0.66, 0.5, 2.06);
    box(0.14, 0.3, 0.05, tail, s * 0.72, 0.86, -2.07, [0, s * 0.4, 0]); box(0.32, 0.035, 0.03, tail, s * 0.5, 0.96, -2.115);
  });
  // grille, bumpers, plates, tailgate
  box(0.86, 0.15, 0.05, gap, 0, 0.72, 2.11); for (let i = 0; i < 4; i++) box(0.84, 0.012, 0.03, chrome, 0, 0.665 + i * 0.037, 2.14); box(1.2, 0.17, 0.06, trim, 0, 0.44, 2.09); box(0.62, 0.05, 0.05, alloy, 0, 0.36, 2.09); box(0.5, 0.11, 0.015, plate, 0, 0.53, 2.155); box(1.4, 0.2, 0.07, trim, 0, 0.44, -2.1); box(0.7, 0.05, 0.05, alloy, 0, 0.35, -2.11); box(0.5, 0.11, 0.015, plate, 0, 0.72, -2.15); box(1.2, 0.04, 0.16, paint, 0, 1.56, -1.86, [0.2, 0, 0]); add(new THREE.ConeGeometry(0.03, 0.13, 8), trim, 0, 1.72, -1.5, [-0.5, 0, 0]);
  // wheels
  const wheels = [], tyre = new THREE.TorusGeometry(0.27, 0.095, 16, 40), flare = new THREE.TorusGeometry(0.425, 0.045, 8, 28, Math.PI);
  for (const s of [1, -1]) for (const z of [1.3, -1.3]) {
    const well = add(new THREE.CylinderGeometry(0.415, 0.415, 0.3, 32), gap, s * 0.768, 0.4, z, [0, 0, Math.PI / 2]); well.scale.y = 1; const f = add(flare, trim, s * 0.9, 0.385, z, [0, Math.PI / 2, 0]); f.scale.z = 1.2;
    const steer = new THREE.Group(); steer.position.set(s * 0.83, 0.365, z); G.add(steer); const spin = new THREE.Group(); steer.add(spin);
    const t = new THREE.Mesh(tyre, rubber); t.rotation.y = Math.PI / 2; t.scale.z = 1.25; spin.add(t); const face = s * 0.085;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.15, 32, 1, true), alloy); rim.rotation.z = Math.PI / 2; spin.add(rim); const back = new THREE.Mesh(new THREE.CircleGeometry(0.23, 28), gap); back.rotation.y = s * Math.PI / 2; back.position.x = s * 0.01; spin.add(back);
    for (let i = 0; i < 5; i++) for (const d of [-0.13, 0.13]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.215, 0.036), alloy), a = (i / 5) * Math.PI * 2 + d; sp.position.set(face, Math.cos(a) * 0.12, Math.sin(a) * 0.12); sp.rotation.x = a; spin.add(sp); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.05, 18), chrome); hub.rotation.z = Math.PI / 2; hub.position.x = face; spin.add(hub); wheels.push({ steer, spin, front: z > 0 });
  }
  return { group: G, tail, move(distance, angle, braking) { for (const w of wheels) { w.spin.rotation.x = distance / 0.365; if (w.front) w.steer.rotation.y = angle; } tail.color.set('#ff1d12').multiplyScalar(1.3 + braking * 3.5); } };
}
