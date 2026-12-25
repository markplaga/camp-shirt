/* Page logic: state, 3D view, layout drawing, saving. */
{
const $ = i => document.getElementById(i), D = window.Draft, KEYS = ['chest', 'neck', 'shoulder', 'length', 'sleeve'], KEY = 'camp-shirt-v1';
const ESC = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const frac = v => { const e = Math.round(v * 8), w = Math.floor(e / 8), r = e % 8; return (w || !r ? w : '') + ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'][r] + ' in'; };
const fresh = () => ({ size: 'M', ...D.SIZES.M, ease: 8, sa: .5, v: 3, motif: 'sunflower', way: 'lagoon', width: 44, rep: 21, s: 0 });
let st = fresh(), d = null, built = null, fabric = null, own = null;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- 3D ---------- */
const V3 = THREE.Vector3, cv = $('gl'), gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.outputEncoding = THREE.sRGBEncoding; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 1, 600), ctl = new THREE.OrbitControls(cam, cv);
ctl.enableDamping = !still; ctl.dampingFactor = .12; ctl.minDistance = 20; ctl.maxDistance = 320; ctl.enablePan = false;
scene.add(new THREE.HemisphereLight(0xfff6ea, 0x9a6a66, .62)); const sun = new THREE.DirectionalLight(0xfff3e2, .95); sun.position.set(-34, 40, 60); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = .12;
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 5, far: 170 }); scene.add(sun); const rim = new THREE.DirectionalLight(0xffd9c4, .35); rim.position.set(40, 20, -50); scene.add(rim);
const root = new THREE.Group(); scene.add(root);
const mats = {}; for (const k of ['face', 'back', 'both', 'ring']) mats[k] = new THREE.MeshStandardMaterial({ roughness: .94, metalness: 0, side: k === 'back' ? THREE.BackSide : k === 'both' ? THREE.DoubleSide : THREE.FrontSide });
mats.back.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.82,.79,.72), .4);'); };
mats.ring.transparent = true; mats.face.shadowSide = mats.both.shadowSide = THREE.DoubleSide;
const edgeM = new THREE.LineBasicMaterial({ color: 0x1a0a12, transparent: true, opacity: .5 }), cutM = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: 0x1a0a12, transparent: true }), seamM = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: 0xffffff, transparent: true }), btnM = new THREE.MeshStandardMaterial({ roughness: .5 });

const preview = createPortraitPreview(() => ({ image: fabric?.image, repeat: st.rep }));
function paint() {
  const k = st.motif, pic = Print.MOTIFS[k]; if (pic.image && !own && !pic.image.naturalWidth) Print.load(k, true).then(() => { if (!own && st.motif === k && pic.image.naturalWidth) paint(); });
  const img = own || Print.tile(st.motif, st.way), t = new THREE.CanvasTexture(img); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  t.repeat.set(1 / st.rep, 1 / (st.rep * img.height / img.width)); fabric && fabric.dispose(); fabric = t; preview();
  for (const m of Object.values(mats)) { m.map = t; m.needsUpdate = true; } btnM.color.set((!own && Print.MOTIFS[st.motif].btn) || Print.WAYS[st.way].btn); draw = true;
}
const paintSoon = () => { const r = fabric.image; for (const m of [fabric]) m.repeat.set(1 / st.rep, 1 / (st.rep * r.height / r.width)); draw = true; };
let panels = [], buttons = [], draw = true;
const ribbon = (loop, w, dash, close = 1) => { // flat stroke of real width, optionally dashed
  const v = [], ix = []; let run = 0; const n = loop.length;
  for (let i = 0; i < n - (close ? 0 : 1); i++) { const a = loop[i], b = loop[(i + 1) % n], L = D.dist(a, b); if (L < 1e-5) continue; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], N = [-u[1] * w / 2, u[0] * w / 2]; let p = 0;
    while (p < L - 1e-6) { let q = L, on = true; if (dash) { const m = run % (dash * 1.7); on = m < dash; q = Math.min(L, p + (on ? dash - m : dash * 1.7 - m) + 1e-6); } if (on) { const k = v.length / 3; for (const [t, s] of [[p, 1], [p, -1], [q, 1], [q, -1]]) v.push(a[0] + u[0] * t + N[0] * s, -(a[1] + u[1] * t + N[1] * s), 0); ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } run += q - p; p = q; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); return g; };
const EXP = { back: [0, 0, -15], yoke: [0, 8, -7], frontL: [12, -1, 8], frontR: [-12, -1, 8], sleeveL: [20, 2, 0], sleeveR: [-20, 2, 0], collar: [0, 15, 0], pocket: [13, -1, 17] };

