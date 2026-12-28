// One entry per exercise. `a` is the start pose, `b` the end pose (or `keys` for longer cycles).
// Poses: hip position, pelvis/chest pitch in degrees (0 upright, 90 face down, -90 face up), and
// limbs as reach targets (at) or segment directions (u upper, f lower). x is outward and is mirrored
// for the other side unless armR / legR is given. main / help name the muscles to highlight.
const rad = Math.PI / 180, cos = (d) => Math.cos(d * rad), sin = (d) => Math.sin(d * rad);
const add = (a, b) => a.map((v, i) => v + b[i]);
// Direction of the spine and of the front of the body at a given pitch; shoulder centre above a hip
const along = (p, k = 1) => [0, cos(p) * k, sin(p) * k], front = (p, k = 1) => [0, -sin(p) * k, cos(p) * k];
const shoulder = (hip, p) => add(hip, along(p, 0.478));

// --- Equipment ---
const box = (c, s, r = 0, m) => ({ t: 'box', c, s, r, m });
const post = (a, b, w = 0.03, m) => ({ t: 'post', a, b, w, m });
const stand = (z, top, x = 0) => box([x, top / 2, z], [0.07, top, 0.07], 0, 'frame');
const bar = { t: 'bar' }, ez = { t: 'bar', ez: 1, len: 0.95, R: 0.11 }, db = { t: 'db' }, hammer = { t: 'db', neutral: 1 }, sideDb = { t: 'db', axis: [0, 0, 1] };
const stick = (len) => ({ t: 'bar', R: 0, len });
// Bench lying under the back at pitch p
const bench = (hip, p, { len = 1.15, k = 0.32, seat = p > -80 } = {}) => {
  const c = add(add(hip, along(p, k)), front(p, -0.155)), far = add(c, along(p, len * 0.36)), near = add(c, along(p, -len * 0.36));
  return [box(c, [0.3, 0.09, seat ? 0.85 : len], 90 + p), stand(far[2], far[1] - 0.03), stand(near[2], near[1] - 0.03),
    ...(seat ? [box(add(hip, [0, -0.155, 0.12]), [0.32, 0.08, 0.34])] : [])];
};
const chestPad = (hip, p, k = 0.25, len = 0.75) => { const c = add(add(hip, along(p, k)), front(p, 0.17)); return [box(c, [0.28, 0.08, len], p - 90), stand(c[2], c[1] - 0.03)]; };
const seat = (y = 0.53, back = true) => [box([0, y - 0.15, 0.06], [0.36, 0.08, 0.42]), stand(0.06, y - 0.18), ...(back ? [box([0, y + 0.3, -0.19], [0.3, 0.07, 0.66], 90), stand(-0.24, y)] : [])];
const tower = (z, top = 1.98, x = 0) => [post([x, 0, z], [x, top, z], 0.035)];
const high = (z, grip, y = 1.95, lift) => [{ t: 'cable', from: [0, y, z], grip, lift }, ...tower(z + 0.12, 2.0)];
const sides = (y, z, x = 1.1, cross = false) => [1, -1].flatMap((s) => [{ t: 'cable', from: [s * x, y, z], to: `hand:${cross ? -s : s}` }, ...tower(z, 2, s * (x + 0.08))]);
const oneCable = (from, to = 'hand:1') => [{ t: 'cable', from, to }, ...tower(from[2], 2, from[0] + Math.sign(from[0]) * 0.08)];
const levers = (x, y, z) => [1, -1].map((s) => ({ t: 'link', a: [s * x, y, z], b: `hand:${s}`, w: 0.02, m: 'frame' }));

// --- Postures ---
const sit = { hip: [0, 0.53, 0], leg: { at: [0.16, 0.08, 0.43], pole: [0.1, 1, 0.6] } };
const lying = { hip: [0, 0.55, 0], pelvis: -90, chest: -90, leg: { at: [0.24, 0.08, 0.36], pole: [0.2, 1, 0.8] } };
const floorBack = { hip: [0, 0.13, 0], pelvis: -90, chest: -90, leg: { at: [0.13, 0.08, 0.42], pole: [0.1, 1, 0.3] } };
const reclined = (p, hip = [0, 0.55, 0]) => ({ hip, pelvis: p, chest: p, leg: { at: [0.22, 0.08, 0.42], pole: [0.2, 1, 0.8] } });
const decline = { hip: [0, 0.78, 0], pelvis: -112, chest: -112, leg: { u: [0.1, 0.3, 1], f: [0, -1, 0.1] } };
const declineGear = [...bench([0, 0.78, 0], -112, { len: 1.2, seat: false }), { t: 'roller' }, post([0, 0, 0.5], [0, 0.6, 0.5])];
const straight = { in: 'hip', u: [0.03, -1, 0], f: [0, -1, 0.01] };
const plank = (shY, ankY = 0.17, z = -0.9) => { const p = Math.acos((shY - ankY) / 1.366) / rad, sh = [0, shY, z + 1.366 * sin(p)]; return { hip: add(sh, along(p, -0.478)), pelvis: p, chest: p, head: -12, leg: { ...straight, toe: [0, -1, 0.3] } }; };
const hinge = (p, y = 0.87, z = -0.2) => ({ hip: [0, y, z], pelvis: p, chest: p, head: -p * 0.4 });
const split = { leg: { at: [0.1, 0.08, 0.2] }, legR: { at: [0.1, 0.12, -0.24], toe: [0.1, -0.35, 1] } };
const kneelBench = { ...hinge(76, 0.92, 0), leg: { at: [0.16, 0.08, -0.12], toe: [0.1, 0, 1] }, legR: { u: [0.2, -1, 0.05], f: [0, 0, -1], toe: [0, -0.1, -1] }, armR: { at: [0.2, 0.52, 0.48], pole: [0.6, 0, -0.4] } };
const sideBench = [box([-0.2, 0.42, 0.14], [0.28, 0.09, 1.15]), stand(0.55, 0.4, -0.2), stand(-0.3, 0.4, -0.2)];
const crossed = { in: 'chest', at: [-0.08, 0.13, 0.17], pole: [0.7, -1, 0.2] }, ears = { in: 'chest', at: [0.1, 0.36, 0], pole: [1, 0.1, 0.1] };
const hang = (w, y = 2.25) => ({ hip: [0, y - 1.04, 0], arm: { at: [w, y, 0], pole: [0.7, -1, -0.2] }, leg: { u: [0.05, -1, 0.05], f: [0, -1, -0.45] } });
const highBar = post([-0.6, 2.25, 0], [0.6, 2.25, 0], 0.018, 'steel');
const down = { u: [0.12, -1, 0], f: [0.08, -1, 0.12] };
const LIE = [62, 24], BACK = [148, 14], PRONE = [46, 2];

// --- Movement families ---
// Press on a bench: hand width, low point as [along the spine, off the chest], elbow direction
const benchPress = (p, w, low, gear, pole = [1, -0.6, 0.5], base = lying) => {
  const pose = p === -90 ? base : p < -90 ? decline : reclined(p), sh = shoulder(pose.hip, p);
  return { cam: LIE, a: { ...pose, arm: { at: add(sh, [w[0], 0.57, 0.03]), pole } }, b: { arm: { at: add(add(add(sh, along(p, low[0])), front(p, low[1])), [w[1], 0, 0]) } },
    props: [...gear, ...(p < -90 ? declineGear : bench(pose.hip, p))] };
};
const fly = (p) => ({ ...benchPress(p, [0, 0], [0, 0], [sideDb]), a: { ...(p === -90 ? lying : reclined(p)), arm: { u: [-0.08, 1, 0], f: [-0.35, 1, 0] } }, b: { arm: { u: [1, 0.08, 0], f: [0.85, 0.5, 0] } } });
const cableFly = (y, a, b, chest = 12) => ({ cam: [22, 10], a: { ...split, chest, pelvis: chest / 2, arm: a }, b: { arm: b }, props: sides(y, -0.15) });
const pushup = (hands, handY, ankY, pole, gear = []) => { const top = plank(handY + 0.57, ankY), z = shoulder(top.hip, top.pelvis)[2]; return { cam: [48, 6], a: { ...top, arm: { at: [hands, handY, z], pole } }, b: plank(handY + 0.2, ankY), props: gear }; };
const squat = (y, z, p, stance = {}) => ({ a: { leg: { at: [0.19, 0.08, 0], toe: [0.35, 0, 1], pole: [0.35, 0, 1], ...stance } }, b: { hip: [0, y, z], pelvis: p, chest: p, head: -p * 0.7 } });
const curl = (o = {}) => ({ cam: [48, 8], a: { arm: { u: [0.06, -1, 0.02], f: [0.06, -1, 0.14], ...o.a } }, b: { arm: { f: [0.02, 0.8, 0.62], ...o.b } }, props: o.props || [bar] });
const alternate = (arm, up, props) => ({ cam: [32, 8], a: { arm, armR: arm }, keys: [{ arm: up }, {}, { armR: up }], hold: 0.05, props });
const preacher = { hip: [0, 0.55, -0.02], pelvis: 6, chest: 14, leg: sit.leg }, preacherPad = [...seat(0.55, false), box([0, 0.8, 0.27], [0.55, 0.07, 0.4], 45), stand(0.32, 0.72)];
const pushdown = (props, o = {}) => ({ cam: [72, 8], a: { pelvis: 8, chest: 10, arm: { u: [0.1, -1, 0.12], f: [-0.22, 0.5, 1], ...o.a }, ...o.pose }, b: { arm: { u: [0.1, -1, 0.06], f: [0.0, -1, 0.16], ...o.b } }, props });
const shrug = (props) => ({ cam: [152, 10], focus: ['hand', 'elbow', 'shoulder', 'head'], a: { arm: down }, b: { shrug: 0.095 }, props });
const lunge = (f, r) => ({ leg: { at: [0.1, 0.08, f] }, legR: { at: [0.1, 0.17, r], toe: [0, -0.8, 0.7] } });
const swap = (l) => ({ leg: l.legR, legR: l.leg });
const stance = { leg: { at: [0.1, 0.08, 0], toe: [0.05, 0, 1], pole: [0.1, 0, 1] }, legR: { at: [0.1, 0.08, 0], toe: [0.05, 0, 1], pole: [0.1, 0, 1] } };

