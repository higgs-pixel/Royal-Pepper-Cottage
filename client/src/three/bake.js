import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// Joins every still object that shares a material into one, so the graphics chip gets a few large jobs instead of hundreds of small ones.
export function bake(scene) {
  if (globalThis.__noBake) return;
  scene.updateMatrixWorld(true);
  const groups = new Map(), used = [];
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.material.isShaderMaterial || o.material.transparent || o.geometry.attributes.color) return;
    for (let p = o; p; p = p.parent) if (p.userData.live) return;
    const g = o.geometry.clone(), n = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.index) g.setIndex([...Array(n).keys()]);
    g.applyMatrix4(o.matrixWorld);
    if (o.matrixWorld.determinant() < 0) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } }
    const key = o.material.uuid + o.castShadow;
    (groups.get(key) || groups.set(key, { m: o.material, c: o.castShadow, r: o.receiveShadow, l: [] }).get(key)).l.push(g); used.push(o);
  });
  used.forEach((o) => { o.removeFromParent(); o.geometry.dispose(); });
  for (const { m, c, r, l } of groups.values()) { const e = new THREE.Mesh(mergeGeometries(l), m); e.castShadow = c; e.receiveShadow = r; scene.add(e); l.forEach((g) => g.dispose()); }
  scene.traverse((o) => { if (o.isMesh && !o.userData.live && !o.parent?.userData.live) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
}
