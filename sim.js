/* Sews the drafted panels together and drapes them over a body form (position-based cloth). 3D: inches, y up, z front. */
(function (root) {
  const D = typeof module !== 'undefined' && module.exports ? require('./draft.js') : root.Draft;
  const Tri = typeof module !== 'undefined' && module.exports ? (m => m.default || m)(require('delaunator')) : root.Delaunator;
  const { len, dist, resample, dot, at } = D;
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const h0 = .8;

  function inside(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function segd(p, a, b) { const x = b[0] - a[0], y = b[1] - a[1], t = cl(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1)); return Math.hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t); }

  const twin = { capFY: 'yokeArmF', capF: 'frontArm', capBY: 'yokeArmB', capB: 'backArm' }; // eased seams take their point count from the other side
  function mesh(loop, fixed = [], E = {}, h = h0) {
    const pts = [], tag = {};
    loop.forEach((x, i) => {
      const id = x.e.id, tw = E[(twin[id.slice(0, -1)] || '') + id.slice(-1)], n = Math.max(1, Math.round(len((tw || x.e).pts) / h)); let r = resample(x.e.pts, n); if (x.rev) r = r.reverse();
      const start = pts.length; const idx = r.map((p, k) => start + k); r.pop(); pts.push(...r); tag[x.e.id] = { idx, rev: x.rev };
    });
    const nb = pts.length; for (const t of Object.values(tag)) { t.idx = t.idx.map(i => i % nb); if (t.rev) t.idx.reverse(); }
    const poly = pts.slice(), ok = p => { if (!inside(p, poly)) return false; for (let i = 0; i < nb; i++) if (segd(p, poly[i], poly[(i + 1) % nb]) < h * .55) return false; return true; };
    const fx = fixed.filter(ok); pts.push(...fx);
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), dy = h * .87;
    for (let r = 0, y = y0 + dy; y < y1; y += dy, r++) for (let x = x0 + (r % 2 ? h * .75 : h * .25); x < x1; x += h) { const p = [x + .013 * Math.sin(r * 7 + x), y]; if (ok(p) && fx.every(q => dist(p, q) > h * .6)) pts.push(p); }
    const t = Tri.from(pts).triangles, tris = [];
    for (let i = 0; i < t.length; i += 3) { const a = pts[t[i]], b = pts[t[i + 1]], c = pts[t[i + 2]]; const A = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(A) < .02) continue; if (!inside([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3], poly)) continue; A < 0 ? tris.push(t[i], t[i + 1], t[i + 2]) : tris.push(t[i], t[i + 2], t[i + 1]); }
    return { pts, tris, tag, nb };
  }

  // body form as a signed distance grid
  function body(d) {
    const { k } = d, s = k.chest / 40, r = Math.sqrt(s);
    const cap = (p, a, b, ra, rb, zs = 1) => { const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], t = cl((ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2)); return Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, (ap[2] - ab[2] * t) * zs) - (ra + (rb - ra) * t); };
    const sx = k.SW - 1.9, ang = .62, j = [sx, -k.ds - 1.95 * r, -.2], el = [sx + Math.sin(ang) * 14, j[1] - Math.cos(ang) * 14, .3];
    const smin = (a, b, q) => { const t = Math.max(q - Math.abs(a - b), 0) / q; return Math.min(a, b) - t * t * q / 4; };
    const nr = k.neck / 6.283;
    const f = (x, y, z) => {
      const p = [Math.abs(x), y, z], yy = y / r;
      const w = [[-3, 5.6, 3.1], [-6, 7, 4.5], [-9, 7.4, 5.1], [-13, 7.3, 5.3], [-17, 7.3, 5.4], [-24, 7.6, 5.5], [-60, 7.6, 5.5]];
      let i = 0; while (i < w.length - 2 && yy < w[i + 1][0]) i++; const t = cl((yy - w[i][0]) / (w[i + 1][0] - w[i][0])), a = (w[i][1] + (w[i + 1][1] - w[i][1]) * t) * s, b = (w[i][2] + (w[i + 1][2] - w[i][2]) * t) * s;
      const q = Math.hypot(p[0] / a, z / b); let tor = (q - 1) * (q > .01 ? Math.hypot(p[0], z) / q : b); tor = Math.max(tor, y + 3.2);
      const sh = cap(p, [k.nw - .3, -1.95 * r, -.35], [sx, -k.ds - 1.95 * r, -.2], 1.85 * r, 1.95 * r, .92), ar = cap(p, j, el, 2.0 * r, 1.65 * r), nk = cap([x, y, z], [0, -3, -.9], [0, 5, .5], nr * 1.02, nr * .92);
      return smin(smin(smin(tor, sh, 2.2), ar, 1.2), nk, .8);
    };
    const g = .7, X = 22 * r, Y0 = -38 * r, Y1 = 5, Z = 9.5 * r, nx = Math.ceil(2 * X / g) + 1, ny = Math.ceil((Y1 - Y0) / g) + 1, nz = Math.ceil(2 * Z / g) + 1, G = new Float32Array(nx * ny * nz);
    for (let c = 0, m = 0; c < nz; c++) for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) G[m++] = f(-X + a * g, Y0 + b * g, -Z + c * g);
    return field({ G, X, Y0, Z, g, nx, ny, nz });
  }
  // look-up of distance and outward direction in a sampled solid
  function field({ G, X, Y0, Z, g, nx, ny, nz }) {
    const out = [0, 0, 0, 0];
    return { q(x, y, z) { // distance and gradient
      const a = (x + X) / g, b = (y - Y0) / g, c = (z + Z) / g; if (!(a > 0 && b > 0 && c > 0 && a < nx - 1 && b < ny - 1 && c < nz - 1)) { out[0] = 9; return out; }
      const i = a | 0, j = b | 0, l = c | 0, u = a - i, v = b - j, w = c - l, o = i + nx * (j + ny * l), A = nx, B = nx * ny;
      const x00 = G[o], x10 = G[o + 1], x01 = G[o + A], x11 = G[o + A + 1], y00 = G[o + B], y10 = G[o + B + 1], y01 = G[o + A + B], y11 = G[o + A + B + 1];
      const p0 = x00 + (x10 - x00) * u, p1 = x01 + (x11 - x01) * u, q0 = y00 + (y10 - y00) * u, q1 = y01 + (y11 - y01) * u, r0 = p0 + (p1 - p0) * v, r1 = q0 + (q1 - q0) * v;
      out[0] = r0 + (r1 - r0) * w; let gx = ((x10 - x00) * (1 - v) + (x11 - x01) * v) * (1 - w) + ((y10 - y00) * (1 - v) + (y11 - y01) * v) * w, gy = (p1 - p0) * (1 - w) + (q1 - q0) * w, gz = r1 - r0, L = Math.hypot(gx, gy, gz) || 1; out[1] = gx / L; out[2] = gy / L; out[3] = gz / L; return out; } };
  }

  function build(d, man) { // man: a body's sampled solid, or nothing for the plain form
    const { k, P } = d, form = man ? field(man) : body(d), ys = []; for (let y = k.buttons[0]; y < k.hem - .3; y += h0) ys.push(y);
    const names = ['back', 'yoke', 'frontL', 'frontR', 'sleeveL', 'sleeveR', 'collar'], M = {};
    for (const n of names) if (n !== 'frontR') M[n] = mesh(P[n].loop, n === 'frontL' ? ys.map(y => [0, y]) : [], d.E);
    // right front is the exact mirror of the left
    { const m = M.frontL, t = []; for (let i = 0; i < m.tris.length; i += 3) t.push(m.tris[i], m.tris[i + 2], m.tris[i + 1]); const tag = {}; for (const a in m.tag) tag[a.replace(/L$/, 'R')] = m.tag[a]; M.frontR = { pts: m.pts.map(p => [-p[0], p[1]]), tris: t, tag, nb: m.nb }; }
    const off = {}; let nv = 0; for (const n of names) { off[n] = nv; nv += M[n].pts.length; }
    const par = Int32Array.from({ length: nv }, (_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    const sew = (a, ea, b, eb) => { const A = M[a].tag[ea].idx, B = M[b].tag[eb].idx; if (A.length !== B.length) throw new Error(`seam ${ea}/${eb}: ${A.length} vs ${B.length}`); A.forEach((x, i) => { par[find(off[a] + x)] = find(off[b] + B[i]); }); };
    for (const s of ['L', 'R']) {
      const f = 'front' + s, v = 'sleeve' + s;
      sew('back', 'backTop' + s, 'yoke', 'yokeBack' + s); sew(f, 'frontTop' + s, 'yoke', 'yokeFront' + s); sew(f, 'frontSide' + s, 'back', 'backSide' + s);
      sew(v, 'capFY' + s, 'yoke', 'yokeArmF' + s); sew(v, 'capF' + s, f, 'frontArm' + s); sew(v, 'capBY' + s, 'yoke', 'yokeArmB' + s); sew(v, 'capB' + s, 'back', 'backArm' + s); sew(v, 'underF' + s, v, 'underB' + s);
      sew('collar', 'colB' + s, 'yoke', 'yokeNeckB' + s); sew('collar', 'colS' + s, 'yoke', 'yokeNeckF' + s); sew('collar', 'colF' + s, f, 'frontNeck' + s);
    }
    const pid = new Int32Array(nv).fill(-1), v2p = new Int32Array(nv); let np = 0; for (let i = 0; i < nv; i++) { const r = find(i); if (pid[r] < 0) pid[r] = np++; v2p[i] = pid[r]; }

    // ---- starting shape
    const C = 4 * k.Q, a0 = C / 5.475, b0 = .72 * a0;
    const onBody = (p, z) => { const th = cl(p[0] / k.Q, -1, 1) * Math.PI / 2, dn = Math.max(0, k.down([Math.abs(p[0]), p[1]])), q = Math.sin(cl(dn / (k.AD - 1.5)) * Math.PI / 2) ** .7, u = sm(0, k.AD, dn); return [p[0] * (1 - u) + a0 * Math.sin(th) * u, -p[1], z * b0 * Math.max(.35, Math.cos(th)) * q]; };
    const Bt = [-k.ext, k.buttons[0] - .9], nk = k.fNeckAll, Rn = at(nk, k.nB + k.nC * .28).p; // roll line of the open collar
    const rd = [Rn[0] - Bt[0], Rn[1] - Bt[1]], rl = Math.hypot(...rd), rn = [rd[1] / rl, -rd[0] / rl]; // toward lapel
    const lapSide = p => (p[0] - Bt[0]) * rn[0] + (p[1] - Bt[1]) * rn[1], lap = p => -Math.abs(0) + lapSide(p) * (lapSide([-k.ext, k.fnd]) > 0 ? 1 : -1);
    const flip = p => { const t = lapSide(p); return [p[0] - 2 * t * rn[0], p[1] - 2 * t * rn[1]]; };
    const front = p => onBody(p, 1);
    const yokeMap = p => { const q = [Math.abs(p[0]), p[1]], t = k.down(q); if (t >= 0) { const o = onBody(q, -1); return [-Math.sign(p[0]) * o[0], o[1], o[2]]; } const o = onBody(k.refl(q), 1); return [-Math.sign(p[0]) * o[0], o[1], o[2]]; };
    const cNl = len(k.cNeck), collarMap = () => [0, 0, 0];
    const ph = man ? man.angle : .64, dr = [Math.sin(ph), -Math.cos(ph)], up = [Math.cos(ph), Math.sin(ph)];
    const sleeveMap = (p, s) => { const w = p[0] * s, W = w < 0 ? k.wf : k.wb, R = (k.wf + k.wb) / 6.283, ps = w / W * Math.PI, c = R * Math.cos(ps) - R, z = -R * Math.sin(ps); return [s * (k.SW + dr[0] * p[1] + up[0] * c), -k.ds + dr[1] * p[1] + up[1] * c, z]; };
    const map = { back: p => { const o = onBody(p, -1); return [-o[0], o[1], o[2]]; }, yoke: yokeMap, frontL: front, frontR: p => { const o = front([-p[0], p[1]]); return [-o[0], o[1], o[2] - .15]; }, collar: collarMap, sleeveL: p => sleeveMap(p, 1), sleeveR: p => sleeveMap(p, -1) };
    const X = new Float64Array(np * 3), cnt = new Float64Array(np), flat = [], V0 = new Float64Array(nv * 3);
    for (const n of names) M[n].pts.forEach((p, i) => { const q = map[n](p), v = off[n] + i, j = v2p[v]; flat[v] = p; if (n === 'collar') return; for (let c = 0; c < 3; c++) X[j * 3 + c] += q[c]; cnt[j]++; });
    for (let j = 0; j < np; j++) for (let c = 0; c < 3; c++) X[j * 3 + c] /= cnt[j] || 1;

    // ---- constraints
    const tri = [], E = new Map(), con = [], bend = [];
    for (const n of names) { if (n === 'collar') continue; const T = M[n].tris, sg = n === 'frontR' ? -1 : 1, fr = /^front/.test(n), idle = v => { const p = [M[n].pts[v][0] * sg, M[n].pts[v][1]]; return p[0] < -1e-6 || lap(p) > 0; }; for (let i = 0; i < T.length; i += 3) if (!fr || !(idle(T[i]) && idle(T[i + 1]) && idle(T[i + 2]))) { for (let c = 0; c < 3; c++) tri.push(v2p[off[n] + T[i + c]]); for (let c = 0; c < 3; c++) { const a = T[i + c], b = T[i + (c + 1) % 3], op = T[i + (c + 2) % 3], key = n + Math.min(a, b) + '_' + Math.max(a, b), g = E.get(key); if (g) { g.op.push(op); } else E.set(key, { n, a, b, op: [op] }); } } }
    for (const g of E.values()) { const o = off[g.n], F = M[g.n].pts, i = v2p[o + g.a], j = v2p[o + g.b]; if (i !== j) con.push([i, j, dist(F[g.a], F[g.b])]);
      if (g.op.length === 2) { const a = g.op[0], b = g.op[1], i = v2p[o + a], j = v2p[o + b]; if (i === j) continue; bend.push([i, j, dist(F[a], F[b]), .3]); } }
    // buttons hold left centre-front over right centre-front
    const ties = []; M.frontL.pts.forEach((p, i) => { if (Math.abs(p[0]) < 1e-6 && p[1] >= k.buttons[0] - .01) ties.push([v2p[off.frontL + i], v2p[off.frontR + i]]); });
    const layers = []; M.frontL.pts.forEach((p, i) => { if (p[0] > .4 && p[0] < 2.6 && p[1] > k.buttons[0]) bend.push([v2p[off.frontL + i], v2p[off.frontR + i], 2 * p[0], .4]); });
    const V = new Float64Array(np * 3), O = new Float64Array(np * 3), NN = new Float64Array(np * 3);
    const cI = Int32Array.from(con.flatMap(c => [c[0], c[1]])), cR = Float64Array.from(con, c => c[2]), bI = Int32Array.from(bend.flatMap(c => [c[0], c[1]])), bR = Float64Array.from(bend, c => c[2]), bK = Float64Array.from(bend, c => c[3]);
    function normals() { NN.fill(0); for (let i = 0; i < tri.length; i += 3) { const a = tri[i] * 3, b = tri[i + 1] * 3, c = tri[i + 2] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { NN[q] += x; NN[q + 1] += y; NN[q + 2] += z; } } for (let i = 0; i < np * 3; i += 3) { const l = Math.hypot(NN[i], NN[i + 1], NN[i + 2]) || 1; NN[i] /= l; NN[i + 1] /= l; NN[i + 2] /= l; } }
    function solveC(I, R, K, k0) { for (let m = 0, n = R.length; m < n; m++) { const i = I[2 * m] * 3, j = I[2 * m + 1] * 3, x = X[j] - X[i], y = X[j + 1] - X[i + 1], z = X[j + 2] - X[i + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-6, c = (K ? K[m] : k0) * .5 * (l - R[m]) / l; X[i] += x * c; X[i + 1] += y * c; X[i + 2] += z * c; X[j] -= x * c; X[j + 1] -= y * c; X[j + 2] -= z * c; } }
    function collide(fr) { for (let i = 0; i < np * 3; i += 3) { const g = form.q(X[i], X[i + 1], X[i + 2]); if (g[0] < .14) { const h = Math.min(.5, .14 - g[0]); X[i] += g[1] * h; X[i + 1] += g[2] * h; X[i + 2] += g[3] * h; for (let c = 0; c < 3; c++) X[i + c] -= (X[i + c] - O[i + c]) * fr; } } }
    function step(n = 1, damp = .96, grav = 45) {
      const dt = 1 / 60;
      for (let it = 0; it < n; it++) {
        O.set(X); for (let i = 0; i < np * 3; i += 3) { V[i + 1] -= grav * dt; for (let c = 0; c < 3; c++) X[i + c] += cl(V[i + c] * dt, -.6, .6); }
        for (let q = 0; q < 10; q++) {
          solveC(cI, cR, null, 1); if (q % 2) solveC(bI, bR, bK);
          for (const [i, j] of ties) for (let c = 0; c < 3; c++) { const a = i * 3 + c, b = j * 3 + c, m = (X[a] - X[b]) / 2; X[a] -= m; X[b] += m; }
          if (q % 2) collide(.12);
        }
        normals();
        for (const L of layers) for (const i of L.a) { const a = i * 3; let bd = 1e9, b = -1; for (const j of L.b) { const c = j * 3, x = X[a] - X[c], y = X[a + 1] - X[c + 1], z = X[a + 2] - X[c + 2], q = x * x + y * y + z * z; if (q < bd && j !== i) { bd = q; b = c; } } if (bd > 6) continue; const h = (X[a] - X[b]) * NN[b] + (X[a + 1] - X[b + 1]) * NN[b + 1] + (X[a + 2] - X[b + 2]) * NN[b + 2]; if (h < L.t) for (let c = 0; c < 3; c++) X[a + c] += NN[b + c] * (L.t - h) * .6; }
        collide(.35);
        for (let i = 0; i < np * 3; i++) V[i] = (X[i] - O[i]) / dt * damp;
      }
    }
    /* After the body has draped: lap the button bands, turn the lapels back and roll the collar over the shirt. */
    function finish() {
      normals(); const X0 = X.slice(), N0 = NN.slice(), sTot = k.nB + k.nC * .28;
      const S = (n, p, lift) => { const { pts: F, tris: T } = M[n]; let best = null; for (let i = 0; i < T.length; i += 3) { const a = F[T[i]], b = F[T[i + 1]], c = F[T[i + 2]], de = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]), u = ((b[1] - c[1]) * (p[0] - c[0]) + (c[0] - b[0]) * (p[1] - c[1])) / de, v = ((c[1] - a[1]) * (p[0] - c[0]) + (a[0] - c[0]) * (p[1] - c[1])) / de, m = Math.min(u, v, 1 - u - v); if (!best || m > best.m) best = { m, i, w: [u, v, 1 - u - v] }; if (m >= 0) break; }
        const r = [0, 0, 0], w = best.w.map(x => Math.max(0, x)), ws = w[0] + w[1] + w[2]; for (let e = 0; e < 3; e++) { const q = v2p[off[n] + T[best.i + e]] * 3; for (let c = 0; c < 3; c++) r[c] += w[e] / ws * (X0[q + c] + N0[q + c] * lift); } return r; };
      const put = (n, i, r) => { const q = v2p[off[n] + i] * 3; X[q] = r[0]; X[q + 1] = r[1]; X[q + 2] = r[2]; }, m1 = p => [-p[0], p[1]];
      // surface of one half, in front coordinates (runs on over the shoulder on to the yoke) or back coordinates
      const Sf = (s, p, lift) => k.down(p) < 1 ? (q => S('yoke', s === 'L' ? m1(q) : q, lift))(k.refl(p)) : S('front' + s, s === 'L' ? p : m1(p), lift), Sb = (s, p, lift) => S('yoke', s === 'L' ? m1(p) : p, lift);
      for (const s of ['L', 'R']) { const o = s === 'L' ? 'R' : 'L', sg = s === 'L' ? 1 : -1; M['front' + s].pts.forEach((p0, i) => { const p = [p0[0] * sg, p0[1]], l = lap(p);
        if (l > 0) return put('front' + s, i, Sf(s, flip(p), .04 + .12 * sm(0, .5, l)));
        if (p[0] < -1e-6) put('front' + s, i, Sf(o, [-p[0], p[1]], sg * .13)); else if (p[0] < 1.5 && p[1] > Bt[1]) put('front' + s, i, Sf(s, p, sg * .065 * (1 - p[0] / 1.5))); }); }
      M.collar.pts.forEach((p, i) => {
        const s = p[0] > 0 ? 'R' : 'L', t = cl(Math.abs(p[0]) / k.xe) * cNl, v = Math.max(0, p[1] - at(k.cNeck, t).p[1]), st = 1.1 * (1 - sm(k.nA * .5, k.nA + sTot, t)); if (v < 1e-3) return;
        const back = t <= k.nA, a = back ? at(k.bNeck, t) : at(nk, t - k.nA), q = a.p; let e = [a.t[1], -a.t[0]]; if (back ? e[1] > 0 : (e[0] > .05 || (Math.abs(e[0]) <= .05 && e[1] > 0))) e = [-e[0], -e[1]];
        const map = back ? Sb : Sf; if (t > k.nA + sTot) return put('collar', i, map(s, flip([q[0] + e[0] * v, q[1] + e[1] * v]), .3));
        const B = map(s, q, 0); let dn = [-e[0], -e[1]]; if (!back) { const z = [q[0] + e[0], q[1] + e[1]], r = flip(z), rq = flip(q), g = sm(0, sTot, t - k.nA), re = [r[0] - rq[0], r[1] - rq[1]]; dn = [dn[0] + (re[0] - dn[0]) * g, dn[1] + (re[1] - dn[1]) * g]; const L = Math.hypot(...dn); dn = [dn[0] / L, dn[1] / L]; }
        const N = map(s, q, 1), nn = [N[0] - B[0], N[1] - B[1], N[2] - B[2]], ol = Math.hypot(nn[0], nn[2]) || 1, out = [nn[0] / ol, 0, nn[2] / ol], f = v - st, lean = .12;
        if (f <= 0) return put('collar', i, [B[0] - out[0] * v * lean, B[1] + v, B[2] - out[2] * v * lean]);
        const w = f - st * .92; if (w >= 0) return put('collar', i, map(s, [q[0] + dn[0] * w, q[1] + dn[1] * w], .3));
        const h = st - f, o = .3 * Math.sin(Math.min(1, f / Math.max(.3, st)) * Math.PI / 2); put('collar', i, [B[0] + out[0] * (o - h * lean) + nn[0] * .1 * (f / st), B[1] + h + nn[1] * .3 * (f / st), B[2] + out[2] * (o - h * lean) + nn[2] * .1 * (f / st)]);
      });
    }
    function tidy() { for (let i = 0; i < np * 3; i += 3) { const g = form.q(X[i], X[i + 1], X[i + 2]); if (g[0] < .16) { const h = Math.min(1, .16 - g[0]); X[i] += g[1] * h; X[i + 1] += g[2] * h; X[i + 2] += g[3] * h; } } }
    function strain() { let s = 0, m = 0; for (let q = 0; q < cR.length; q++) { const i = cI[2 * q] * 3, j = cI[2 * q + 1] * 3, l = Math.hypot(X[i] - X[j], X[i + 1] - X[j + 1], X[i + 2] - X[j + 2]) / cR[q] - 1; s += Math.abs(l); m = Math.max(m, Math.abs(l)); } return { mean: s / cR.length, max: m }; }
    return { names, M, off, nv, np, v2p, X, V, step, finish: () => { finish(); if (man) { tidy(); tidy(); } }, strain, form, flat };
  }
  const api = { build, mesh, inside }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Sim = api;
})(typeof window !== 'undefined' ? window : globalThis);