const chest = ['upperchest', 'midchest', 'lowerchest'], press = ['frontdelt', 'triceps'], posterior = ['glutes', 'hamstrings', 'lowerback'], abs = ['upperabs', 'lowerabs'];
const E = {};
const ex = (id, main, help, spec) => { E[id] = { main, help, ...spec }; };

// === CHEST ===
ex('ch_1', chest, press, benchPress(-90, [0.33, 0.33], [-0.1, 0.15], [bar]));
ex('ch_2', ['upperchest'], ['midchest', ...press], benchPress(-50, [0.33, 0.33], [-0.03, 0.17], [bar]));
ex('ch_3', ['lowerchest'], ['midchest', 'triceps'], benchPress(-112, [0.33, 0.33], [-0.14, 0.15], [bar]));
ex('ch_4', ['midchest', 'triceps'], ['frontdelt'], benchPress(-90, [0.19, 0.19], [-0.12, 0.15], [bar], [0.25, -1, 0.8]));
ex('ch_5', ['midchest'], press, { ...benchPress(-90, [0.33, 0.36], [-0.08, 0.24], [bar], [1, -0.8, 0.5], floorBack), props: [bar] });
ex('ch_6', chest, press, benchPress(-90, [0.14, 0.38], [-0.08, 0.14], [db]));
ex('ch_7', ['upperchest'], ['midchest', ...press], benchPress(-50, [0.14, 0.38], [-0.04, 0.16], [db]));
ex('ch_8', ['lowerchest'], ['midchest', 'triceps'], benchPress(-112, [0.14, 0.38], [-0.12, 0.14], [db]));
ex('ch_9', chest, ['frontdelt'], fly(-90));
ex('ch_10', ['upperchest'], ['midchest', 'frontdelt'], fly(-50));
ex('ch_11', ['lowerchest', 'serratus'], ['lats', 'triceps'], { cam: [68, 16], a: { ...lying, hip: [0, 0.5, 0], pelvis: -86, arm: { u: [-0.3, 1, 0], f: [-0.3, 1, 0] } }, b: { arm: { u: [-0.3, 0.28, -1], f: [-0.3, 0.12, -1] } },
  props: [{ t: 'db', sides: [1], mid: 1, along: 1, off: [0, 0, 0], R: 0.06 }, box([0, 0.36, -0.42], [1.1, 0.09, 0.3]), stand(-0.42, 0.33, 0.45), stand(-0.42, 0.33, -0.45)] });
ex('ch_12', ['midchest', 'lowerchest'], ['frontdelt'], cableFly(1.9, { u: [1, 0.12, -0.15], f: [0.8, 0.35, 0.3] }, { u: [0.15, -0.75, 0.7], f: [-0.62, -0.5, 0.65] }));
ex('ch_13', ['upperchest'], ['frontdelt', 'midchest'], cableFly(0.15, { u: [0.6, -1, -0.15], f: [0.55, -1, 0.3] }, { u: [-0.05, 0.02, 1], f: [-0.35, 0.5, 0.8] }, 4));
ex('ch_14', ['lowerchest'], ['midchest', 'triceps'], cableFly(1.95, { u: [1, 0.25, 0], f: [0.6, 0.75, 0.2] }, { u: [0.15, -1, 0.45], f: [-0.3, -1, 0.45] }));
ex('ch_15', ['midchest'], ['frontdelt'], { cam: [30, 16], a: { ...sit, arm: { u: [1, -0.1, 0.05], f: [0.75, 0, 0.6] } }, b: { arm: { u: [0.05, -0.12, 1], f: [-0.4, 0, 1] } }, props: [...seat(), ...levers(0.3, 1.75, -0.15), post([-0.3, 1.75, -0.15], [0.3, 1.75, -0.15]), post([0, 0.6, -0.26], [0, 1.75, -0.2])] });
ex('ch_16', ['midchest'], press, { cam: [45, 14], a: { ...sit, arm: { at: [0.32, 0.94, 0.17], pole: [1, -0.2, -0.6] } }, b: { arm: { at: [0.26, 0.94, 0.57] } }, props: [...seat(), ...levers(0.44, 1.72, 0.1), post([-0.44, 1.72, 0.1], [0.44, 1.72, 0.1]), post([0, 0.6, -0.26], [0, 1.72, 0.1])] });
ex('ch_17', chest, press, { cam: [45, 14], a: { ...sit, arm: { at: [0.3, 0.95, 0.17], pole: [0.8, -0.6, -0.6] } }, b: { arm: { at: [0.16, 1.0, 0.56] } }, props: [...seat(), ...levers(0.5, 0.3, 0.1), post([-0.5, 0.3, 0.1], [0.5, 0.3, 0.1]), { t: 'plate', at: 'hand:1', off: [0.09, -0.1, -0.03], axis: [1, 0, 0], R: 0.1 }, { t: 'plate', at: 'hand:-1', off: [-0.09, -0.1, -0.03], axis: [1, 0, 0], R: 0.1 }] });
ex('ch_18', chest, [...press, 'upperabs'], pushup(0.28, 0.05, 0.17, [1, 0, -0.7]));
ex('ch_19', ['lowerchest'], [...press], pushup(0.28, 0.5, 0.17, [1, 0, -0.7], [box([0, 0.39, 0.32], [0.9, 0.1, 0.34]), stand(0.32, 0.36, 0.35), stand(0.32, 0.36, -0.35)]));
ex('ch_20', ['upperchest'], [...press], pushup(0.28, 0.05, 0.62, [1, 0, -0.7], [box([0, 0.4, -0.95], [0.7, 0.1, 0.34]), stand(-0.95, 0.37, 0.25), stand(-0.95, 0.37, -0.25)]));

