/* Camp shirt pattern draft. Units: inches. x across, y DOWN. Every piece is drawn right side up, full size. */
(function (root) {
  const SIZES = {
    XS:  { chest: 34, neck: 14,   shoulder: 17,   length: 27.5, sleeve: 8.75 },
    S:   { chest: 37, neck: 14.75,shoulder: 18,   length: 28.5, sleeve: 9 },
    M:   { chest: 40, neck: 15.5, shoulder: 19,   length: 29.5, sleeve: 9.5 },
    L:   { chest: 43, neck: 16.25,shoulder: 20,   length: 30.5, sleeve: 10 },
    XL:  { chest: 46, neck: 17,   shoulder: 21,   length: 31.5, sleeve: 10.5 },
    '2XL': { chest: 50, neck: 18, shoulder: 22,   length: 32.5, sleeve: 11 },
    '3XL': { chest: 54, neck: 19, shoulder: 23,   length: 33.5, sleeve: 11.5 },
  };
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const len = p => { let l = 0; for (let i = 1; i < p.length; i++) l += dist(p[i - 1], p[i]); return l; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const mir = p => p.map(q => [-q[0], q[1]]);
  const rev = p => p.slice().reverse();
  function bez(a, b, c, d, n = 48) {
    const o = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      o.push([a[0] * w[0] + b[0] * w[1] + c[0] * w[2] + d[0] * w[3], a[1] * w[0] + b[1] * w[1] + c[1] * w[2] + d[1] * w[3]]);
    }
    return o;
  }
  const join = (...ps) => ps.reduce((o, p) => o.concat(o.length ? p.slice(1) : p), []);
  // point and unit tangent at arc length s
  function at(p, s) {
    for (let i = 1; i < p.length; i++) {
      const l = dist(p[i - 1], p[i]);
      if (s <= l || i === p.length - 1) { const t = l ? Math.min(1, Math.max(0, s / l)) : 0; const d = sub(p[i], p[i - 1]); return { p: mix(p[i - 1], p[i], t), t: [d[0] / l, d[1] / l] }; }
      s -= l;
    }
  }
  const resample = (p, n) => { const L = len(p), o = [p[0]]; for (let i = 1; i < n; i++) o.push(at(p, L * i / n).p); o.push(p[p.length - 1]); return o; };
  // split a polyline where f changes sign
  function split(p, f) {
    for (let i = 1; i < p.length; i++) {
      const a = f(p[i - 1]), b = f(p[i]);
      if ((a < 0) !== (b < 0)) { const m = mix(p[i - 1], p[i], a / (a - b)); return [[...p.slice(0, i), m], [m, ...p.slice(i)]]; }
    }
    throw new Error('split line misses curve');
  }
  const cutAt = (p, s) => { let c = 0; return split(p, q => { const i = p.indexOf(q); let l = 0; for (let k = 1; k <= i; k++) l += dist(p[k - 1], p[k]); return l - s; }); };
  function solve(f, lo, hi) { for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; f(m) > 0 ? hi = m : lo = m; } return (lo + hi) / 2; }
  const area = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };

  // tight inside curves make the offset cross itself: snip those tiny loops off
  function unloop(p) {
    for (let guard = 0; guard < 20; guard++) {
      let hit = null; const n = p.length;
      for (let i = 0; i < n && !hit; i++) for (let k = 2; k < 40 && k < n - 2; k++) {
        const a = p[i], b = p[(i + 1) % n], c = p[(i + k) % n], d = p[(i + k + 1) % n], r = sub(b, a), s = sub(d, c), x = r[0] * s[1] - r[1] * s[0]; if (Math.abs(x) < 1e-12) continue;
        const q = sub(c, a), t = (q[0] * s[1] - q[1] * s[0]) / x, u = (q[0] * r[1] - q[1] * r[0]) / x;
        if (t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9) { hit = [i, k, add(a, r, t)]; break; }
      }
      if (!hit) return p;
      const [i, k, m] = hit, keep = [m]; for (let j = i + k + 1; j < i + n + 1; j++) keep.push(p[j % n]); p = keep;
    }
    return p;
  }
  // offset a closed loop of segments [{pts, sa}] outward, each by its own allowance
  function offset(loop) {
    const segs = [];
    for (const e of loop) for (let i = 1; i < e.pts.length; i++) if (dist(e.pts[i - 1], e.pts[i]) > 1e-4) segs.push([e.pts[i - 1], e.pts[i], e.sa]);
    const sgn = Math.sign(area(segs.map(s => s[0])));
    const L = segs.map(([a, b, o]) => { const l = dist(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [d[1] * sgn, -d[0] * sgn]; return { a: add(a, n, o), b: add(b, n, o), d, n, o }; });
    const out = [];
    L.forEach((s, i) => {
      const q = L[(i + 1) % L.length], c = s.d[0] * q.d[1] - s.d[1] * q.d[0];
      if (Math.abs(c) < 0.02) { if (Math.abs(s.o - q.o) < 1e-6) out.push(mix(s.b, q.a, .5)); else out.push(s.b, q.a); return; }
      const r = sub(q.a, s.a), t = (r[0] * q.d[1] - r[1] * q.d[0]) / c, m = add(s.a, s.d, t);
      if (dist(m, s.b) > 2.2 * Math.max(s.o, q.o, .05)) out.push(s.b, q.a); else out.push(m);
    });
    return unloop(out);
  }

  function draft(o) {
    const { chest, neck, shoulder, length, sleeve } = o, ease = o.ease ?? 8, SA = o.sa ?? .5;
    const Q = (chest + ease) / 4, nw = neck / 6 + .3, bnd = .95, fnd = nw + .55, SW = shoulder / 2, ds = .26 * (SW - nw);
    const AD = Q * .45 + 4.9, hem = bnd + length, HEM = 1, SHEM = 1.25, ext = .75, yk = bnd + 3, fwd = 1;
    if (SW > Q - .75) throw new Error('Shoulder width is too wide for this chest and ease.');
    const H = [nw, 0], T = [SW, ds], U = [Q, AD], sl = dist(H, T), np = [-(ds) / sl, (SW - nw) / sl];
    const down = p => dot(sub(p, H), np);           // distance below the natural shoulder line
    const refl = p => add(p, np, -2 * down(p));
    const arm = inset => { const P = [SW - inset, ds + (AD - ds) * .55]; return join(bez(T, add(T, np, 1.7), [P[0], P[1] - 1.6], P, 40), bez(P, [P[0], P[1] + (AD - P[1]) * .62], [Q - (Q - P[0]) * .62, AD], U, 40)); };
    const bNeck = bez([0, bnd], [nw * .55, bnd], add(H, np, .5), H), fNeckAll = rev(bez([0, fnd], [nw * .62, fnd], add(H, np, fnd * .55), H));
    const bArm = arm(.45), fArm = arm(.95);
    const [bArmY, bArmB] = split(bArm, p => p[1] - yk);
    const [fNeckY, fNeck] = split(fNeckAll, p => down(p) - fwd), [fArmY, fArmF] = split(fArm, p => down(p) - fwd);
    const e = {}, E = (id, pts, sa = SA) => (e[id] = { id, pts, sa });

    // ---- sleeve: cap solved so each half matches its armhole plus a little ease
    const LF = len(fArm), LB = len(bArm), capEase = .3, CH = .245 * (LF + LB);
    const cap = (w, front) => bez([0, 0], [w * (front ? .40 : .46), 0], [w * (front ? .52 : .50), CH], [w, CH], 64);
    const wf = solve(w => len(cap(w, true)) - LF - capEase / 2, 4, 20), wb = solve(w => len(cap(w, false)) - LB - capEase / 2, 4, 20);
    const taper = .55, SL = sleeve;
    const capF = cap(wf, true), capB = cap(wb, false);
    const kF = len(capF) / LF, kB = len(capB) / LB;
    const [cF1, cF2] = cutAt(capF, len(fArmY) * kF), [cB1, cB2] = cutAt(capB, len(bArmY) * kB);

    // ---- collar: neck edge solved to match the neckline from centre back to centre front
    const nA = len(bNeck), nB = len(fNeckY), nC = len(fNeck), Lc = nA + nB + nC, CB = 2.9, rise = .6;
    const cn = x => bez([0, 0], [x * .42, 0], [x * .74, -.12], [x, -rise], 80);
    const xe = solve(x => len(cn(x)) - Lc, Lc * .8, Lc * 1.05), cNeck = cn(xe), cTip = [xe + .55, 2.35];
    const [c1, cr] = cutAt(cNeck, nA), [c2, c3] = cutAt(cr, nB);

    // facing inner edge, in front coordinates before it is folded out
    const fs = [fNeck[0], fArmF[0]], fsl = dist(...fs), fEnd = mix(fs[0], fs[1], Math.min(.5, 1.6 / fsl)), fw = 2.1;
    const fInner = join(bez(fEnd, add(fEnd, [-.1, 2.2]), [fw, fnd + 2.2], [fw, fnd + 5], 40), [[fw, fnd + 5], [fw, hem]]);
    const unfold = p => p.map(q => [-2 * ext - q[0], q[1]]);

    const P = {};
    const side = (s) => { // edges for one half; s = 'R' keeps +x for back, yoke and collar
      const m = s === 'R' ? p => p : mir, f = s === 'L' ? p => p : mir;
      E('backTop' + s, m([[0, yk], bArmB[0]])); E('backArm' + s, m(bArmB)); E('backSide' + s, m([U, [Q, hem]])); E('backHem' + s, m([[Q, hem], [0, hem]]), HEM);
      E('yokeBack' + s, m([[0, yk], bArmB[0]])); E('yokeArmB' + s, m(bArmY)); E('yokeArmF' + s, m(fArmY.map(refl)));
      E('yokeFront' + s, m(fs.map(refl))); E('yokeNeckB' + s, m(bNeck)); E('yokeNeckF' + s, m(fNeckY.map(refl)));
      E('frontTop' + s, f(fs)); E('frontArm' + s, f(fArmF)); E('frontSide' + s, f([U, [Q, hem]])); E('frontHem' + s, f([[Q, hem], [-ext, hem]]), HEM);
      E('frontEdge' + s, f([[-ext, fnd], [-ext, hem]]), 0); E('frontNeck' + s, f(fNeck)); E('frontLap' + s, f([[0, fnd], [-ext, fnd]]));
      E('faceNeck' + s, f(unfold(join(fNeck, [[0, fnd], [-ext, fnd]])))); E('faceTop' + s, f(unfold([fs[0], fEnd]))); E('faceIn' + s, f(unfold(fInner)), .25); E('faceHem' + s, f(unfold([[-ext, hem], [fw, hem]])), HEM);
      const F = s === 'L' ? mir : p => p, B = s === 'L' ? p => p : mir; // sleeve: front faces viewer's left on the left sleeve
      const uf = [wf, CH], ub = [wb, CH], hf = [wf - taper, SL], hb = [wb - taper, SL], tk = taper / (SL - CH);
      E('capFY' + s, F(cF1)); E('capF' + s, F(cF2)); E('capBY' + s, B(cB1)); E('capB' + s, B(cB2));
      E('underF' + s, F([uf, hf])); E('underB' + s, B([ub, hb])); E('slvHemF' + s, F([hf, [0, SL]])); E('slvHemB' + s, B([hb, [0, SL]]));
      const tf = [hf[0] + tk * SHEM, SL + SHEM], tb = [hb[0] + tk * SHEM, SL + SHEM];
      E('turnF' + s, F([hf, tf])); E('turnB' + s, B([hb, tb])); E('turnBot' + s, F([tf, [-tb[0], tf[1]]]), 0);
      E('colB' + s, m(c1)); E('colS' + s, m(c2)); E('colF' + s, m(c3)); E('colEnd' + s, m([cNeck[cNeck.length - 1], cTip]));
      E('colOut' + s, m(bez([0, CB], [xe * .45, CB], [xe * .8, 2.75], cTip, 40)));
    };
    side('L'); side('R');
    const L = (...ids) => ids.map(i => i[0] === '-' ? { e: e[i.slice(1)], rev: 1 } : { e: e[i], rev: 0 });
    const cutOf = l => offset(l.map(x => ({ pts: x.rev ? rev(x.e.pts) : x.e.pts, sa: x.e.sa })));
    const seamOf = l => join(...l.map(x => x.rev ? rev(x.e.pts) : x.e.pts)).slice(0, -1);
    const N = []; // notch helper
    const notch = (edge, s, out, sa = SA, n = 1) => { const a = at(edge.pts, s); let nn = [a.t[1], -a.t[0]]; if (dot(nn, sub(out, a.p)) < 0) nn = [-nn[0], -nn[1]]; const r = []; for (let i = 0; i < n; i++) { const q = add(a.p, a.t, (i - (n - 1) / 2) * .3); r.push([add(q, nn, sa), add(q, nn, Math.max(0, sa - .25))]); } return r; };
    const both = f => [...f('L'), ...f('R')], nd = 3.4;

    const pw = Math.round((4.4 + (chest - 34) * .06) * 4) / 4, ph = pw + .5, px = 2.6 + (Q - 10.5) * .35, py = AD - 1.6;
    const by1 = fnd + 3.9, nb = 5, byN = hem - 5.25, buttons = Array.from({ length: nb }, (_, i) => by1 + (byN - by1) * i / (nb - 1));

    const mk = (id, name, qty, note, loop, cutLoop, x) => { P[id] = Object.assign({ id, name, qty, note, loop, seam: seamOf(cutLoop || loop), cut: cutOf(cutLoop || loop), lines: [], notches: [], circles: [] }, x); };
    let l = L('backTopR', 'backArmR', 'backSideR', 'backHemR', '-backHemL', '-backSideL', '-backArmL', '-backTopL');
    mk('back', 'Back', 1, 'Cut 1', l, null, {
      notches: [...both(s => notch(e['backArm' + s], len(bArmB) - nd, [s === 'R' ? 99 : -99, 0], SA, 2)), [[0, yk - SA], [0, yk - SA + .25]]],
      grain: [[0, yk + 6], [0, hem - 6]], label: [Q * .5, hem * .55] });
    l = L('yokeNeckBR', 'yokeNeckFR', 'yokeFrontR', '-yokeArmFR', 'yokeArmBR', '-yokeBackR', 'yokeBackL', '-yokeArmBL', 'yokeArmFL', '-yokeFrontL', '-yokeNeckFL', '-yokeNeckBL');
    mk('yoke', 'Yoke', 2, 'Cut 2 (outer and lining)', l, null, {
      notches: [...both(s => [...notch(e['yokeArmB' + s], .001, [s === 'R' ? 99 : -99, 0]), ...notch(e['yokeNeckF' + s], .001, [0, -9])]), [[0, yk + SA], [0, yk + SA - .25]], [[0, bnd - SA], [0, bnd - SA + .25]]],
      grain: [[0, bnd + .4], [0, yk - .3]], label: [SW * .45, yk * .62] });
    for (const s of ['L', 'R']) {
      const f = s === 'L' ? p => p : mir, sx = s === 'L' ? 1 : -1;
      const net = L('frontTop' + s, 'frontArm' + s, 'frontSide' + s, 'frontHem' + s, '-frontEdge' + s, '-frontLap' + s, '-frontNeck' + s);
      const cl = L('frontTop' + s, 'frontArm' + s, 'frontSide' + s, 'frontHem' + s, 'faceHem' + s, '-faceIn' + s, '-faceTop' + s, 'faceNeck' + s, '-frontLap' + s, '-frontNeck' + s);
      mk('front' + s, s === 'L' ? 'Front, left' : 'Front, right', 1, s === 'L' ? 'Cut 1 (buttonholes and pocket)' : 'Cut 1, mirrored (buttons)', net, cl, {
        lines: [{ t: 'fold', p: f([[-ext, fnd], [-ext, hem]]) }, { t: 'centre', p: f([[0, fnd], [0, hem]]) },
          ...(s === 'L' ? [{ t: 'place', p: [[px, py], [px + pw, py], [px + pw, py + ph - .6], [px + pw / 2, py + ph], [px, py + ph - .6], [px, py]] }] : [])],
        notches: [...notch(e['frontArm' + s], len(fArmF) - nd, [99 * sx, 0]), ...notch({ pts: f([[0, fnd], [-ext, fnd]]) }, .001, [0, -9]), ...notch({ pts: f([[-ext, fnd], [-ext - 1, fnd]]) }, .001, [0, -9]), ...notch({ pts: f([[-ext, hem], [-ext - 1, hem]]) }, .001, [0, 99], HEM)],
        circles: s === 'R' ? buttons.map(y => [0, y, .22]) : [], grain: f([[Q * .72, AD + 4], [Q * .72, hem - 5]]), label: [Q * .42 * sx, hem * .72] });
      if (s === 'L') for (const y of buttons) P.frontL.lines.push({ t: 'hole', p: [[0, y - .33], [0, y + .33]] });
    }
    for (const s of ['L', 'R']) {
      const fx = s === 'L' ? -1 : 1;
      const net = L('capBY' + s, 'capB' + s, 'underB' + s, 'slvHemB' + s, '-slvHemF' + s, '-underF' + s, '-capF' + s, '-capFY' + s);
      const cl = L('capBY' + s, 'capB' + s, 'underB' + s, 'turnB' + s, '-turnBot' + s, '-turnF' + s, '-underF' + s, '-capF' + s, '-capFY' + s);
      mk('sleeve' + s, s === 'L' ? 'Sleeve, left' : 'Sleeve, right', 1, s === 'L' ? 'Cut 1' : 'Cut 1, mirrored', net, cl, {
        notches: [...notch({ pts: [[0, 0], [1, 0]] }, .001, [0, -9]), ...notch(e['capF' + s], len(cF2) - nd * kF, [0, -99]), ...notch(e['capB' + s], len(cB2) - nd * kB, [0, -99], SA, 2)],
        grain: [[0, 1.6], [0, SL - .8]], label: [-fx * wb * .42, CH + .3], sideLabels: [['front', [fx * wf * .72, CH + 1.4]], ['back', [-fx * wb * .72, CH + 1.4]]] });
    }
    l = L('colBR', 'colSR', 'colFR', 'colEndR', '-colOutR', 'colOutL', '-colEndL', '-colFL', '-colSL', '-colBL');
    mk('collar', 'Collar', 2, 'Cut 2 (upper and under)', l, null, {
      notches: [[[0, -SA], [0, -SA + .25]], ...both(s => notch(e['colS' + s], .001, [0, -99]))], grain: [[0, .3], [0, CB - .3]], label: [xe * .42, 1.45] });
    e.pTop = { id: 'pTop', pts: [[-pw / 2, 0], [pw / 2, 0]], sa: 1 }; e.pRest = { id: 'pRest', pts: [[pw / 2, 0], [pw / 2, ph - .6], [0, ph], [-pw / 2, ph - .6], [-pw / 2, 0]], sa: SA };
    mk('pocket', 'Pocket', 1, 'Cut 1', L('pTop', 'pRest'), null, { grain: [[0, .8], [0, ph - 1.2]], label: [pw * .22, ph * .45] });
    // hem / sew-fold lines
    const line = (id, p) => P[id].lines.push({ t: 'fold', p });
    line('back', [[-Q, hem], [Q, hem]]);
    line('frontL', [[Q, hem], [-2 * ext - fw, hem]]); line('frontR', [[-Q, hem], [2 * ext + fw, hem]]);
    line('sleeveL', [[-(wf - taper), SL], [wb - taper, SL]]); line('sleeveR', [[wf - taper, SL], [-(wb - taper), SL]]);
    line('pocket', e.pTop.pts);
    for (const p of Object.values(P)) { const xs = p.cut.map(q => q[0]), ys = p.cut.map(q => q[1]); p.box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; p.w = p.box[2] - p.box[0]; p.h = p.box[3] - p.box[1]; }
    const k = { Q, nw, bnd, fnd, SW, ds, AD, hem, ext, yk, np, H, T, wf, wb, CH, SL, xe, Lc, nA, nB, nC, CB, rise, px, py, pw, ph, fw, buttons, fInner, SA, chest, neck, bNeck, fNeckAll, cNeck, refl, down };
    const checks = {
      armhole: LF + LB, cap: len(capF) + len(capB), neckline: 2 * Lc, collar: 2 * len(cNeck), side: hem - AD,
      yokeToBack: [len(e.yokeBackR.pts), len(e.backTopR.pts)], yokeToFront: [len(e.yokeFrontR.pts), len(e.frontTopR.pts)],
    };
    const finished = { 'Chest, buttoned': 4 * Q, 'Centre back length': length, 'Shoulder to shoulder': shoulder, 'Sleeve, cap to hem': SL, 'Sleeve opening': wf + wb - 2 * taper, 'Neckline seam': 2 * Lc };
    return { P, E: e, k, checks, finished, order: ['frontR', 'frontL', 'back', 'yoke', 'collar', 'sleeveR', 'sleeveL', 'pocket'] };
  }

  /* Nest bounding boxes on a strip of width W (skyline, never rotated: the print has an up). */
  function nest(items, W, gap = .25) {
    items = items.slice().sort((a, b) => b.p.h - a.p.h || b.p.w - a.p.w);
    const used = [], out = []; let H = 0;
    for (const it of items) {
      const w = it.p.w, h = it.p.h; if (w > W) return null;
      const xs = [0, ...used.map(r => r.x + r.w + gap)].filter(x => x + w <= W + 1e-6), ys = [0, ...used.map(r => r.y + r.h + gap)];
      let best = null;
      for (const y of ys) for (const x of xs) { if (best && (y > best.y || (y === best.y && x >= best.x))) continue; if (used.every(r => x + w + gap <= r.x + 1e-6 || r.x + r.w + gap <= x + 1e-6 || y + h + gap <= r.y + 1e-6 || r.y + r.h + gap <= y + 1e-6)) best = { x, y, w, h }; }
      used.push(best); out.push({ p: it.p, x: best.x - it.p.box[0], y: best.y - it.p.box[1] }); H = Math.max(H, best.y + h);
    }
    return { items: out, W, H };
  }
  const allPieces = d => d.order.flatMap(id => Array.from({ length: d.P[id].qty }, () => ({ p: d.P[id] })));

  const api = { SIZES, draft, nest, allPieces, len, dist, at, resample, area, mix, sub, dot, add, split };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Draft = api;
})(typeof window !== 'undefined' ? window : globalThis);