function assemblePanels(X) { // X: particle positions of the draped shirt
  root.traverse(o => o.geometry && o.geometry.dispose()); root.clear(); panels = []; buttons = [];
  const mk = (id, pts, tris, drape, bnd) => {
    const p = d.P[id], n = pts.length, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    pts.forEach((q, i) => { uv[2 * i] = q[0]; uv[2 * i + 1] = -q[1]; }); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(tris); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const lined = id === 'yoke' || id === 'collar', face = new THREE.Mesh(g, lined ? mats.both : mats.face); face.name = p.name; face.castShadow = face.receiveShadow = true; face.frustumCulled = false; root.add(face);
    let bk = null; if (!lined) { bk = new THREE.Mesh(g, mats.back); bk.receiveShadow = true; bk.frustumCulled = false; bk.name = p.name + ' (wrong side)'; root.add(bk); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', g.attributes.position); lg.setIndex(bnd.flatMap((a, i) => [a, bnd[(i + 1) % bnd.length]])); const edge = new THREE.LineSegments(lg, edgeM); edge.frustumCulled = false; root.add(edge);
    // best-fit frame: how the flat piece sits in the draped shirt
    const t = new V3(), fc = [0, 0]; for (let i = 0; i < n; i++) { t.x += drape[3 * i] / n; t.y += drape[3 * i + 1] / n; t.z += drape[3 * i + 2] / n; fc[0] += pts[i][0] / n; fc[1] -= pts[i][1] / n; }
    const ax = new V3(), ay = new V3(); let sxx = 0, sxy = 0, syy = 0; for (let i = 0; i < n; i++) { const u = pts[i][0] - fc[0], v = -pts[i][1] - fc[1], q = new V3(drape[3 * i] - t.x, drape[3 * i + 1] - t.y, drape[3 * i + 2] - t.z); ax.addScaledVector(q, u); ay.addScaledVector(q, v); sxx += u * u; sxy += u * v; syy += v * v; }
    const gx = ax.clone().multiplyScalar(syy).addScaledVector(ay, -sxy).normalize(), gy = ay.clone().multiplyScalar(sxx).addScaledVector(ax, -sxy); gy.addScaledVector(gx, -gy.dot(gx)).normalize(); const gz = gx.clone().cross(gy), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(gx, gy, gz)), qi = q.clone().invert();
    const loc = new Float32Array(n * 3), w = new V3(); for (let i = 0; i < n; i++) { w.set(drape[3 * i] - t.x, drape[3 * i + 1] - t.y, drape[3 * i + 2] - t.z).applyQuaternion(qi); w.toArray(loc, 3 * i); }
    // flat overlay: whole cut piece with hems, facing and allowances, plus its lines
    const fl = new THREE.Group(); fl.visible = false; const sg = new THREE.ShapeGeometry(new THREE.Shape(p.cut.map(a => new THREE.Vector2(a[0], -a[1])))); const ring = new THREE.Mesh(sg, mats.ring); ring.position.z = -.06; ring.receiveShadow = true;
    const cut = new THREE.Mesh(ribbon(p.cut, .16), cutM), seam = new THREE.Mesh(ribbon(p.seam, .11, .45), seamM); cut.position.z = .05; seam.position.z = .06; fl.add(ring, cut, seam);
    for (const l of p.lines) { const m = new THREE.Mesh(ribbon(l.p, l.t === 'hole' ? .16 : .09, l.t === 'hole' ? 0 : .8, 0), seamM); m.position.z = .06; fl.add(m); } for (const q of p.notches) { const m = new THREE.Mesh(ribbon(q, .16, 0, 0), cutM); m.position.z = .07; fl.add(m); } root.add(fl);
    const o = { id, p, g, pos, pts, n, t, q, loc, fc, fl, face, slot: new V3(), exp: new V3(...EXP[id]) }; panels.push(o); return o;
  };
  const B = built; for (const id of B.names) { const M = B.M[id], n = M.pts.length, dr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const j = B.v2p[B.off[id] + i] * 3; dr[3 * i] = X[j]; dr[3 * i + 1] = X[j + 1] + 15; dr[3 * i + 2] = X[j + 2]; } const o = mk(id, M.pts, M.tris, dr, Array.from({ length: M.nb }, (_, i) => i)); o.dr = dr; o.off = B.off[id]; }
  // facings: the folded-back strip, seen on the lapels
  for (const o of panels.filter(o => /^front/.test(o.id))) { const M = B.M[o.id], s = o.id === 'frontL' ? 1 : -1, k = d.k, lim = y => { let b = k.fInner[0]; for (const q of k.fInner) if (q[1] <= y) b = q; return b[0]; }, ix = []; for (let i = 0; i < M.tris.length; i += 3) { const T = [0, 1, 2].map(c => M.pts[M.tris[i + c]]), x = (T[0][0] + T[1][0] + T[2][0]) / 3 * s, y = (T[0][1] + T[1][1] + T[2][1]) / 3; if (x < lim(y)) ix.push(M.tris[i], M.tris[i + 2], M.tris[i + 1]); }
    const g = new THREE.BufferGeometry(), uv = new Float32Array(o.n * 2); M.pts.forEach((q, i) => { uv[2 * i] = s * (-2 * k.ext - q[0] * s); uv[2 * i + 1] = -q[1]; }); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(o.n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(o.n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); o.facing = new THREE.Mesh(g, mats.face); o.facing.name = o.p.name + ' (facing)'; o.facing.castShadow = o.facing.receiveShadow = true; o.facing.frustumCulled = false; root.add(o.facing); }
  // pocket rides on the left front
  { const k = d.k, L = panels.find(o => o.id === 'frontL'), M = B.M.frontL, nx = 8, ny = 9, pts = [], tris = [], dr = []; L.g.attributes.position.array.set(L.dr); L.g.computeVertexNormals(); const N = L.g.attributes.normal.array;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = (i / nx - .5) * k.pw, y = j / ny * (k.ph - .6 * Math.abs(2 * x / k.pw)), P = [x + k.px + k.pw / 2, y + k.py]; pts.push([x, y]); let best = null; for (let t = 0; t < M.tris.length; t += 3) { const [a, b, c] = [0, 1, 2].map(e => M.pts[M.tris[t + e]]), de = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]), u = ((b[1] - c[1]) * (P[0] - c[0]) + (c[0] - b[0]) * (P[1] - c[1])) / de, v = ((c[1] - a[1]) * (P[0] - c[0]) + (a[0] - c[0]) * (P[1] - c[1])) / de, m = Math.min(u, v, 1 - u - v); if (!best || m > best[0]) best = [m, t, u, v]; if (m >= 0) break; }
      const [, t, u, v] = best, w = [u, v, 1 - u - v]; for (let c = 0; c < 3; c++) { let s = 0; for (let e = 0; e < 3; e++) { const q = M.tris[t + e] * 3 + c; s += w[e] * (L.dr[q] + N[q] * .15); } dr.push(s); } if (i < nx && j < ny) { const a = j * (nx + 1) + i, b = a + nx + 1; tris.push(a, b, a + 1, a + 1, b, b + 1); } }
    const bd = []; for (let i = 0; i <= nx; i++) bd.push(i); for (let j = 1; j <= ny; j++) bd.push(j * (nx + 1) + nx); for (let i = nx - 1; i >= 0; i--) bd.push(ny * (nx + 1) + i); for (let j = ny - 1; j > 0; j--) bd.push(j * (nx + 1)); const o = mk('pocket', pts, tris, Float32Array.from(dr), bd); o.dr = dr; o.uvo = [k.px + k.pw / 2, k.py]; const uv = o.g.attributes.uv.array; for (let i = 0; i < o.n; i++) { uv[2 * i] += o.uvo[0]; uv[2 * i + 1] -= o.uvo[1]; } const ru = o.fl.children[0].geometry.attributes.uv; for (let i = 0; i < ru.count; i++) ru.setXY(i, ru.getX(i) + o.uvo[0], ru.getY(i) - o.uvo[1]); }
  { const R = panels.find(o => o.id === 'frontR'), cf = B.M.frontR.pts.map((p, i) => [p, i]).filter(([p]) => Math.abs(p[0]) < 1e-6 && p[1] >= d.k.buttons[0] - .01).sort((a, b) => a[0][1] - b[0][1]), g = new THREE.CylinderGeometry(.27, .24, .1, 20); g.rotateX(Math.PI / 2);
    for (const y of d.k.buttons) { let i = 0; while (i < cf.length - 2 && cf[i + 1][0][1] < y) i++; const t = (y - cf[i][0][1]) / (cf[i + 1][0][1] - cf[i][0][1]), m = new THREE.Mesh(g, btnM); m.name = 'Button'; m.castShadow = true; root.add(m); buttons.push({ m, R, a: cf[i][1], b: cf[i + 1][1], t }); } }
  $('tags').replaceChildren(...panels.map(o => { const s = document.createElement('span'); s.textContent = { frontL: 'Left front', frontR: 'Right front', sleeveL: 'Left sleeve', sleeveR: 'Right sleeve' }[o.id] || o.p.name + (o.p.qty > 1 ? ' ×2' : ''); o.tag = s; return s; }));
  arrange(); pose(); frame(true);
}
let flatBox = [60, 46];
function arrange() { // where each piece lies when flat
  if (!panels.length) return; const P = d.P, G = 1.2, wide = cam.aspect > 1.75, at = {}, fw = P.frontR.w, fh = P.frontR.h; at.frontR = [0, 0]; at.frontL = [fw + G, 0]; const bx = 2 * (fw + G); at.back = [bx, 0]; at.pocket = [bx, P.back.h + G];
  if (wide) { const x = bx + P.back.w + G; at.yoke = [x, 0]; at.collar = [x, P.yoke.h + G]; at.sleeveR = [x, P.yoke.h + P.collar.h + 2 * G]; at.sleeveL = [x, P.yoke.h + P.collar.h + P.sleeveR.h + 3 * G]; }
  else { const y = fh + G; at.sleeveR = [0, y]; at.sleeveL = [P.sleeveR.w + G, y]; const x = 2 * (P.sleeveR.w + G); at.pocket = [x + P.collar.w - P.pocket.w * .2, P.back.h + G]; at.pocket = [bx + P.back.w - P.pocket.w, P.back.h + G]; at.yoke = [x, y + 1.2]; at.collar = [x, y + P.yoke.h + 1.2 + G * .6]; if (at.pocket[1] + P.pocket.h > y) { at.pocket = [x + P.yoke.w + G, y + 1.2]; } }
  let W = 0, H = 0; for (const o of panels) { const [x, y] = at[o.id]; W = Math.max(W, x + o.p.w); H = Math.max(H, y + o.p.h); } flatBox = [W, H]; for (const o of panels) { const [x, y] = at[o.id]; o.slot.set(x - o.p.box[0] - W / 2, H / 2 - y + o.p.box[1], 0); } }