// === BACK ===
const pulldown = (a, b, gear, o = {}) => ({ cam: BACK, a: { ...sit, pelvis: -8, chest: -10, arm: a }, b: { chest: -16, pinch: 1, arm: b, ...o }, props: [...gear, ...seat(0.53, false), { t: 'follow', at: 'knee:1', at2: 'knee:-1', off: [0, 0.12, -0.08], s: [0.5, 0.08, 0.1] }] });
ex('bk_1', ['lats'], ['biceps', 'midback', 'reardelt'], { cam: BACK, a: hang(0.34), b: { hip: [0, 1.57, -0.1], pelvis: -4, chest: -12, pinch: 1 }, props: [highBar] });
ex('bk_2', ['lats'], ['biceps', 'midback', 'reardelt'], pulldown({ at: [0.42, 1.54, 0.02], pole: [1, -0.6, -0.1] }, { at: [0.42, 1.13, 0.1], pole: [0.5, -1, -0.35] }, [stick(1.05), { t: 'cable', from: [0, 1.98, 0.12] }]));
ex('bk_3', ['lats', 'midback'], ['biceps'], pulldown({ at: [0.05, 1.55, 0.06], pole: [1, -0.4, 0.4] }, { at: [0.05, 1.02, 0.17], pole: [0.4, -1, -0.5] }, [{ t: 'cable', from: [0, 1.98, 0.12], grip: 'v' }]));
ex('bk_4', ['midback', 'lats'], ['reardelt', 'biceps', 'traps'], pulldown({ at: [0.44, 1.52, -0.04], pole: [1, -0.6, 0] }, { at: [0.44, 1.1, -0.13], pole: [0.5, -1, 0.1] }, [stick(1.05), { t: 'cable', from: [0, 1.98, -0.1] }], { pelvis: 4, chest: 8, head: 16 }));
ex('bk_5', ['lats'], ['triceps', 'reardelt'], { cam: [118, 12], a: { pelvis: 20, chest: 24, hip: [0, 0.93, -0.08], arm: { u: [0.04, 0.4, 1], f: [0, 0.35, 1] } }, b: { pelvis: 10, chest: 12, arm: { u: [0.06, -1, 0.05], f: [0.04, -1, 0.25] } }, props: [stick(0.55), ...high(0.85)] });
ex('bk_6', ['lats'], ['biceps', 'midback'], { cam: [140, 12], a: { ...sit, arm: { at: [0.2, 1.56, 0.08], pole: [1, -0.4, 0] }, armR: { at: [0.17, 0.62, 0.32], pole: [0.6, 0, -1] } }, b: { arm: { at: [0.3, 1.04, 0.1], pole: [0.3, -1, -0.4] }, side: -4 }, props: [{ t: 'cable', from: [0.2, 1.98, 0.12], to: 'hand:1' }, ...seat(0.53, false)] });
ex('bk_7', ['lats', 'biceps'], ['midback', 'forearms'], { cam: [128, 12], a: { ...hang(0.19), arm: { at: [0.19, 2.25, 0], pole: [0.3, -0.6, 1] } }, b: { hip: [0, 1.6, -0.14], pelvis: -4, chest: -10 }, props: [highBar] });
const row = { cam: [128, 24], b: { pinch: 1 } };
ex('bk_8', ['lats', 'midback'], ['biceps', 'reardelt', 'lowerback'], { ...row, a: { ...hinge(62, 0.86, -0.18), arm: { at: [0.27, 0.51, 0.24], pole: [0.4, 1, -0.6] } }, b: { pinch: 1, arm: { at: [0.27, 0.79, 0.12] } }, props: [bar] });
ex('bk_9', ['lats'], ['midback', 'biceps', 'reardelt'], { cam: [112, 20], a: { ...kneelBench, arm: { at: [0.23, 0.47, 0.46], pole: [0.25, 1, -0.6] } }, b: { arm: { at: [0.24, 0.84, 0.16] }, pinch: 0.6 }, props: [sideDb && { t: 'db', axis: [0, 0, 1], sides: [1] }, ...sideBench] });
ex('bk_10', ['midback', 'lats'], ['biceps', 'reardelt'], { cam: [138, 20], a: { hip: [0, 0.42, 0], pelvis: 4, chest: 14, arm: { at: [0.05, 0.72, 0.62], pole: [0.5, -0.6, -0.6] }, leg: { at: [0.13, 0.42, 0.76], pole: [0.1, 1, 0], toe: [0, 1, 0.25] } }, b: { pelvis: -4, chest: -6, pinch: 1, arm: { at: [0.05, 0.66, 0.17] } },
  props: [{ t: 'cable', from: [0, 0.55, 1.3], grip: 'v' }, box([0, 0.27, -0.02], [0.32, 0.08, 0.7]), stand(0, 0.25), box([0, 0.46, 0.87], [0.5, 0.36, 0.05])] });
ex('bk_11', ['midback', 'lats'], ['biceps', 'reardelt', 'lowerback'], { ...row, a: { ...hinge(52, 0.84, -0.22), leg: { at: [0.22, 0.08, 0] }, arm: { at: [0.11, 0.55, 0.26], pole: [0.5, 1, -0.6] } }, b: { pinch: 1, arm: { at: [0.11, 0.84, 0.2] } }, props: [{ t: 'link', a: [0, 0.05, -1.0], b: 'mid', w: 0.016, m: 'steel' }, stick(0.34), { t: 'plate', off: [0, -0.03, 0.08], axis: [0, 0.3, 1], R: 0.17 }] });
ex('bk_12', ['lats'], ['midback', 'reardelt', 'biceps'], { cam: [120, 20], a: { ...hinge(58, 0.84, -0.2), leg: { at: [0.12, 0.08, -0.22] }, legR: { at: [0.12, 0.08, 0.22] }, arm: { at: [0.27, 0.5, 0.26], pole: [0.8, 1, -0.5] }, armR: { at: [0.16, 0.6, 0.32], pole: [0.7, 0.2, -0.6] } }, b: { pinch: 0.6, arm: { at: [0.33, 0.84, 0.1] } }, props: [{ t: 'link', a: [0.27, 0.05, 1.5], b: 'hand:1', w: 0.016, m: 'steel' }, { t: 'plate', at: 'hand:1', off: [0, -0.04, 0.14], axis: [0, -0.35, 1], R: 0.13 }] });
ex('bk_13', ['midback'], ['lats', 'reardelt', 'biceps'], { cam: [128, 28], a: { hip: [0, 0.95, 0], pelvis: 90, chest: 90, arm: { at: [0.3, 0.38, 0.47], pole: [0.5, 1, -0.5] }, leg: { ...straight, point: 0.7 } }, b: { pinch: 1, arm: { at: [0.33, 0.69, 0.36] } }, props: [bar, box([0, 0.79, 0], [0.26, 0.08, 1.45]), stand(0.62, 0.76), stand(-0.6, 0.76)] });
const proneIncline = { hip: [0, 0.74, -0.12], pelvis: 48, chest: 48, head: -15, leg: { at: [0.17, 0.1, -0.6], toe: [0.1, -0.5, 1] } };
ex('bk_14', ['midback'], ['lats', 'reardelt', 'biceps'], { cam: [130, 22], a: { ...proneIncline, arm: { at: [0.27, 0.5, 0.26], pole: [0.5, 1, -0.6] } }, b: { pinch: 1, arm: { at: [0.32, 0.86, 0.1] } }, props: [hammer, ...chestPad(proneIncline.hip, 48)] });
const pull = (y, p, barY, z = -0.33) => ({ cam: [122, 12], a: { hip: [0, y, z], pelvis: p, chest: p, head: -p * 0.45, arm: { at: [0.23, barY, 0.09], pole: [0.2, 0, -1] } }, b: { hip: [0, 0.95, 0], pelvis: 0, chest: -2, head: 0, arm: { at: [0.22, 0.85, 0.13] } }, props: [bar] });
ex('bk_15', posterior, ['quads', 'traps', 'lats', 'forearms'], pull(0.64, 66, 0.22, -0.37));
ex('bk_16', ['midback', 'traps', 'lowerback'], ['glutes', 'hamstrings', 'lats'], { ...pull(0.78, 46, 0.52, -0.24), props: [bar, post([0.45, 0, 0.14], [0.45, 0.49, 0.14]), post([-0.45, 0, 0.14], [-0.45, 0.49, 0.14])] });
const backBar = { in: 'chest', at: [0.3, 0.24, -0.1], pole: [0.3, -1, -0.5] }, barOnBack = { t: 'bar', on: 'chest', off: [0, 0.24, -0.115] };
ex('bk_17', ['lowerback', 'hamstrings'], ['glutes'], { cam: [118, 12], a: { arm: backBar, leg: { at: [0.16, 0.08, 0] } }, b: { ...hinge(80, 0.89, -0.24), head: -20 }, props: [barOnBack] });
ex('bk_18', ['lowerback'], ['glutes', 'hamstrings'], { cam: [118, 12], a: { hip: [0, 0.9, 0], pelvis: 96, chest: 122, head: -5, arm: crossed, leg: { u: [0.05, -0.7, -0.72], f: [0.02, -0.7, -0.72], toe: [0, -0.72, 0.7] } }, b: { pelvis: 48, chest: 46 }, props: [box([0, 0.7, 0.03], [0.34, 0.08, 0.32], -45), post([0, 0, 0.05], [0, 0.68, 0.05]), box([0, 0.1, -0.62], [0.45, 0.05, 0.3], 45), { t: 'roller', back: 1 }, post([0, 0.06, -0.72], [0, 0.6, 0.02], 0.025)] });
ex('bk_19', ['midback', 'lats'], ['biceps', 'reardelt'], { cam: [138, 16], a: { ...sit, chest: 4, arm: { at: [0.2, 0.98, 0.6], pole: [0.8, -0.6, -0.4] } }, b: { pinch: 1, arm: { at: [0.28, 0.92, 0.16] } }, props: [...seat(0.53, false), box([0, 0.92, 0.2], [0.24, 0.07, 0.34], 90), stand(0.24, 0.85), ...levers(0.34, 0.3, 0.75), post([-0.34, 0.3, 0.75], [0.34, 0.3, 0.75])] });
const facePull = { cam: [142, 14], a: { ...split, arm: { at: [0.05, 1.47, 0.58], pole: [1, -0.4, 0] } }, b: { pinch: 1, arm: { at: [0.27, 1.6, 0.17], pole: [1, -0.05, -0.3] } }, props: high(1.2, 'rope', 1.55, 0.14) };
ex('bk_20', ['reardelt', 'midback'], ['traps', 'biceps'], facePull);

