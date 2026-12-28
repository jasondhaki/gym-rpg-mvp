// Mannequin rig. Metres; figure faces +z, y up, its left side is +x.
// Limb specs are written for the +x side and mirrored for the other unless armR / legR is given.
import * as THREE from '/node_modules/three/build/three.module.js';

const V = (a) => new THREE.Vector3(...a);
const D = Math.PI / 180;
const L = { upper: 0.29, fore: 0.31, thigh: 0.43, shin: 0.42, shoulder: 0.185, hip: 0.095 };

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...extra });
const M = {
  body: mat('#6b6b77'), muscle: mat('#868693'),
  main: mat('#10b981', { emissive: '#10b981', emissiveIntensity: 0.55 }),
  help: mat('#17694f', { emissive: '#0f6e4e', emissiveIntensity: 0.35 }),
  steel: mat('#b9bcc6', { metalness: 0.3, roughness: 0.4 }), plate: mat('#2f3038'), pad: mat('#33343d'), frame: mat('#4a4b56'),
  cable: mat('#d4d4d8'), floor: mat('#18181b', { roughness: 1 }),
};

const sphere = new THREE.SphereGeometry(1, 28, 20);
const mesh = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return o; };
const ell = (parent, pos, scale, name, rotZ = 0, rotX = 0) => {
  const o = mesh(sphere, name ? M.muscle : M.body);
  o.position.set(...pos); o.scale.set(...scale); o.rotation.set(rotX * D, 0, rotZ * D);
  if (name) o.userData.muscle = name;
  parent.add(o); return o;
};
const rbox = (w, h, d, m) => {
  const r = Math.min(w, h, d) * 0.28, s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, 1.5 * Math.PI); s.absarc(x, -y, r, 1.5 * Math.PI, 2 * Math.PI);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -d / 2);
  return mesh(g, m);
};
const cyl = (r, h, m, r2 = r) => mesh(new THREE.CylinderGeometry(r2, r, h, 20), m);

// Orients a group so +y runs from a to b and +z leans towards `front`
const aim = (g, a, b, front) => {
  const y = b.clone().sub(a).normalize();
  const x = y.clone().cross(front);
  if (x.lengthSq() < 1e-8) x.set(1, 0, 0);
  x.normalize();
  g.position.copy(a);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
};