const ez = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
function pose() { // st.s 0..2
  const e = ez(st.s), f = ez(st.s - 1), over = Math.min(1, Math.max(0, (f - .8) / .2)), q = new THREE.Quaternion(), I = new THREE.Quaternion(), c = new V3(), v = new V3();
  for (const o of panels) { c.copy(o.t).addScaledVector(o.exp, e).lerp(v.set(o.slot.x + o.fc[0], o.slot.y + o.fc[1], 0), f); q.copy(o.q).slerp(I, f); const P = o.pos, L = o.loc; for (let i = 0; i < o.n; i++) { const fx = o.pts[i][0] - o.fc[0], fy = -o.pts[i][1] - o.fc[1]; v.set(L[3 * i] * (1 - f) + fx * f, L[3 * i + 1] * (1 - f) + fy * f, L[3 * i + 2] * (1 - f)).applyQuaternion(q).add(c); P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z; }
    o.g.attributes.position.needsUpdate = true; o.g.computeVertexNormals(); o.fl.visible = over > 0; o.fl.position.copy(o.slot); }
  if (e < .02 && built) { const N = new Float32Array(built.np * 3), S = panels.filter(o => o.dr && o.off !== undefined && o.id !== 'collar'); for (const o of S) { const a = o.g.attributes.normal.array; for (let i = 0; i < o.n; i++) { const j = built.v2p[o.off + i] * 3; N[j] += a[3 * i]; N[j + 1] += a[3 * i + 1]; N[j + 2] += a[3 * i + 2]; } } for (const o of S) { const a = o.g.attributes.normal.array; for (let i = 0; i < o.n; i++) { const j = built.v2p[o.off + i] * 3, l = Math.hypot(N[j], N[j + 1], N[j + 2]) || 1; for (let k = 0; k < 3; k++) a[3 * i + k] = N[j + k] / l; } } }
  for (const o of panels) if (o.facing) { const a = o.facing.geometry.attributes, P = a.position.array, N = a.normal.array, n = o.g.attributes.normal.array; for (let i = 0; i < o.n * 3; i++) { P[i] = o.pos[i] - n[i] * .05; N[i] = -n[i]; } a.position.needsUpdate = a.normal.needsUpdate = true; o.facing.visible = f < .3; }
  for (const b of buttons) { const P = b.R.pos, N = b.R.g.attributes.normal.array, L = c => (P[b.a * 3 + c] * (1 - b.t) + P[b.b * 3 + c] * b.t), n = v.set(N[b.a * 3], N[b.a * 3 + 1], N[b.a * 3 + 2]).clone(), h = .2 * (1 - e) + .08; b.m.position.set(L(0) + n.x * h, L(1) + n.y * h, L(2) + n.z * h); b.m.quaternion.setFromUnitVectors(new V3(0, 0, 1), n); }
  mats.ring.opacity = cutM.opacity = over; seamM.opacity = over * .9; edgeM.opacity = .5 + .2 * e; draw = true;
}
let dir = new V3(-.3, .26, 1).normalize(), flatWas = 0;
function frame(force) { // fit the camera to whatever is showing
  const e = ez(st.s), f = ez(st.s - 1), mix = (a, b, t) => a + (b - a) * t, T = Math.tan(cam.fov * Math.PI / 360), k = d ? d.k.Q / 12 : 1, w = mix(mix(37 * k, 78 * k, e), flatBox[0] + 3, f), h = mix(mix((d ? d.k.hem : 30) + 6, 62 * k, e), flatBox[1] + 3, f), z = Math.max(h / 2 / T, w / 2 / T / cam.aspect) + mix(6, 0, f);
  if (f < .01 && flatWas < .01) { const q = cam.position.clone().sub(ctl.target); if (q.lengthSq() > 1 && ready) dir = q.normalize(); } const g = dir.clone().lerp(new V3(0, 0, 1), f).normalize(); ctl.target.set(0, mix(mix(0, 4, e), 0, f), 0); cam.position.copy(g).multiplyScalar(z).add(ctl.target); ctl.enableRotate = f < .5; cv.style.touchAction = f < .5 ? 'pan-y' : 'none'; ctl.enablePan = f >= .5; ready = true; flatWas = f; ctl.update(); draw = true;
}
let ready = false;
function size() { const r = cv.getBoundingClientRect(); if (!r.width) return; gl.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); arrange(); if (panels.length) { pose(); frame(); } }
const ro = new ResizeObserver(size); ro.observe(cv); ctl.addEventListener('change', () => draw = true);
function tags() { const show = st.s > .85, r = cv.getBoundingClientRect(), v = new V3(); for (const o of panels) { const on = show && (o.id !== 'pocket' || st.s > 1.5); o.tag.hidden = !on; if (!on) continue; v.set(0, 0, 0); for (let i = 0; i < o.n; i += 5) { v.x += o.pos[3 * i]; v.y += o.pos[3 * i + 1]; v.z += o.pos[3 * i + 2]; } v.divideScalar(Math.ceil(o.n / 5)); v.project(cam); o.tag.style.transform = `translate(${((v.x + 1) / 2 * r.width).toFixed(1)}px,${((1 - v.y) / 2 * r.height).toFixed(1)}px) translate(-50%,-50%)`; } }
let goal = null;
function loop() { requestAnimationFrame(loop); if (goal !== null) { const k = goal - st.s, step = .022; if (Math.abs(k) <= step || still) { st.s = goal; goal = null; } else st.s += Math.sign(k) * step; $('apart').value = st.s * 100; modes(); pose(); frame(); if (goal === null) keep(); } if (ctl.enableDamping) ctl.update(); if (draw) { draw = false; gl.render(scene, cam); tags(); } }
const modes = () => { for (const b of $('modes').children) b.setAttribute('aria-pressed', Math.abs(st.s * 100 - b.dataset.s) < 2); };