// === LEGS ===
const LEG = [48, 10];
const S = (y, z, p, st, arm, props, cam = LEG) => { const q = squat(y, z, p, st); return { cam, a: { ...q.a, arm }, b: q.b, props }; };
ex('lg_1', ['quads', 'glutes'], ['hamstrings', 'lowerback'], S(0.47, -0.27, 36, {}, backBar, [barOnBack]));
ex('lg_2', ['quads'], ['glutes', 'upperabs'], S(0.44, -0.18, 17, {}, { in: 'chest', at: [0.17, 0.25, 0.13], pole: [0.25, 0.1, 1] }, [{ t: 'bar', on: 'chest', off: [0, 0.255, 0.115] }]));
ex('lg_3', ['quads'], ['glutes', 'upperabs'], S(0.42, -0.2, 22, { at: [0.24, 0.08, 0], toe: [0.55, 0, 1], pole: [0.65, 0, 1] }, { in: 'chest', at: [0.045, 0.1, 0.21], pole: [0.5, -1, 0.1] }, [{ t: 'db', sides: [1], mid: 1, free: 1, axis2: [0, 1, 0], R: 0.065 }]));
ex('lg_4', ['quads'], ['glutes'], { cam: [62, 10], a: { hip: [0, 0.95, -0.03], pelvis: -35, chest: -35, head: 15, arm: { in: 'chest', at: [0.27, 0.28, 0.1], pole: [0.5, -1, 0.3] }, leg: { at: [0.17, 0.27, 0.44], toe: [0.15, 0.57, 0.82], pole: [0.2, 0.6, 1] } }, b: { hip: [0, 0.6, 0.21] },
  props: [{ t: 'follow', at: 'chest', turn: 'qc', off: [0, 0.02, -0.17], s: [0.38, 0.8, 0.07] }, box([0, 0.14, 0.5], [0.6, 0.06, 0.45], -35), post([0.27, 0.1, 0.42], [0.27, 1.45, -0.6]), post([-0.27, 0.1, 0.42], [-0.27, 1.45, -0.6]), post([0, 0, -0.5], [0, 1.3, -0.52])] });
ex('lg_5', ['quads', 'glutes'], ['hamstrings', 'calves'], { cam: [66, 12], a: { hip: [0, 0.42, 0], pelvis: -48, chest: -44, head: 20, arm: { at: [0.27, 0.36, 0.08], pole: [0.4, 0, -1] }, leg: { at: [0.14, 0.97, 0.6], pole: [0.3, 1, -0.6], toe: [0.1, 0.7, -0.7] } }, b: { leg: { at: [0.14, 0.72, 0.34] } },
  props: [...bench([0, 0.42, 0], -46), { t: 'follow', at: 'ankle:1', at2: 'ankle:-1', off: [0, 0.09, 0.03], r: 45, s: [0.55, 0.05, 0.42] }, post([0.3, 0.1, -0.05], [0.3, 1.25, 1.05]), post([-0.3, 0.1, -0.05], [-0.3, 1.25, 1.05])] });
ex('lg_6', ['quads', 'glutes'], ['hamstrings'], { cam: [62, 10], a: { hip: [0, 0.92, 0.04], chest: 6, arm: down, leg: { at: [0.1, 0.08, 0.27] }, legR: { at: [0.1, 0.52, -0.58], pole: [0, -1, 0.5], toe: [0, -0.15, -1] } }, b: { hip: [0, 0.55, -0.02], pelvis: 6, chest: 12 }, props: [sideDb, box([0, 0.4, -0.7], [0.7, 0.09, 0.32]), stand(-0.7, 0.37, 0.25), stand(-0.7, 0.37, -0.25)] });
const w = lunge(0.42, -0.42), rv = lunge(0.05, -0.75);
ex('lg_7', ['glutes', 'quads'], ['hamstrings', 'calves'], { cam: [62, 10], a: { ...stance, arm: down }, keys: [{ hip: [0, 0.54, 0.03], ...w }, {}, { hip: [0, 0.54, 0.03], ...swap(w) }], hold: 0.05, props: [sideDb] });
ex('lg_8', ['glutes'], ['quads', 'hamstrings'], { cam: [112, 10], a: { ...stance, arm: down }, keys: [{ hip: [0, 0.54, -0.33], chest: 10, ...rv }, {}, { hip: [0, 0.54, -0.33], chest: 10, ...swap(rv) }], hold: 0.05, props: [sideDb] });
ex('lg_9', ['quads'], ['glutes', 'calves'], { cam: [62, 10], a: { hip: [0, 0.93, 0.02], chest: 14, pelvis: 8, arm: down, leg: { at: [0.1, 0.5, 0.36] }, legR: { at: [0.1, 0.08, -0.05] } }, keys: [{ hip: [0, 1.16, 0.2], chest: 10, legR: { at: [0.1, 0.55, 0.0] } }, { hip: [0, 1.37, 0.33], pelvis: 0, chest: 0, legR: { at: [0.1, 0.5, 0.34] } }, { hip: [0, 1.16, 0.2], chest: 10, legR: { at: [0.1, 0.55, 0.0] } }], hold: 0, props: [sideDb, box([0, 0.21, 0.4], [0.6, 0.42, 0.42])] });
ex('lg_10', ['hamstrings'], ['glutes', 'lowerback', 'forearms'], { cam: [116, 12], a: { arm: { at: [0.21, 0.85, 0.13], pole: [0.2, 0, -1] } }, b: { ...hinge(76, 0.86, -0.3), arm: { at: [0.21, 0.44, 0.13] } }, props: [bar] });
ex('lg_11', ['hamstrings'], ['calves', 'glutes'], { cam: [118, 20], a: { hip: [0, 0.62, 0], pelvis: 90, chest: 90, arm: { at: [0.2, 0.42, 0.72], pole: [1, 0, -0.2] }, leg: { u: [0.05, 0, -1], f: [0, 0.02, -1] } }, b: { leg: { f: [0, 1, 0.05] } }, props: [box([0, 0.46, 0.16], [0.34, 0.09, 1.25]), stand(0.55, 0.43), stand(-0.25, 0.43), { t: 'roller', back: 1 }] });
ex('lg_12', ['hamstrings'], ['calves'], { cam: [72, 2], a: { ...sit, hip: [0, 0.66, 0], chest: -8, pelvis: -4, arm: { at: [0.24, 0.62, 0.12], pole: [0.6, 0, -1] }, leg: { u: [0.05, 0, 1], f: [0, -0.02, 1] } }, b: { leg: { f: [0, -1, -0.35] } }, props: [...seat(0.66), { t: 'roller', back: 1 }, { t: 'follow', at: 'knee:1', at2: 'knee:-1', off: [0, 0.12, -0.12], s: [0.46, 0.08, 0.1] }] });
ex('lg_13', ['hamstrings', 'glutes'], ['calves', 'lowerback'], { cam: [112, 8], pin: ['knee:1', [0.09, 0.62, 0]], a: { arm: crossed, leg: { u: [0, -1, 0], f: [0, 0, -1], toe: [0, -1, 0] } }, b: { pelvis: 84, chest: 84, head: -15, leg: { u: [0, -0.1, -1] } }, props: [box([0, 0.51, 0.02], [0.4, 0.1, 0.3]), stand(0.02, 0.48), box([0, 0.58, -0.5], [0.44, 0.4, 0.05]), stand(-0.5, 0.5), { t: 'roller', back: 1, along: -0.03 }] });
ex('lg_14', ['glutes'], ['hamstrings', 'quads'], { cam: [72, 8], pin: ['back', [0, 0.47, -0.38]], a: { pelvis: -48, chest: -50, head: 25, arm: { in: 'hip', at: [0.32, 0.03, 0.16], pole: [1, 0, 0.2] }, leg: { at: [0.17, 0.08, 0.42], pole: [0.15, 1, 0.3] } }, b: { pelvis: -92, chest: -88 }, props: [{ t: 'bar', on: 'hip', off: [0, 0.03, 0.165] }, box([0, 0.41, -0.46], [0.9, 0.1, 0.32]), stand(-0.46, 0.38, 0.33), stand(-0.46, 0.38, -0.33)] });
ex('lg_15', ['hamstrings', 'glutes'], ['lowerback', 'frontdelt'], { cam: [66, 10], a: { ...hinge(64, 0.78, -0.24), leg: { at: [0.25, 0.08, 0], toe: [0.35, 0, 1] }, arm: { u: [-0.32, -0.75, -0.5], f: [-0.3, -0.7, -0.7] } }, b: { hip: [0, 0.94, 0], pelvis: 0, chest: -3, head: 0, arm: { u: [-0.32, -0.2, 1], f: [-0.3, -0.05, 1] } }, hold: 0.02, props: [{ t: 'kb' }] });
ex('lg_16', ['quads'], [], { cam: [62, 10], a: { ...sit, hip: [0, 0.66, 0], chest: -8, pelvis: -4, arm: { at: [0.24, 0.62, 0.05], pole: [0.6, 0, -1] }, leg: { u: [0.05, 0, 1], f: [0, -1, -0.1] } }, b: { leg: { f: [0, 0, 1] } }, props: [...seat(0.66), { t: 'roller' }] });
ex('lg_17', ['quads'], ['upperabs', 'calves'], { cam: [66, 8], pin: ['toe:1', [0.11, 0.03, 0.15]], a: { arm: { at: [0.42, 1.08, 0.12], pole: [0.6, -1, 0] }, armR: crossed, leg: { u: [0.02, -1, 0], f: [0, -1, 0], toe: [0.05, -0.1, 1] } }, b: { pelvis: -42, chest: -42, head: 25, leg: { u: [0.02, -0.74, 0.67], f: [0, -0.3, -0.95], toe: [0.02, -0.85, 0.55] } }, props: [post([0.44, 0, 0.12], [0.44, 1.6, 0.12], 0.025)] });
const block = box([0, 0.06, 0.2], [0.5, 0.12, 0.22]), heels = { a: [0.05, 0.38, 1], b: [0.05, -0.95, 1] };
ex('lg_18', ['calves'], [], { cam: [128, 8], focus: ['hip', 'knee', 'ankle', 'toe'], pin: ['toe:1', [0.1, 0.14, 0.2]], a: { arm: { in: 'chest', at: [0.26, 0.3, 0.13], pole: [0.5, -1, 0.2] }, leg: { u: [0.01, -1, 0], f: [0, -1, 0], toe: heels.a } }, b: { leg: { toe: heels.b } }, props: [block, { t: 'follow', at: 'shoulder:1', off: [0, 0.1, 0.02], s: [0.13, 0.06, 0.24] }, { t: 'follow', at: 'shoulder:-1', off: [0, 0.1, 0.02], s: [0.13, 0.06, 0.24] }, post([0, 0, 0.42], [0, 1.75, 0.42], 0.035)] });
ex('lg_19', ['calves'], [], { cam: [118, 10], a: { hip: [0, 0.6, 0], arm: { at: [0.14, 0.76, 0.36], pole: [0.8, -0.3, -0.5] }, leg: { at: [0.12, 0.17, 0.42], pole: [0, 1, 0.5], toe: heels.a } }, b: { leg: { at: [0.12, 0.27, 0.44], toe: heels.b } }, props: [...seat(0.6, false), box([0, 0.06, 0.63], [0.5, 0.12, 0.2]), { t: 'follow', at: 'knee:1', at2: 'knee:-1', off: [0, 0.11, -0.05], s: [0.46, 0.09, 0.14] }, post([0, 0, 0.8], [0, 0.72, 0.8]), post([0, 0.72, 0.8], [0, 0.72, 0.42])] });
ex('lg_20', ['calves'], ['hamstrings'], { cam: [122, 12], pin: ['toe:1', [0.1, 0.14, 0.2]], a: { pelvis: 84, chest: 84, head: -15, arm: { at: [0.14, 0.98, 0.84], pole: [0.3, -1, -0.5] }, leg: { u: [0.01, -1, 0], f: [0, -1, 0], toe: heels.a } }, b: { leg: { toe: heels.b } }, props: [block, box([0, 0.86, 0.78], [0.5, 0.1, 0.4]), stand(0.85, 0.82)] });