function buildBody(root) {
  const g = (n) => { const o = new THREE.Group(); o.name = n; root.add(o); return o; };
  const b = { pelvis: g('pelvis'), chest: g('chest'), head: g('head'), spine: [0, 1, 2, 3].map((i) => g('sp' + i)), side: {} };

  ell(b.pelvis, [0, 0.005, 0.005], [0.152, 0.112, 0.105]);
  for (const s of [1, -1]) {
    ell(b.pelvis, [s * 0.068, -0.045, -0.062], [0.086, 0.1, 0.082], 'glutes');
    ell(b.pelvis, [s * 0.128, 0.0, -0.01], [0.045, 0.07, 0.065], 'glutes');
  }
  b.spine.forEach((sp, i) => {
    ell(sp, [0, 0, 0], [0.134 + i * 0.005, 0.085, 0.092]);
    for (const s of [1, -1]) {
      ell(sp, [s * 0.034, 0, 0.074], [0.036, 0.031, 0.028], i > 1 ? 'upperabs' : 'lowerabs');
      ell(sp, [s * 0.1, 0, 0.02], [0.046, 0.075, 0.074], 'obliques');
      ell(sp, [s * 0.036, 0, -0.072], [0.036, 0.075, 0.032], 'lowerback');
    }
  });
  // Chest origin sits at the bottom of the ribcage; shoulders are 0.2 above it
  ell(b.chest, [0, 0.09, -0.005], [0.165, 0.16, 0.108]);
  ell(b.chest, [0, 0.19, -0.01], [0.17, 0.06, 0.07]);
  for (const s of [1, -1]) {
    ell(b.chest, [s * 0.075, 0.168, 0.06], [0.084, 0.044, 0.046], 'upperchest', s * 10);
    ell(b.chest, [s * 0.078, 0.122, 0.068], [0.088, 0.047, 0.05], 'midchest', s * 4);
    ell(b.chest, [s * 0.073, 0.078, 0.063], [0.08, 0.042, 0.047], 'lowerchest', s * -10);
    ell(b.chest, [s * 0.128, 0.035, 0.045], [0.03, 0.05, 0.05], 'serratus');
    ell(b.chest, [s * 0.108, 0.065, -0.05], [0.074, 0.15, 0.062], 'lats', s * -14);
    ell(b.chest, [s * 0.05, 0.135, -0.082], [0.048, 0.08, 0.032], 'midback', s * -12);
    ell(b.chest, [s * 0.075, 0.228, -0.03], [0.1, 0.042, 0.05], 'traps', s * -24);
    ell(b.chest, [s * 0.034, 0.02, -0.075], [0.03, 0.06, 0.03], 'lowerback');
  }
  const neck = cyl(0.06, 0.13, M.body, 0.052); neck.position.set(0, 0.275, -0.005); b.chest.add(neck);
  ell(b.head, [0, 0.105, 0.012], [0.078, 0.108, 0.092]);
  ell(b.head, [0, 0.055, 0.04], [0.056, 0.05, 0.058]);

  for (const s of [1, -1]) {
    const p = {}; for (const n of ['delt', 'upper', 'fore', 'hand', 'thigh', 'shin', 'foot']) p[n] = g(n + s);
    // The deltoid group has -y running down the arm, +x outward, +z forward
    ell(p.delt, [s * 0.008, -0.012, 0.034], [0.052, 0.078, 0.046], 'frontdelt');
    ell(p.delt, [s * 0.034, -0.016, 0], [0.046, 0.084, 0.052], 'sidedelt');
    ell(p.delt, [s * 0.008, -0.012, -0.034], [0.052, 0.076, 0.046], 'reardelt');
    ell(p.upper, [0, 0.145, 0], [0.04, 0.165, 0.042]);
    ell(p.upper, [0, 0.165, 0.024], [0.043, 0.102, 0.041], 'biceps');
    ell(p.upper, [0, 0.14, -0.024], [0.049, 0.122, 0.042], 'triceps');
    ell(p.fore, [0, 0.0, 0], [0.038, 0.04, 0.038]);
    ell(p.fore, [0, 0.085, 0], [0.046, 0.112, 0.044], 'forearms');
    ell(p.fore, [0, 0.165, 0], [0.028, 0.1, 0.026]);
    ell(p.hand, [0, 0, 0], [0.036, 0.046, 0.034]);
    ell(p.thigh, [0, 0.19, 0], [0.07, 0.23, 0.074]);
    ell(p.thigh, [s * 0.026, 0.2, 0.032], [0.058, 0.195, 0.06], 'quads');
    ell(p.thigh, [s * -0.026, 0.24, 0.03], [0.05, 0.17, 0.055], 'quads');
    ell(p.thigh, [s * 0.024, 0.22, -0.036], [0.049, 0.18, 0.052], 'hamstrings');
    ell(p.thigh, [s * -0.024, 0.22, -0.034], [0.049, 0.18, 0.052], 'hamstrings');
    ell(p.shin, [0, 0, 0.004], [0.05, 0.055, 0.052]);
    ell(p.shin, [0, 0.2, 0.004], [0.036, 0.23, 0.038]);
    ell(p.shin, [s * 0.02, 0.115, -0.026], [0.039, 0.112, 0.044], 'calves');
    ell(p.shin, [s * -0.02, 0.125, -0.026], [0.039, 0.12, 0.044], 'calves');
    // Foot: +z towards the toes, origin at the ankle
    ell(p.foot, [0, -0.035, 0.06], [0.042, 0.032, 0.125]);
    ell(p.foot, [0, -0.02, -0.015], [0.035, 0.045, 0.045]);
    b.side[s] = p;
  }
  return b;
}