/* ---------- sewing the new size together ---------- */
let job = 0;
function drape() {
  const id = ++job, B = Sim.build(d), base = window.BAKED, m = st.size === 'M' && st.ease === 8; if (base && m && base.np === B.np) { built = B; const raw = atob(base.x), u = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u[i] = raw.charCodeAt(i); const q = new Int16Array(u.buffer), X = new Float64Array(q.length); for (let i = 0; i < q.length; i++) X[i] = q[i] / 800; $('busy').hidden = true; assemblePanels(X); return; }
  $('busy').hidden = false; $('busy').textContent = 'Sewing size ' + st.size + '…'; let n = 0; const total = 340;
  const go = () => { if (id !== job) return; const t = performance.now(); while (performance.now() - t < 24 && n < total) { B.step(2, n > 260 ? .85 : .96); n += 2; } if (n < total) return setTimeout(go, 0); B.finish(); built = B; $('busy').hidden = true; assemblePanels(B.X); }; go();
}

/* ---------- page ---------- */
const info = () => ({ size: st.size, sa: frac(st.sa).replace(' in', ''), finished: Object.entries(d.finished).map(([a, b]) => [a, frac(b)]), cut: d.order.filter(i => !/R$/.test(i)).map(i => { const p = d.P[i]; return i === 'frontL' ? 'Front: cut 2, one mirrored' : i === 'sleeveL' ? 'Sleeve: cut 2, one mirrored' : `${p.name}: ${p.note[0].toLowerCase() + p.note.slice(1)}`; }).concat('Interfacing: 1 collar, 2 front facings'), steps: [...document.querySelectorAll('#steps li')].map(l => [l.children[0].textContent, l.children[1].textContent]) });
function marker() {
  const W = st.width - 1, n = D.nest(D.allPieces(d), W), need = Math.ceil((n.H * 1.05 + 2) / 4.5) / 8; $('yd').textContent = frac(need).replace(' in', '') + ' yd'; $('ydn').textContent = `of ${st.width} in cotton, including 5% for shrinkage. Buy one extra print repeat if you want the pocket and centre front to match.`;
  const s = $('mark'), P = p => p.map(q => q[0].toFixed(2) + ',' + q[1].toFixed(2)).join(' '); s.setAttribute('viewBox', `0 0 ${W} ${n.H.toFixed(2)}`);
  s.innerHTML = n.items.map(({ p, x, y }) => `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)})"><polygon points="${P(p.cut)}" fill="var(--sun)" stroke="var(--ink)" stroke-width=".12"/><polygon points="${P(p.seam)}" fill="none" stroke="var(--ink)" stroke-width=".07" stroke-dasharray=".4 .3"/>${p.grain ? `<path d="M${p.grain.map(q => q.join(' ')).join('L')}" stroke="var(--ink)" stroke-width=".07"/>` : ''}<text x="${((p.box[0] + p.box[2]) / 2).toFixed(2)}" y="${(p.id === 'yoke' ? p.label[1] + .4 : (p.box[1] + p.box[3]) / 2 + (p.id === 'collar' ? .6 : 2)).toFixed(2)}" text-anchor="middle" style="font-size:1.25px;paint-order:stroke;stroke:var(--sun);stroke-width:.5px">${p.id === 'pocket' ? 'Pocket' : ESC(p.name)}</text></g>`).join('');
  $('cut').innerHTML = d.order.map(i => d.P[i]).map(p => `<li>${ESC(p.name)}${p.qty > 1 ? ' ×' + p.qty : ''}<span>${frac(p.w).replace(' in', '')} × ${frac(p.h)}</span></li>`).join('');
  for (const b of $('widths').children) b.setAttribute('aria-pressed', +b.dataset.w === st.width);
}
let last = '';
function redraft(sim = true) {
  for (const k of [...KEYS, 'ease']) if (document.activeElement !== $(k)) $(k).value = st[k]; $('sa').value = st.sa; for (const b of $('sizes').children) b.setAttribute('aria-pressed', b.textContent === st.size);
  try { const m = {}; for (const k of [...KEYS, 'ease', 'sa']) { m[k] = +st[k]; const el = $(k); if (k !== 'sa' && !(m[k] >= +el.min && m[k] <= +el.max)) throw new Error(`${el.parentNode.firstChild.textContent.replace(' (in)', '')} should be ${el.min} to ${el.max} in.`); } const n = D.draft(m); if (!D.nest(D.allPieces(n), st.width - 1)) throw new Error('The back is wider than this fabric. Choose 58 in fabric.'); d = n; $('err').textContent = ''; } catch (e) { $('err').textContent = e.message; if (!d) { st = fresh(); d = D.draft(st); } else return; }
  $('fin').innerHTML = Object.entries(d.finished).map(([a, b]) => `<dt>${a}</dt><dd>${frac(b)}</dd>`).join(''); marker(); keep(); if (sim) drape();
}
const keep = () => { const o = { ...st, s: Math.round(st.s * 100) / 100 }; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };
window.claude?.hot?.snapshot?.(() => st);