// === SHOULDERS ===
const rack = { at: [0.25, 1.46, 0.14], pole: [0.4, -1, 0.6] }, over = { at: [0.27, 1.99, 0.03], pole: [1, -0.3, 0.3] };
ex('sh_1', ['frontdelt'], ['sidedelt', 'triceps', 'traps'], { cam: [32, 8], a: { arm: rack }, b: { arm: over }, props: [bar] });
const seatedPress = (a, b, props) => ({ cam: [32, 10], a: { ...sit, arm: a }, b: { arm: b }, props: [...props, ...seat()] });
ex('sh_2', ['frontdelt'], ['sidedelt', 'triceps'], seatedPress({ at: [0.38, 1.1, 0.04], pole: [0.8, -1, 0] }, { at: [0.15, 1.57, 0.03], pole: [1, -0.3, 0] }, [db]));
ex('sh_3', ['frontdelt', 'sidedelt'], ['triceps'], seatedPress({ at: [0.1, 1.04, 0.25], pole: [0.2, -1, 0.4] }, { at: [0.15, 1.57, 0.03], pole: [1, -0.3, 0] }, [db]));
ex('sh_4', ['frontdelt', 'sidedelt'], ['triceps', 'quads', 'glutes'], { cam: [32, 8], a: { arm: rack, leg: { at: [0.16, 0.08, 0] } }, keys: [{ hip: [0, 0.8, -0.05], arm: { at: [0.25, 1.31, 0.09] } }, { arm: over }], hold: 0.08, props: [bar] });
ex('sh_5', ['frontdelt', 'sidedelt'], ['triceps'], seatedPress({ at: [0.34, 1.08, 0.08], pole: [0.8, -1, 0.1] }, { at: [0.28, 1.55, 0.06], pole: [1, -0.3, 0] }, [...levers(0.4, 1.15, -0.55), post([-0.4, 1.15, -0.55], [0.4, 1.15, -0.55]), stand(-0.55, 1.15)]));
ex('sh_6', ['frontdelt'], ['upperchest', 'triceps', 'serratus'], { cam: [52, 8], a: { ...split, pelvis: 5, chest: 10, arm: { at: [0.2, 1.38, 0.27], pole: [0.3, -1, 0] }, armR: down }, b: { arm: { at: [0.13, 1.74, 0.54] } }, props: [{ t: 'link', a: [0.1, 0.04, 1.5], b: 'hand:1', w: 0.018, m: 'steel' }] });
const lateral = { u: [1, 0.03, 0.14], f: [1, 0, 0.3] };
ex('sh_7', ['sidedelt'], ['traps', 'frontdelt'], { cam: [22, 8], a: { chest: 4, arm: { u: [0.14, -1, 0.04], f: [0.08, -1, 0.12] } }, b: { arm: lateral }, props: [sideDb] });
ex('sh_8', ['sidedelt'], ['traps', 'frontdelt'], { cam: [16, 8], a: { arm: { u: [-0.02, -1, 0.3], f: [-0.4, -1, 0.35] }, armR: { at: [0.2, 1.0, 0.04], pole: [1, 0, -0.5] } }, b: { arm: lateral }, props: oneCable([-0.85, 0.12, 0.1]) });
ex('sh_9', ['sidedelt'], ['traps'], { cam: [16, 8], a: { hip: [0.23, 0.92, 0], roll: -17, head: 0, arm: { u: [0.02, -1, 0.04], f: [0, -1, 0.1] }, armR: { at: [0.36, 1.32, 0.02], pole: [0.2, -1, 0] }, leg: { at: [0.02, 0.08, 0] }, legR: { at: [0.14, 0.08, 0] } }, b: { arm: lateral }, props: [{ t: 'db', axis: [0, 0, 1], sides: [1] }, post([-0.36, 0, 0.02], [-0.36, 1.75, 0.02], 0.025)] });
ex('sh_10', ['sidedelt'], ['traps'], { cam: [28, 10], a: { ...sit, arm: { u: [0.2, -1, 0.05], f: [0, -0.1, 1] } }, b: { arm: { u: [1, 0.02, 0.1], f: [0, -0.05, 1] } }, props: [...seat(), { t: 'follow', at: 'elbow:1', off: [0.05, 0.06, 0.05], s: [0.1, 0.07, 0.24] }, { t: 'follow', at: 'elbow:-1', off: [-0.05, 0.06, 0.05], s: [0.1, 0.07, 0.24] }] });
ex('sh_11', ['sidedelt', 'traps'], ['biceps', 'frontdelt'], { cam: [28, 8], a: { arm: { at: [0.13, 0.86, 0.13], pole: [1, 0.5, 0] } }, b: { arm: { at: [0.13, 1.35, 0.15] }, shrug: 0.03 }, props: [ez] });
const raise = { u: [0.0, 0.1, 1], f: [0, 0.15, 1] };
ex('sh_12', ['frontdelt'], ['upperchest', 'sidedelt'], { cam: [52, 8], a: { arm: { u: [0.03, -1, 0.08], f: [0, -1, 0.22] } }, b: { arm: raise }, props: [db] });
ex('sh_13', ['frontdelt'], ['upperchest', 'sidedelt'], { cam: [52, 8], a: { arm: { u: [0.06, -1, 0.08], f: [0.03, -1, 0.22] } }, b: { arm: raise }, props: [{ ...bar, R: 0.12, len: 1.1 }] });
ex('sh_14', ['frontdelt'], ['upperchest', 'sidedelt'], { cam: [52, 8], a: { leg: { at: [0.22, 0.08, 0] }, arm: { u: [-0.1, -1, 0.1], f: [-0.2, -1, 0.15] } }, b: { arm: { u: [-0.12, 0.08, 1], f: [-0.12, 0.12, 1] } }, props: [stick(0.4), { t: 'cable', from: [0, 0.12, -0.7] }, ...tower(-0.8)] });
ex('sh_15', ['reardelt'], ['midback', 'traps'], { cam: [150, 24], a: { ...hinge(74), arm: { u: [0.02, -1, 0], f: [-0.15, -1, 0.1] } }, b: { pinch: 1, arm: { u: [1, 0.05, 0.1], f: [1, -0.1, 0.2] } }, props: [sideDb] });
ex('sh_16', ['reardelt'], ['midback', 'traps', 'biceps'], facePull);
ex('sh_17', ['reardelt'], ['midback'], { cam: [148, 18], a: { ...sit, chest: 4, arm: { u: [0.02, -0.03, 1], f: [-0.12, 0, 1] } }, b: { pinch: 1, arm: { u: [1, -0.02, -0.05], f: [1, 0, 0.25] } }, props: [...seat(0.53, false), box([0, 0.93, 0.2], [0.24, 0.07, 0.4], 90), stand(0.25, 0.85), ...levers(0.25, 1.75, 0.15), post([-0.25, 1.75, 0.15], [0.25, 1.75, 0.15]), post([0, 0.8, 0.27], [0, 1.75, 0.18])] });
ex('sh_18', ['reardelt'], ['midback', 'sidedelt'], { cam: [150, 14], a: { arm: { u: [-0.45, 0.35, 0.85], f: [-0.5, 0.4, 0.7] } }, b: { pinch: 1, arm: { u: [0.9, -0.35, -0.12], f: [0.9, -0.55, -0.05] } }, props: sides(1.95, 0.6, 0.95, true) });
ex('sh_19', ['traps'], ['forearms'], shrug([bar]));
ex('sh_20', ['traps'], ['forearms'], shrug([sideDb]));