const slerp = (a, b, t) => {
  const x = V(a).normalize(), y = V(b).normalize(), ang = x.angleTo(y);
  if (ang < 1e-4) return a;
  return x.multiplyScalar(Math.sin((1 - t) * ang)).addScaledVector(y, Math.sin(t * ang)).divideScalar(Math.sin(ang)).toArray();
};
const mix = (a, b, t, key) => {
  if (typeof a === 'number') return a + (b - a) * t;
  if (Array.isArray(a)) return ['u', 'f', 'toe', 'pole'].includes(key) ? slerp(a, b, t) : a.map((v, i) => v + (b[i] - v) * t);
  if (a && typeof a === 'object') return Object.fromEntries(Object.keys(a).map((k) => [k, k in b ? mix(a[k], b[k], t, k) : a[k]]));
  return a;
};
export const merge = (a, b) => {
  const out = { ...a };
  for (const k in b) {
    const old = a[k] ?? a[k.replace(/R$/, '')], isObj = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]);
    // Switching a limb between reach targets (at) and direct angles (u, f) replaces it
    out[k] = isObj && old && !(('at' in b[k] && 'u' in old) || ('u' in b[k] && 'at' in old)) ? merge(old, b[k]) : b[k];
  }
  return out;
};

const warnings = new Set();
// Two-bone reach: returns the middle joint and the reachable end
function reach(a, target, l1, l2, pole, label) {
  const d = target.clone().sub(a); let len = d.length();
  if (len > (l1 + l2) * 1.03) warnings.add(`${label} out of reach by ${(len - l1 - l2).toFixed(2)}`);
  len = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(len, (l1 + l2) * 0.999));
  d.normalize();
  const c = (l1 * l1 + len * len - l2 * l2) / (2 * l1 * len);
  const p = pole.clone().addScaledVector(d, -pole.dot(d));
  if (p.lengthSq() < 1e-6) p.set(0, 0, 1).addScaledVector(d, -d.z);
  p.normalize();
  return [a.clone().addScaledVector(d, l1 * c).addScaledVector(p, l1 * Math.sqrt(Math.max(0, 1 - c * c))), a.clone().addScaledVector(d, len)];
}

const euler = (pitch, yaw, roll) => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch * D, yaw * D, roll * D, 'YXZ'));