$('sizes').innerHTML = Object.keys(D.SIZES).map(k => `<button>${k}</button>`).join(''); $('sizes').onclick = e => { const k = e.target.textContent; if (e.target.tagName === 'BUTTON') { Object.assign(st, { size: k }, D.SIZES[k]); redraft(); } };
/* prints the person loads: kept as JPEGs in this browser's own storage */
const store = (mode, f) => new Promise((ok, no) => { const r = indexedDB.open('camp-shirt-prints', 1); r.onupgradeneeded = () => r.result.createObjectStore('p', { keyPath: 'id' }); r.onerror = () => no(r.error); r.onsuccess = () => { const db = r.result, t = db.transaction('p', mode), q = f(t.objectStore('p')); t.oncomplete = () => { db.close(); ok(q && q.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; }; });
const say = t => $('note').textContent = t;
function enlist(o) { return new Promise((ok, no) => { const im = new Image(); im.onload = () => { Print.MOTIFS[o.id] = { name: o.name, image: im, small: im, user: 1, btn: '#d9c7a0', bg: '#ffffff' }; im._p = Promise.resolve(); ok(); }; im.onerror = no; im.src = URL.createObjectURL(o.blob); }); }
function shelf() { const U = Object.entries(Print.MOTIFS), B = ([k, m]) => `<button data-k="${ESC(k)}"><canvas width="120" height="120"></canvas><span>${ESC(m.name)}</span></button>`;
  $('mine').innerHTML = U.filter(([, m]) => m.user).reverse().map(B).join(''); $('stock').innerHTML = U.filter(([, m]) => !m.user).map(B).join(''); thumbs = ''; swatches(); }
async function addFiles(files) { let n = 0, kept = true, last = null; for (const f of files) { say('Loading ' + f.name + '…'); const u = URL.createObjectURL(f); try { const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = u; }); const s = Math.min(1, 2048 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s)); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .9)); if (!blob) throw 0;
      const o = { id: 'u' + Date.now().toString(36) + n, name: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 18) || 'My print', blob }; await enlist(o); last = o.id; n++; try { await store('readwrite', s => s.put(o)); } catch { kept = false; } } catch { say(f.name + ' would not open. Use a JPEG, PNG or WebP picture.'); $('own').value = ''; if (last) { shelf(); wear({ motif: last }); } return; } finally { URL.revokeObjectURL(u); } }
  $('own').value = ''; if (!n) return; shelf(); wear({ motif: last }); $('motifs').scrollTo({ left: 0 }); say((n > 1 ? n + ' prints added' : 'Print added') + (kept ? ' and saved on this device.' : ' for now. This browser will not save it, so load it again next time.')); }