// === BICEPS ===
ex('bi_1', ['biceps'], ['forearms'], curl());
ex('bi_2', ['biceps'], ['forearms'], curl({ props: [ez] }));
const preach = (props, o = {}) => ({ cam: [58, 12], a: { ...preacher, arm: { u: [-0.02, -0.72, 0.7], f: [0, -0.6, 0.8] }, ...o }, b: { arm: { f: [0, 1, -0.02] } }, props: [...props, ...preacherPad] });
ex('bi_3', ['biceps'], ['forearms'], preach([ez]));
ex('bi_4', ['forearms'], ['biceps'], curl({ props: [{ ...bar, R: 0.12, len: 1.1 }] }));
ex('bi_5', ['biceps'], ['forearms'], { cam: [62, 6], a: { ...proneIncline, arm: { u: [0, -1, 0.02], f: [0, -1, 0.12] } }, b: { arm: { f: [0, 0.55, 0.85] } }, props: [ez, ...chestPad(proneIncline.hip, 48, 0.16, 0.6)] });
ex('bi_6', ['biceps'], ['forearms'], curl({ a: { u: [0.1, -1, 0.02], f: [-0.38, -1, 0.2] }, b: { u: [0.1, -1, 0.02], f: [-0.38, 0.8, 0.6] } }));
ex('bi_7', ['biceps'], ['forearms'], curl({ a: { f: [0.42, -1, 0.14] }, b: { f: [0.42, 0.8, 0.6] } }));
const hangArm = { u: [0.1, -1, 0], f: [0.05, -1, 0.14] };
ex('bi_8', ['biceps'], ['forearms'], alternate(hangArm, { f: [0.05, 0.85, 0.55] }, [db]));
ex('bi_9', ['forearms', 'biceps'], [], curl({ a: { u: [0.08, -1, 0] }, b: { f: [0, 0.8, 0.62] }, props: [hammer] }));
ex('bi_10', ['biceps'], ['forearms'], { cam: [62, 12], a: { ...reclined(-45), arm: { u: [0.12, -1, -0.03], f: [0.1, -1, 0.06] } }, b: { arm: { f: [0.05, 0.75, 0.65] } }, props: [db, ...bench([0, 0.55, 0], -45)] });
ex('bi_11', ['biceps'], ['forearms'], { cam: [30, 12], a: { ...sit, pelvis: 30, chest: 48, head: -10, leg: { at: [0.33, 0.08, 0.36], pole: [0.6, 1, 0.5] }, arm: { u: [0.05, -1, 0.0], f: [-0.1, -1, 0.1] }, armR: { at: [0.3, 0.6, 0.36], pole: [0.8, 0.3, -0.5] } }, b: { arm: { f: [-0.3, 0.85, 0.25] } }, props: [{ ...db, sides: [1] }, ...seat(0.53, false)] });
ex('bi_12', ['biceps', 'forearms'], [], { ...curl({ props: [db] }), cam: [36, 8] });
ex('bi_13', ['forearms', 'biceps'], [], alternate(hangArm, { u: [0.05, -1, 0.08], f: [-0.85, 0.7, 0.6] }, [hammer]));
ex('bi_14', ['biceps'], ['forearms'], preach([{ ...db, sides: [1] }], { armR: { at: [0.2, 0.86, 0.3], pole: [1, -0.2, -0.3] } }));
ex('bi_15', ['biceps'], ['forearms'], { ...curl({ props: [stick(0.55), { t: 'cable', from: [0, 0.1, 0.6] }, ...tower(0.72)] }), cam: [60, 8] });
ex('bi_16', ['biceps'], ['forearms', 'sidedelt'], { cam: [16, 8], a: { arm: { u: [1, 0.05, 0.05], f: [1, 0.08, 0.12] } }, b: { arm: { f: [-0.6, 0.85, 0.08] } }, props: sides(1.75, 0.05, 1.15) });
ex('bi_17', ['forearms', 'biceps'], [], { ...curl({ a: { f: [-0.15, -1, 0.3] }, b: { f: [0.02, 0.75, 0.65] }, props: [{ t: 'cable', from: [0, 0.1, 0.6], grip: 'rope', lift: 0.13 }, ...tower(0.72)] }), cam: [60, 8] });
ex('bi_18', ['biceps'], ['forearms', 'frontdelt'], { cam: [70, 8], a: { ...split, arm: { u: [0.08, -1, -0.4], f: [0.08, -1, -0.35] }, armR: down }, b: { arm: { u: [0.08, -1, -0.3], f: [0.02, 0.7, 0.7] } }, props: oneCable([0.22, 0.12, -0.95]) });
ex('bi_19', ['biceps'], ['forearms'], preach([stick(0.5), { t: 'link', a: 'elbow:1', b: 'hand:1', w: 0.016, m: 'frame' }, { t: 'link', a: 'elbow:-1', b: 'hand:-1', w: 0.016, m: 'frame' }]));
ex('bi_20', ['biceps'], ['lats', 'forearms'], { ...E.bk_7, cam: [48, 6] });