function applyPose(b, p) {
  const J = { see: [], hand: {}, elbow: {}, shoulder: {}, hip: {}, knee: {}, ankle: {}, toe: {}, foreDir: {} };
  const qp = euler(p.pelvis, p.yaw, p.roll), qc = euler(p.chest, p.yaw + p.twist, p.roll + p.side).multiply(euler(0, p.spin, 0)); // spin turns the ribcage about the spine
  const hip = V(p.hip), up = V([0, 1, 0]);
  b.pelvis.position.copy(hip); b.pelvis.quaternion.copy(qp);
  // Spine: four slices along a curve from pelvis to ribcage
  let at = hip.clone().add(V([0, 0.07, 0]).applyQuaternion(qp));
  b.spine.forEach((sp, i) => {
    const q = qp.clone().slerp(qc, (i + 0.5) / 4);
    sp.position.copy(at); sp.quaternion.copy(q);
    at.add(V([0, 0.052, 0]).applyQuaternion(q));
  });
  const chest = at.clone(); b.chest.position.copy(chest); b.chest.quaternion.copy(qc);
  b.head.position.copy(chest).add(V([0, 0.315, 0]).applyQuaternion(qc));
  b.head.quaternion.copy(euler(p.chest + p.head, p.yaw + p.twist * (1 - p.headFix), p.roll + p.side));
  J.head = b.head.localToWorld(V([0, 0.2, 0])); J.chest = chest; J.hips = hip; J.qc = qc; J.qp = qp;
  J.back = chest.clone().add(V([0, 0.1, -0.12]).applyQuaternion(qc));

  for (const s of [1, -1]) {
    const m = (a) => V([a[0] * s, a[1], a[2]]), g = b.side[s];
    const arm = (s < 0 && p.armR) || p.arm, leg = (s < 0 && p.legR) || p.leg;
    const toWorld = (a, space) => space === 'chest' ? m(a).applyQuaternion(qc).add(chest) : space === 'hip' ? m(a).applyQuaternion(qp).add(hip) : m(a);
    const dirWorld = (a, space) => space === 'chest' ? m(a).applyQuaternion(qc) : space === 'hip' ? m(a).applyQuaternion(qp) : m(a);

    const sh = chest.clone().add(V([s * (L.shoulder - p.pinch * 0.02), 0.2 + p.shrug, (p.reach || 0) - p.pinch * 0.03]).applyQuaternion(qc));
    let el, ha, hint;
    if (arm.u) {
      el = sh.clone().addScaledVector(dirWorld(arm.u, arm.in).normalize(), L.upper);
      ha = el.clone().addScaledVector(dirWorld(arm.f, arm.in).normalize(), L.fore);
      hint = V([0, 0, 1]).applyQuaternion(qc);
    } else {
      const pole = dirWorld(arm.pole || [0.5, -1, -0.3], arm.in);
      [el, ha] = reach(sh, toWorld(arm.at, arm.in), L.upper, L.fore, pole, 'hand' + s);
      hint = pole.negate();
    }
    const ud = el.clone().sub(sh).normalize(), fd = ha.clone().sub(el).normalize();
    const flex = fd.clone().addScaledVector(ud, -fd.dot(ud)).addScaledVector(hint.addScaledVector(ud, -hint.dot(ud)), 0.12);
    aim(g.upper, sh, el, flex); aim(g.fore, el, ha, ud.clone().negate().addScaledVector(flex, 0.1)); aim(g.hand, ha, ha.clone().add(fd), flex);
    const local = ud.clone().applyQuaternion(qc.clone().invert());
    g.delt.position.copy(sh);
    g.delt.quaternion.copy(qc).multiply(new THREE.Quaternion().setFromUnitVectors(V([s * 0.12, -1, 0.02]).normalize(), local));
    J.shoulder[s] = sh; J.elbow[s] = el; J.hand[s] = ha; J.foreDir[s] = fd;

    const hj = hip.clone().add(V([s * L.hip, -0.04, 0]).applyQuaternion(qp));
    let kn, an, toe;
    if (leg.u) {
      kn = hj.clone().addScaledVector(dirWorld(leg.u, leg.in).normalize(), L.thigh);
      an = kn.clone().addScaledVector(dirWorld(leg.f, leg.in).normalize(), L.shin);
    } else [kn, an] = reach(hj, toWorld(leg.at, leg.in), L.thigh, L.shin, dirWorld(leg.pole || [0.25, 0, 1], leg.in), 'foot' + s);
    const td = kn.clone().sub(hj).normalize(), sd = an.clone().sub(kn).normalize();
    const pf = V([0, 0, 1]).applyQuaternion(qp);
    const front = sd.clone().negate().addScaledVector(td, sd.dot(td)).addScaledVector(pf.clone().addScaledVector(td, -pf.dot(td)), 0.15);
    aim(g.thigh, hj, kn, front); aim(g.shin, kn, an, td.clone().addScaledVector(front, 0.3)); (J.shinFront ||= {})[s] = V([0, 0, 1]).applyQuaternion(g.shin.quaternion);
    if (leg.toe) toe = m(leg.toe).normalize();
    else { toe = td.clone().addScaledVector(front, 0.3); toe.addScaledVector(sd, -toe.dot(sd)).normalize().addScaledVector(sd, leg.point || 0).normalize(); }
    // Sole faces away from the shin
    const upFoot = sd.clone().negate().addScaledVector(toe, sd.dot(toe)); if (upFoot.lengthSq() < 0.02) upFoot.copy(front).addScaledVector(toe, -front.dot(toe)); upFoot.normalize();
    g.foot.position.copy(an); g.foot.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(upFoot.clone().cross(toe), upFoot, toe));
    J.hip[s] = hj; J.knee[s] = kn; J.ankle[s] = an; J.toe[s] = an.clone().addScaledVector(toe, 0.17).addScaledVector(upFoot, -0.05); J.shinDir = J.shinDir || {}; J.shinDir[s] = sd;
  }
  J.mid = J.hand[1].clone().add(J.hand[-1]).multiplyScalar(0.5);
  return J;
}