$('own').onchange = e => addFiles([...e.target.files]);
const stage = document.querySelector('.stage'); stage.ondragover = e => e.preventDefault(); stage.ondrop = e => { e.preventDefault(); const f = [...e.dataTransfer.files].filter(f => /^image\//.test(f.type)); if (f.length) addFiles(f); };
$('drop').onclick = async () => { const k = st.motif, m = Print.MOTIFS[k]; if (!m || !m.user) return; try { await store('readwrite', s => s.delete(k)); } catch {} delete Print.MOTIFS[k]; URL.revokeObjectURL(m.image.src); st.motif = 'sunflower'; shelf(); wear({}); say(m.name + ' removed from this page. Your original picture is untouched.'); };
$('ways').innerHTML = Object.entries(Print.WAYS).map(([k, w]) => `<button data-k="${k}" aria-label="${w.name}" title="${w.name}" style="background:linear-gradient(135deg,${w.bg} 50%,${w.f2} 50% 75%,${w.st} 75%)"></button>`).join('');
let thumbs = '';
function swatches() { for (const b of $('motifs').querySelectorAll('button')) { b.setAttribute('aria-pressed', !own && b.dataset.k === st.motif); if (thumbs !== st.way) { const c = b.firstChild.getContext('2d'); c.drawImage(Print.tile(b.dataset.k, st.way, 220), 0, 0, 120, 120, 0, 0, 120, 120); } } thumbs = st.way; for (const b of $('ways').children) { const fixed = !own && !!Print.MOTIFS[st.motif].image; b.disabled = fixed; b.setAttribute('aria-pressed', !own && !fixed && b.dataset.k === st.way); } $('drop').hidden = !Print.MOTIFS[st.motif].user; $('rep').value = st.rep; $('repl').textContent = `Print repeat, ${st.rep} in`; }
const wear = o => { say(''); Object.assign(st, o); paint(); swatches(); keep(); };
$('motifs').onclick = e => { const b = e.target.closest('button'); if (b) wear({ motif: b.dataset.k }); }; $('ways').onclick = e => { if (e.target.dataset.k) wear({ way: e.target.dataset.k }); };
$('mix').onclick = () => { const pick = (o, not) => { const k = Object.keys(o).filter(x => x !== not && x !== 'solid'); return k[Math.random() * k.length | 0]; }; wear({ motif: pick(Print.MOTIFS, st.motif), way: pick(Print.WAYS, st.way) }); $('motifs').querySelector('[aria-pressed=true]').scrollIntoView({ block: 'nearest', inline: 'center', behavior: still ? 'auto' : 'smooth' }); };
let tm; for (const k of [...KEYS, 'ease']) $(k).oninput = e => { st[k] = parseFloat(e.target.value); st.size = Object.keys(D.SIZES).find(z => st.ease === 8 && KEYS.every(q => D.SIZES[z][q] === st[q])) || 'Custom'; clearTimeout(tm); tm = setTimeout(redraft, 450); };
$('sa').onchange = e => { st.sa = +e.target.value; redraft(); };
$('rep').oninput = e => { const v = +e.target.value; if (v >= 2) { st.rep = v; paintSoon(); preview(); swatches(); keep(); } };
$('apart').oninput = e => { goal = null; st.s = e.target.value / 100; modes(); pose(); frame(); }; $('apart').onchange = keep; $('modes').onclick = e => { if (e.target.dataset.s) goal = e.target.dataset.s / 100; };
$('widths').onclick = e => { if (!e.target.dataset.w) return; const o = st.width; st.width = +e.target.dataset.w; if (!D.nest(D.allPieces(d), st.width - 1)) { st.width = o; $('ydn').textContent = 'The back is wider than 44 in fabric at this size. Use 58 in.'; return; } marker(); keep(); };

let dl; const dlp = window.claude?.use ? claude.use('downloads').then(x => dl = x).catch(() => null) : Promise.resolve(null);
function glb() { const s = st.s; st.s = 0; pose(); const g = new THREE.Group(); g.name = 'Camp shirt size ' + st.size; g.scale.setScalar(.0254); const mat = mats.both.clone(); mat.onBeforeCompile = () => {}; const flip = 1; for (const o of root.children) if (o.isMesh && o.visible && !/wrong side/.test(o.name) && o.material !== mats.ring) { const m = new THREE.Mesh(o.geometry.clone(), o.material === btnM ? btnM : mat); m.name = o.name; m.position.copy(o.position); m.quaternion.copy(o.quaternion); if (o.material !== btnM) { const uv = m.geometry.attributes.uv, r = fabric.repeat; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r.x, 1 - uv.getY(i) * r.y * flip); const t = m.geometry.index; m.geometry.setIndex(t.clone()); } g.add(m); }
  const t = fabric.clone(); t.repeat.set(1, 1); t.flipY = false; const src = fabric.image, c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); t.image = c; t.needsUpdate = true; mat.map = t; st.s = s; pose();
  return new Promise((ok, no) => new THREE.GLTFExporter().parse(g, ok, no, { binary: true })); }