// === TRICEPS ===
ex('tri_1', ['triceps'], ['forearms'], pushdown(high(0.5, 'rope', 1.95, 0.16), { b: { f: [0.12, -1, 0.16] } }));
ex('tri_2', ['triceps'], ['forearms'], pushdown([stick(0.5), ...high(0.5)], { a: { f: [-0.05, 0.4, 1] } }));
ex('tri_3', ['triceps'], ['forearms'], pushdown(high(0.42, 'v', 1.95, 0.08), { a: { f: [-0.32, 0.4, 1] }, b: { f: [-0.32, -1, 0.3] }, pose: { chest: 16, pelvis: 10 } }));
ex('tri_4', ['triceps'], ['forearms'], pushdown([{ t: 'cable', from: [0.12, 1.95, 0.5], to: 'hand:1' }, ...tower(0.62, 2, 0.12)], { a: { f: [-0.1, 0.5, 1] }, pose: { armR: { at: [0.2, 1.0, 0.04], pole: [1, 0, -0.5] } } }));
ex('tri_5', ['triceps'], ['upperabs'], { cam: [66, 8], a: { ...split, pelvis: 14, chest: 24, arm: { u: [-0.05, 0.85, 0.7], f: [-0.25, 0.1, -1] } }, b: { arm: { u: [-0.05, 0.75, 0.8], f: [-0.05, 0.75, 0.8] } }, props: [{ t: 'cable', from: [0, 1.85, -0.85], grip: 'rope', lift: 0.14 }, ...tower(-0.95)] });
const kick = { a: { u: [0.05, 0.12, -1], f: [0, -1, 0.2] }, b: { u: [0.05, 0.12, -1], f: [0, -0.02, -1] } };
ex('tri_6', ['triceps'], ['reardelt'], { cam: [80, 14], a: { ...hinge(72), arm: kick.a, armR: { at: [0.16, 0.56, 0.12], pole: [0.8, 0.3, -0.5] } }, b: { arm: kick.b }, props: oneCable([0.2, 0.95, 1.05]) });
ex('tri_7', ['triceps'], ['forearms'], pushdown([stick(0.5), ...high(0.5)], { a: { f: [-0.05, 0.25, 1] }, b: { f: [0, -1, 0.1] } }));
const LB = bench([0, 0.55, 0], -90);
ex('tri_8', ['triceps'], ['forearms'], { cam: [66, 18], a: { ...lying, arm: { u: [-0.12, 1, -0.12], f: [-0.1, 1, -0.08] } }, b: { arm: { f: [-0.1, 0.05, -1] } }, props: [ez, ...LB] });
ex('tri_9', ['triceps', 'midchest'], ['frontdelt'], pushup(0.05, 0.05, 0.17, [0.9, 0, -1]));
ex('tri_10', ['triceps'], ['midchest', 'frontdelt'], benchPress(-90, [0.19, 0.19], [-0.14, 0.15], [bar], [0.2, -1, 0.9]));
ex('tri_11', ['triceps'], ['midchest', 'frontdelt'], { ...benchPress(-90, [0.19, 0.2], [0.09, 0.19], [bar], [0.4, 0, 1]), cam: [66, 18] });
const ovr = { u: [-0.08, 1, 0.08], f: [-0.08, 1, 0] };
ex('tri_12', ['triceps'], ['upperabs'], { cam: [66, 8], a: { arm: ovr }, b: { arm: { f: [-0.08, -0.55, -0.9] } }, props: [{ ...bar, R: 0.12, len: 1.0 }] });
const both = { t: 'db', sides: [1], mid: 1, along: 1, R: 0.06 };
ex('tri_13', ['triceps'], [], { cam: [66, 10], a: { ...sit, arm: { u: [-0.2, 1, 0.08], f: [-0.3, 1, 0] } }, b: { arm: { f: [-0.3, -0.55, -0.9] } }, props: [both, ...seat(0.53, false), box([0, 0.72, -0.19], [0.3, 0.07, 0.36], 90)] });
ex('tri_14', ['triceps'], [], { cam: [120, 10], a: { arm: { u: [0.02, 1, 0.05], f: [0.02, 1, 0] }, armR: { at: [-0.1, 1.62, 0.12], pole: [0.2, -1, 1] } }, b: { arm: { f: [-0.35, -0.55, -0.85] } }, props: [{ ...db, sides: [1] }] });
ex('tri_15', ['triceps'], ['reardelt'], { cam: [82, 14], a: { ...kneelBench, arm: kick.a }, b: { arm: kick.b }, props: [{ t: 'db', neutral: 1, sides: [1] }, ...sideBench] });
ex('tri_16', ['triceps'], ['midchest'], { cam: [40, 28], a: { ...lying, arm: { at: [0.13, 1.12, -0.47], pole: [1, 0, 0.1] } }, b: { arm: { at: [0.08, 0.76, -0.45], pole: [1, 0.35, 0.1] } }, props: [{ t: 'db', tate: 1 }, ...LB] });
const dipBars = [1, -1].flatMap((s) => [post([s * 0.27, 1.12, -0.4], [s * 0.27, 1.12, 0.4], 0.02, 'steel'), post([s * 0.27, 0, 0.36], [s * 0.27, 1.12, 0.36], 0.022), post([s * 0.27, 0, -0.36], [s * 0.27, 1.12, -0.36], 0.022)]);
ex('tri_17', ['triceps'], ['lowerchest', 'frontdelt'], { cam: [70, 10], a: { hip: [0, 1.21, 0], chest: 4, arm: { at: [0.27, 1.14, 0], pole: [0.2, 0.2, -1] }, leg: { u: [0.04, -1, 0.05], f: [0, -0.5, -0.9] } }, b: { hip: [0, 0.95, -0.01], pelvis: 6, chest: 14 }, props: dipBars });
ex('tri_18', ['triceps'], ['frontdelt', 'lowerchest'], { cam: [72, 10], a: { hip: [0, 0.54, 0.02], arm: { at: [0.22, 0.5, -0.17], pole: [0.15, 0.2, -1] }, leg: { at: [0.1, 0.08, 0.8], pole: [0, 1, 0], toe: [0.1, 0.7, 0.6] } }, b: { hip: [0, 0.27, 0.05] }, props: [box([0, 0.4, -0.27], [0.9, 0.1, 0.32]), stand(-0.27, 0.37, 0.33), stand(-0.27, 0.37, -0.33)] });
ex('tri_19', ['triceps'], ['lowerchest', 'frontdelt'], { cam: [62, 12], a: { ...sit, chest: 4, arm: { at: [0.27, 0.86, 0.08], pole: [0.3, 0.1, -1] } }, b: { arm: { at: [0.27, 0.47, 0.08] } }, props: [...seat(), ...levers(0.3, 0.75, -0.6), post([-0.3, 0.75, -0.6], [0.3, 0.75, -0.6]), stand(-0.6, 0.75), { t: 'follow', at: 'knee:1', at2: 'knee:-1', off: [0, 0.12, -0.1], s: [0.46, 0.08, 0.1] }] });
ex('tri_20', ['triceps'], ['sidedelt'], { cam: [160, 12], a: { arm: { u: [0.45, 1, 0.05], f: [-0.9, -0.3, -0.75] }, armR: down }, b: { arm: { f: [0.5, 1, 0.1] } }, props: oneCable([-0.95, 1.2, -0.3]) });