// --- Equipment -----------------------------------------------------------------------------
const rod = (parent, r, m) => { const o = cyl(r, 1, m); parent.add(o); return (a, c) => { o.position.copy(a).add(c).multiplyScalar(0.5); const d = c.clone().sub(a); o.scale.y = Math.max(d.length(), 0.001); o.quaternion.setFromUnitVectors(V([0, 1, 0]), d.normalize()); }; };
const point = (J, ref) => {
  if (Array.isArray(ref)) return V(ref);
  const [n, s] = ref.split(':'); return s ? J[n][+s] : J[n];
};
// Each builder returns an update(J) called every frame; extents feed the camera fit
const PROPS = {
  box: (g, o) => { const m = rbox(...o.s, M[o.m || 'pad']); m.position.set(...o.c); m.rotation.set((o.r || 0) * D, (o.ry || 0) * D, (o.rz || 0) * D); g.add(m); },
  post: (g, o) => rod(g, o.w || 0.022, M[o.m || 'frame'])(V(o.a), V(o.b)),
  // Rod between two body points, e.g. a machine lever or a cable
  link: (g, o) => { const r = rod(g, o.w || 0.006, M[o.m || 'cable']); return (J) => r(point(J, o.a), point(J, o.b)); },
  bar: (g, o) => {
    const h = new THREE.Group(); g.add(h);
    const len = o.len || 1.3, R = o.R ?? 0.17, b = cyl(o.thick || 0.014, o.ez ? 0.001 : len, M.steel); b.rotation.z = Math.PI / 2; h.add(b);
    if (o.ez) { const pts = [[-len / 2, 0], [-0.24, 0], [-0.13, 0.035], [0, 0], [0.13, 0.035], [0.24, 0], [len / 2, 0]].map(([x, y]) => V([x, y, 0])); for (let i = 1; i < pts.length; i++) rod(h, 0.014, M.steel)(pts[i - 1], pts[i]); }
    if (R) for (const s of [1, -1]) for (const [i, k] of [[0, 1], [1, 0.78]]) { const pl = cyl(R * k, 0.035, M.plate); pl.rotation.z = Math.PI / 2; pl.position.x = s * (len / 2 - 0.1 + i * 0.042); h.add(pl); const hub = cyl(R * k * 0.3, 0.039, M.frame); hub.rotation.z = Math.PI / 2; hub.position.copy(pl.position); h.add(hub); }
    const ends = (J) => { h.updateMatrixWorld(); for (const s of [1, -1]) J.see.push([h.localToWorld(V([s * len / 2, 0, 0])), R || 0.02]); };
    return (J) => {
      if (o.on) { const q = o.on === 'hip' ? J.qp : J.qc; h.position.copy(V(o.off).applyQuaternion(q)).add(o.on === 'hip' ? J.hips : J.chest); h.quaternion.copy(q); return ends(J); }
      h.position.copy(J.mid).add(V(o.off || [0, 0, 0]));
      h.quaternion.setFromUnitVectors(V([1, 0, 0]), J.hand[1].clone().sub(J.hand[-1]).normalize());
      ends(J);
    };
  },
  db: (g, o) => {
    const hs = (o.sides || [1, -1]).map((s) => { const h = new THREE.Group(); g.add(h); const b = cyl(0.013, 0.2, M.steel); h.add(b); for (const e of [1, -1]) { const w = cyl(o.R || 0.05, 0.065, M.plate); w.position.y = e * 0.085; h.add(w); const c = cyl(0.02, 0.068, M.frame); c.position.y = e * 0.086; h.add(c); } return [s, h]; });
    return (J) => hs.forEach(([s, h]) => {
      const ax = Array.isArray(o.axis) ? V([o.axis[0] * s, o.axis[1], o.axis[2]]) : o.axis2 ? V(o.axis2) : V([1, 0, 0]);
      const f = J.foreDir[s];
      if (o.neutral) ax.crossVectors(f, V([1, 0, 0])); if (o.tate) ax.crossVectors(f, V([0, 0, 1])); if (o.along) ax.copy(J.foreDir[1]).add(J.foreDir[-1]);
      if (!o.free && !o.along) ax.addScaledVector(f, -ax.dot(f)); if (ax.lengthSq() < 1e-4) ax.set(0, 0, 1);
      h.position.copy(o.mid ? J.mid : J.hand[s]); if (o.off) h.position.add(V(o.off)); h.quaternion.setFromUnitVectors(V([0, 1, 0]), ax.normalize());
    });
  },
  // Cable from a pulley to the hands (or one hand), with a tower behind the pulley
  cable: (g, o) => {
    const line = rod(g, 0.006, M.cable), from = V(o.from), p = cyl(0.045, 0.03, M.frame); p.rotation.z = Math.PI / 2; p.position.copy(from); g.add(p);
    const grip = o.grip, parts = [];
    if (grip === 'rope' || grip === 'v') parts.push(rod(g, 0.014, grip === 'v' ? M.steel : M.cable), rod(g, 0.014, grip === 'v' ? M.steel : M.cable));
    const lift = o.lift ?? 0.1;
    return (J) => {
      const end = o.to ? point(J, o.to).clone() : J.mid.clone();
      if (parts.length) { end.addScaledVector(from.clone().sub(end).normalize(), lift); parts[0](end, J.hand[1]); parts[1](end, J.hand[-1]); }
      line(from, end);
    };
  },
  roller: (g, o) => {
    const c = cyl(o.r || 0.045, o.len || 0.46, M.pad); g.add(c); c.rotation.z = Math.PI / 2;
    return (J) => c.position.copy(J[o.at || 'ankle'][1]).add(J[o.at || 'ankle'][-1]).multiplyScalar(0.5).addScaledVector(J.shinFront[1], (o.back ? -1 : 1) * (o.gap ?? 0.08)).addScaledVector(J.shinDir[1], o.along ?? -0.05);
  },
  wheel: (g, o) => { const w = cyl(0.09, 0.05, M.plate); w.rotation.z = Math.PI / 2; g.add(w); return (J) => w.position.copy(J.mid); },
  plate: (g, o) => { const w = cyl(o.R || 0.12, 0.04, M.plate); g.add(w); const h = cyl(0.035, 0.044, M.frame); g.add(h); return (J) => { for (const x of [w, h]) { x.position.copy(o.at ? point(J, o.at) : J.mid).add(V(o.off || [0, 0, 0])); if (o.axis) x.quaternion.setFromUnitVectors(V([0, 1, 0]), V(o.axis).normalize()); } }; },
  kb: (g) => { const h = new THREE.Group(); g.add(h); const bl = mesh(sphere, M.plate); bl.scale.setScalar(0.085); bl.position.y = 0.13; h.add(bl); const t = mesh(new THREE.TorusGeometry(0.05, 0.013, 10, 24), M.steel); t.position.y = 0.035; h.add(t); return (J) => { h.position.copy(J.mid); h.quaternion.setFromUnitVectors(V([0, 1, 0]), J.foreDir[1].clone().add(J.foreDir[-1]).normalize()); }; },
  // A machine pad or platform that follows a body point
  follow: (g, o) => { const m = rbox(...o.s, M[o.m || 'pad']); m.rotation.set((o.r || 0) * D, 0, 0); g.add(m); return (J) => { m.position.copy(point(J, o.at)); if (o.at2) m.position.add(point(J, o.at2)).multiplyScalar(0.5); m.position.add(V(o.off || [0, 0, 0]).applyQuaternion(o.turn ? J[o.turn] : new THREE.Quaternion())); if (o.turn) m.quaternion.copy(J[o.turn]).multiply(euler(o.r || 0, 0, 0)); }; },
};