async function make(k) { const n = `camp-shirt-${st.size}`, W = st.width - 1, i = info(); if (k === 'letter' || k === 'a4') { const r = Export.tiled(d, i, k); return [`${n}-${k}.pdf`, r.data, 'application/pdf', `${r.pages} pages. Print at 100% and check the 2 in square.`]; } if (k === 'plot') return [`${n}-36in.pdf`, Export.plot(d, i).data, 'application/pdf', 'Print at 100% on a 36 in roll.']; if (k === 'svg') return [`${n}-${st.width}in.svg`, Export.svg(d, W, i), 'image/svg+xml', 'Check one dimension after import. Test the settings on a scrap: a laser can scorch cotton edges.']; if (k === 'dxf') return [`${n}-${st.width}in.dxf`, Export.dxf(d, W, i), 'application/dxf', 'Units are inches. Layers: CUT, MARK, LABEL.']; return [`${n}.glb`, await glb(), 'model/gltf-binary', 'Opens in Blender, Windows 3D Viewer and most 3D apps.']; }
window.makeFile = make;
document.querySelector('.files').onclick = async e => { const k = e.target.dataset.f; if (!k) return; const M = $('msg'); M.textContent = 'Making the file…'; e.target.disabled = true; try { const [filename, data, type, note] = await make(k); await dlp; if (!dl && !window.claude) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type })); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); M.textContent = `${filename}: ${note}`; return; } if (!dl) { M.textContent = 'Saving files is not available in this view. Open the page in Claude while signed in and try again.'; return; } await dl.save({ filename, data: new Blob([data], { type }) }); M.textContent = `${filename}: ${note}`; } catch (x) { M.textContent = /declin|cancel|denied|abort/i.test(x?.code + x?.message) ? 'Not saved.' : 'That file could not be saved. ' + (x?.message || ''); } finally { e.target.disabled = false; } };

async function boot(h) { let o = h && h.size ? h : null; if (!o) try { o = JSON.parse(localStorage.getItem(KEY)); } catch {} if (o && o.v !== 3) { o.motif = 'sunflower'; o.v = 3; }; if (o) for (const k in st) if (typeof o[k] === typeof st[k]) st[k] = o[k]; try { const mine = await Promise.race([store('readonly', s => s.getAll()), new Promise(ok => setTimeout(ok, 2500))]); for (const p of mine || []) await enlist(p).catch(() => {}); } catch {} if (!Print.WAYS[st.way]) st.way = 'shell'; if (!Print.MOTIFS[st.motif]) st.motif = 'sunflower'; $('apart').value = st.s * 100; modes(); for (const [k, m] of Object.entries(Print.MOTIFS)) if (m.image && !m.user) Print.load(k).then(() => { thumbs = ''; swatches(); }); size(); shelf(); paint(); redraft(); loop(); }
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot();
}