// === ABS ===
const FLOOR = [66, 16], table = { u: [0.04, 1, 0.05], f: [0, 0.02, 1] };
ex('ab_1', ['upperabs'], ['lowerabs', 'obliques'], { cam: FLOOR, a: { ...floorBack, head: 8, arm: ears }, b: { chest: -52, pelvis: -86, head: 12 }, props: [] });
ex('ab_2', ['lowerabs'], ['upperabs', 'obliques', 'quads'], { cam: [55, 6], a: { hip: [0, 1.21, 0], arm: { at: [0.27, 2.25, 0], pole: [1, 0, 0.4] }, leg: { u: [0.06, -1, 0.04], f: [0.04, -1, -0.05], point: 0.6 } }, b: { pelvis: -28, chest: 6, leg: { u: [0.06, 0.12, 1], f: [0.04, 0.08, 1] } }, props: [highBar] });
ex('ab_3', ['lowerabs'], ['upperabs'], { cam: FLOOR, pin: ['chest', [0, 0.13, -0.28]], a: { ...floorBack, head: 5, arm: { u: [0.25, -0.12, 1], f: [0.1, 0.02, 1] }, leg: { u: [0.05, 0.8, 0.6], f: [0, -0.6, 0.8] } }, b: { pelvis: -125, leg: { u: [0.06, 0.65, -0.75], f: [0, 0.25, 1] } }, props: [] });
ex('ab_4', ['upperabs'], ['lowerabs', 'obliques'], { cam: [66, 10], pin: ['knee:1', [0.1, 0.07, 0]], a: { pelvis: 14, chest: 14, arm: { in: 'chest', at: [0.09, 0.36, 0.13], pole: [0.6, -0.4, 1] }, leg: { u: [0.02, -1, -0.02], f: [0, 0, -1], toe: [0, -0.1, -1] } }, b: { pelvis: 48, chest: 108, head: 20, leg: { u: [0.02, -1, 0.18] } }, props: high(0.62, 'rope', 1.75, 0.13) });
ex('ab_5', abs, ['obliques', 'quads'], { cam: FLOOR, a: { ...decline, head: 5, arm: crossed }, b: { pelvis: -52, chest: -18, head: 12 }, props: declineGear });
ex('ab_6', abs, ['obliques', 'quads'], { cam: FLOOR, a: { ...floorBack, arm: { u: [0.02, 0.15, -1], f: [0, 0.05, -1] }, leg: { u: [0.03, 0.03, 1], f: [0, 0.0, 1], point: 0.6 } }, b: { hip: [0, 0.15, 0], pelvis: -48, chest: -26, head: 10, arm: { u: [0, 0.35, 0.95], f: [0, 0.35, 0.95] }, leg: { u: [0.03, 0.85, 0.75], f: [0, 0.85, 0.75] } }, props: [] });
ex('ab_7', [...abs], ['obliques', 'lats', 'serratus'], { cam: PRONE, pin: ['knee:1', [0.09, 0.07, 0]], a: { pelvis: 72, chest: 92, head: -5, arm: { at: [0.13, 0.1, 0.55], pole: [0.5, 0, -1] }, leg: { u: [0.0, -1, -0.12], f: [0, 0, -1], toe: [0, -0.1, -1] } }, b: { pelvis: 82, chest: 84, head: -12, arm: { at: [0.13, 0.1, 1.36] }, leg: { u: [0, -0.42, -0.9] } }, props: [{ t: 'wheel' }, stick(0.34)] });
ex('ab_8', ['obliques'], abs, { cam: [58, 16], a: { hip: [0, 0.13, 0], pelvis: -30, chest: -38, head: 25, spin: 52, arm: { in: 'chest', at: [0.02, 0.0, 0.42], pole: [1, -0.4, 0] }, leg: { at: [0.07, 0.26, 0.6], pole: [0.1, 1, 0.2] } }, b: { spin: -52 }, props: [] });
const pedal = { in: { u: [0.05, 0.95, -0.3], f: [0, 0.05, 1] }, out: { u: [0.05, 0.3, 1], f: [0, 0.2, 1] } };
ex('ab_9', ['obliques', 'upperabs'], ['lowerabs', 'quads'], { cam: [60, 20], a: { ...floorBack, pelvis: -86, chest: -52, head: 10, spin: 32, arm: ears, leg: pedal.in, legR: pedal.out }, b: { spin: -32, leg: pedal.out, legR: pedal.in }, hold: 0.08, props: [] });
ex('ab_10', ['obliques'], ['upperabs', 'frontdelt', 'lats'], { cam: [24, 10], a: { spin: -45, twist: 0, arm: { at: [-0.28, 1.5, 0.38], pole: [0.4, -1, 0.3] }, armR: { at: [0.34, 1.5, 0.36], pole: [0.4, -1, 0.3] }, leg: { at: [0.22, 0.08, 0.02] } }, b: { hip: [0.06, 0.84, -0.06], pelvis: 16, chest: 26, spin: 42, arm: { at: [0.36, 0.84, 0.4] }, armR: { at: [-0.3, 0.84, 0.44] } }, props: [{ t: 'cable', from: [-0.95, 1.6, 0.35] }, ...tower(0.35, 2, -1.03)] });
const sideLeg = { u: [-0.965, -0.262, 0], f: [-0.965, -0.262, 0], toe: [-0.1, -0.1, 1] }, sideLegR = { u: [0.965, -0.262, 0], f: [0.965, -0.262, 0], toe: [0.1, -0.1, 1] };
const sideLeg2 = { u: [-0.985, -0.17, 0], f: [-0.955, -0.3, 0] }, sideLegR2 = { u: [0.985, -0.17, 0], f: [0.955, -0.3, 0] };
ex('ab_11', ['obliques'], [...abs, 'glutes', 'sidedelt'], { cam: [14, 10], pin: ['elbow:1', [0, 0.05, 0]], a: { roll: -75, arm: { u: [0, -1, 0], f: [-0.1, 0, 1] }, armR: { u: [0, 1, 0], f: [0, 1, 0.02] }, leg: sideLeg, legR: sideLegR }, b: { roll: -80, side: 5, leg: sideLeg2, legR: sideLegR2 }, props: [] });
ex('ab_12', ['obliques'], ['lowerback', 'upperabs'], { cam: [18, 8], a: { side: -6, arm: { in: 'chest', at: [0.1, 0.34, -0.02], pole: [1, 0.1, 0] }, armR: { u: [0.06, -1, 0], f: [0.04, -1, 0.06] } }, b: { side: 28, hip: [0.04, 0.95, 0] }, props: [{ t: 'db', axis: [0, 0, 1], sides: [-1] }] });
const kneeUp = (d) => ({ yaw: d * 32, twist: d * -32, pelvis: -26, chest: 6, leg: { u: [d * 0.55, 0.55, 0.8], f: [0, -1, 0.12] }, legR: { u: [-d * 0.55, 0.55, 0.8], f: [0, -1, 0.12] } });
const hangLeg = { u: [0.05, -1, 0.05], f: [0, -1, -0.08] };
ex('ab_13', ['obliques'], [...abs], { cam: [28, 6], a: { hip: [0, 1.21, 0], arm: { at: [0.27, 2.25, 0], pole: [1, 0, 0.4] }, leg: hangLeg, legR: hangLeg }, keys: [kneeUp(1), {}, kneeUp(-1)], hold: 0.05, props: [highBar] });
const PL = plank(0.35);
ex('ab_14', abs, ['obliques', 'glutes', 'frontdelt'], { cam: PRONE, a: { ...PL, arm: { u: [0, -1, 0], f: [-0.25, 0, 1] } }, b: { hip: add(PL.hip, [0, 0.022, 0]), chest: PL.chest + 2, pelvis: PL.pelvis + 1 }, props: [] });
ex('ab_15', abs, ['obliques', 'quads'], { cam: FLOOR, a: { ...floorBack, chest: -70, pelvis: -86, head: 8, arm: { u: [0, 0.42, -1], f: [0, 0.38, -1] }, leg: { u: [0.02, 0.18, 1], f: [0, 0.16, 1], point: 0.6 } }, b: { chest: -66, arm: { u: [0, 0.5, -1], f: [0, 0.46, -1] }, leg: { u: [0.02, 0.25, 1], f: [0, 0.22, 1] } }, props: [] });
const up = { u: [0, 1, 0], f: [0, 1, 0.02] }, back = { u: [0.02, 0.12, -1], f: [0, 0.08, -1] }, long = { u: [0.03, 0.12, 1], f: [0, 0.08, 1] };
ex('ab_16', abs, ['obliques'], { cam: [62, 20], a: { ...floorBack, arm: up, armR: up, leg: table, legR: table }, keys: [{ armR: back, leg: long }, {}, { arm: back, legR: long }], hold: 0.05, props: [] });
const paw = { u: [0, -1, 0.02], f: [0, -1, 0] }, kneel = { u: [0, -1, 0], f: [0, 0, -1], toe: [0, -0.1, -1] }, reachOut = { u: [0.02, 0.05, 1], f: [0, 0.08, 1] }, kickOut = { u: [0.02, 0.04, -1], f: [0, 0.04, -1], toe: [0, -1, -0.2] };
ex('ab_17', ['lowerback', ...abs], ['glutes', 'frontdelt', 'hamstrings'], { cam: PRONE, a: { hip: [0, 0.54, 0], pelvis: 80, chest: 82, head: -10, arm: paw, armR: paw, leg: kneel, legR: kneel }, keys: [{ armR: reachOut, leg: kickOut }, {}, { arm: reachOut, legR: kickOut }], hold: 0.1, props: [] });
ex('ab_18', ['obliques'], [...abs, 'frontdelt'], { cam: [30, 10], a: { leg: { at: [0.18, 0.08, 0] }, arm: { at: [0.03, 1.22, 0.2], pole: [1, -0.7, 0] } }, b: { arm: { at: [0.03, 1.25, 0.57] } }, props: [{ t: 'cable', from: [-0.95, 1.22, 0.2] }, ...tower(0.2, 2, -1.03)] });
const HP = plank(0.62), tuck = { in: 'hip', u: [0.05, -0.25, 1], f: [0, -1, -0.35], toe: [0, -1, 0.1] }, out = { ...straight, toe: [0, -1, 0.3] };
ex('ab_19', abs, ['obliques', 'quads', 'frontdelt'], { cam: PRONE, a: { ...HP, arm: { u: [0.02, -1, 0], f: [0, -1, 0] }, leg: tuck, legR: out }, b: { leg: out, legR: tuck }, hold: 0.05, props: [] });
ex('ab_20', abs, ['obliques', 'lowerback', 'glutes'], { cam: [66, 14], pin: ['shoulder:1', [0.185, 0.6, -0.42]], a: { pelvis: -168, chest: -150, head: 62, arm: { at: [0.13, 0.5, -0.78], pole: [0.6, 1, 0] }, leg: { ...straight, point: 0.7 } }, b: { pelvis: -104, chest: -98, head: 10 }, props: [box([0, 0.42, -0.2], [0.3, 0.09, 1.25]), stand(-0.6, 0.4), stand(0.25, 0.4)] });

export default E;