const BASE = { hip: [0, 0.95, 0], pelvis: 0, chest: 0, yaw: 0, roll: 0, twist: 0, spin: 0, side: 0, head: 0, headFix: 0, shrug: 0, pinch: 0, reach: 0, arm: { u: [0.12, -1, 0], f: [0.08, -1, 0.12] }, leg: { at: [0.12, 0.08, 0], toe: [0.15, 0, 1] } };

const SIZE = 400;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(SIZE, SIZE); renderer.setPixelRatio(2);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.append(renderer.domElement);

const ease = (t) => t * t * (3 - 2 * t);
function poseAt(keys, phase, hold) {
  const n = keys.length, x = phase * n, i = Math.floor(x) % n, t = Math.min(1, (x - Math.floor(x)) / (1 - hold));
  return mix(keys[i], keys[(i + 1) % n], ease(t));
}

export function setup(spec) {
  warnings.clear();
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#111113');
  scene.add(new THREE.HemisphereLight('#e8ecff', '#3a3a44', 1.5));
  const root = new THREE.Group(); scene.add(root);
  const body = buildBody(root);
  root.traverse((o) => { const n = o.userData.muscle; if (n) o.material = spec.main.includes(n) ? M.main : (spec.help || []).includes(n) ? M.help : M.muscle; });
  const first = merge(BASE, spec.a), keys = [first];
  for (const k of spec.keys || [spec.b]) keys.push(merge(first, k));
  const gear = new THREE.Group(); scene.add(gear);
  const updates = (spec.props || []).map((o) => PROPS[o.t](gear, o)).filter(Boolean);
  const pose = (phase) => {
    const p = poseAt(keys, phase, spec.hold ?? 0.16); let J = applyPose(body, p);
    // Keep a contact point (knee, toe, shoulder...) fixed by moving the whole body
    if (spec.pin) { warnings.clear(); p.hip = V(p.hip).add(V(spec.pin[1])).sub(point(J, spec.pin[0])).toArray(); J = applyPose(body, p); }
 updates.forEach((u) => u(J)); return J; };

  warnings.clear();
  // Fit the camera to everything that moves
  const [az, elv] = spec.cam || [35, 12];
  const dir = V([Math.sin(az * D) * Math.cos(elv * D), Math.sin(elv * D), Math.cos(az * D) * Math.cos(elv * D)]);
  const right = V([0, 1, 0]).cross(dir).normalize(), upv = dir.clone().cross(right);
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  const see = (v, r) => { const x = v.dot(right), y = v.dot(upv); x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
  for (let i = 0; i < 12; i++) { const J = pose(i / 12); for (const k of spec.focus || ['hand', 'elbow', 'shoulder', 'hip', 'knee', 'ankle', 'toe']) if (k !== 'head') for (const s of [1, -1]) see(J[k][s], 0.09); if (!spec.focus || spec.focus.includes('head')) see(J.head, 0.1); if (!spec.focus) J.see.forEach(([v, r]) => see(v, r)); see(J.hips, 0.15); }
  (spec.see || []).forEach((v) => see(V(v), 0.04));
  const half = Math.max(x1 - x0, y1 - y0) / 2 * 1.05, cam = new THREE.PerspectiveCamera(22, 1, 0.1, 50);
  const target = right.clone().multiplyScalar((x0 + x1) / 2).addScaledVector(upv, (y0 + y1) / 2);
  cam.position.copy(target).addScaledVector(dir, half / Math.tan(11 * D) + 0.2); cam.lookAt(target);

  const key = new THREE.DirectionalLight('#ffffff', 2.3); key.position.copy(target).addScaledVector(dir, 2).addScaledVector(right, -1.6).add(V([0, 3, 0])); key.target.position.copy(target); scene.add(key, key.target);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8 }); key.shadow.normalBias = 0.02;
  const rim = new THREE.DirectionalLight('#9fb4ff', 1.6); rim.position.copy(target).addScaledVector(dir, -2).addScaledVector(right, 1.5).add(V([0, 2, 0])); rim.target.position.copy(target); scene.add(rim, rim.target);
  // Low cameras look at the underside of the body, which the main light misses
  if (elv < 5) { const fill = new THREE.DirectionalLight('#ffffff', 1.8); fill.position.copy(target).addScaledVector(dir, 2).add(V([0, -1.2, 0])); fill.target.position.copy(target); scene.add(fill, fill.target); }
  if (spec.floor !== false) { const f = mesh(new THREE.CircleGeometry(1.15, 64), M.floor); f.rotation.x = -Math.PI / 2; f.position.set(...(spec.floorAt || [0, 0, 0])); f.castShadow = false; scene.add(f); }
  return { keys: keys.length, draw(phase) { pose(phase); renderer.render(scene, cam); return renderer.domElement.toDataURL('image/png'); }, warnings: [...warnings] };
}
