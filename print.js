/* Original hibiscus-and-monstera repeat, drawn seamless on a canvas. One tile = REPEAT inches of cloth. */
(function (root) {
  const WAYS = {
    lagoon:  { name: 'Lagoon',   bg: '#0d5c63', l1: '#1f8a83', l2: '#083f47', l3: '#63b7a4', f1: '#fff1dc', f2: '#ff7a5c', st: '#ffc53d', btn: '#5b3a21' },
    papaya:  { name: 'Papaya',   bg: '#e4572e', l1: '#b93a1b', l2: '#8d2a17', l3: '#f59b57', f1: '#fff3df', f2: '#ffc34d', st: '#c81d4e', btn: '#6b4423' },
    midnight:{ name: 'Midnight', bg: '#14213d', l1: '#22406e', l2: '#0b1428', l3: '#4d7ea8', f1: '#f6c6d4', f2: '#e0316b', st: '#ffd166', btn: '#241a14' },
    shell:   { name: 'Shell',    bg: '#fbf6ea', l1: '#7db59d', l2: '#2f7468', l3: '#c3dcc4', f1: '#ff8fa3', f2: '#d7263d', st: '#f4a300', btn: '#8a6238' },
    orchid:  { name: 'Orchid',   bg: '#5b2a6f', l1: '#7d4a96', l2: '#3c184d', l3: '#b58bc9', f1: '#ffe3ec', f2: '#ff5d8f', st: '#ffd23f', btn: '#2e1a12' },
    sky:     { name: 'Sky',      bg: '#5fb4dc', l1: '#2f86b8', l2: '#1c5f8c', l3: '#a9dcf0', f1: '#fffdf2', f2: '#ff6b4a', st: '#ffcf3f', btn: '#7a5230' },
    black:   { name: 'Black',    bg: '#191919', l1: '#3d6b4f', l2: '#2b2f2b', l3: '#7fae84', f1: '#fff2d8', f2: '#d92b2b', st: '#f2b632', btn: '#3a2618' },
  };
  const REPEAT = 21;
  function hibiscus(c, x, y, r, rot, w) {
    c.save(); c.translate(x, y); c.rotate(rot);
    for (let i = 0; i < 5; i++) {
      c.save(); c.rotate(i * Math.PI * 2 / 5);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-r * .62, -r * .25, -r * .72, -r * .86, -r * .3, -r * .97); c.quadraticCurveTo(-r * .16, -r * 1.06, 0, -r * .95); c.quadraticCurveTo(r * .2, -r * 1.08, r * .36, -r * .92); c.bezierCurveTo(r * .74, -r * .78, r * .5, -r * .2, 0, 0);
      const g = c.createRadialGradient(0, 0, r * .05, 0, 0, r); g.addColorStop(0, w.f2); g.addColorStop(.38, w.f2); g.addColorStop(.62, w.f1); g.addColorStop(1, w.f1); c.fillStyle = g; c.fill();
      c.lineWidth = r * .018; c.strokeStyle = w.f2; c.globalAlpha = .55; c.stroke();
      for (const k of [-.28, -.12, .05, .22]) { c.beginPath(); c.moveTo(0, -r * .1); c.quadraticCurveTo(k * r * .9, -r * .5, k * r * 1.35, -r * .82); c.stroke(); }
      c.restore();
    }
    c.strokeStyle = w.st; c.lineWidth = r * .07; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * .3, -r * .12, r * .62, -r * .5); c.stroke();
    c.fillStyle = w.st; for (let i = 0; i < 9; i++) { const t = .55 + i * .055, px = 2 * (1 - t) * t * r * .3 + t * t * r * .62, py = -2 * (1 - t) * t * r * .12 - t * t * r * .5; c.beginPath(); c.arc(px + (i % 2 ? 1 : -1) * r * .06, py - (i % 2 ? -1 : 1) * r * .04, r * .034, 0, 7); c.fill(); }
    c.restore();
  }
  function monstera(c, x, y, r, rot, col, vein, bg) {
    c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col;
    const w = t => r * .78 * Math.pow(Math.sin(Math.PI * Math.min(1, t * .93 + .09)), .62) * (1 - t * .32);
    c.beginPath(); c.moveTo(0, r * .72);
    for (const sd of [-1, 1]) {
      const n = 6; if (sd > 0) c.lineTo(0, -r);
      for (let i = 0; i < n; i++) { const k = sd < 0 ? i : n - 1 - i, t0 = k / n, t1 = (k + .74) / n, Y = t => r * (.9 - t * 1.86), a = sd < 0 ? t0 : t1, b = sd < 0 ? t1 : t0; c.lineTo(sd * w(a + .02), Y(a) - r * .1); c.quadraticCurveTo(sd * w((a + b) / 2) * 1.08, Y((a + b) / 2) - r * .14, sd * w(b), Y(b) - r * .1); c.lineTo(sd * r * .15, Y((k + (sd < 0 ? .87 : -.13)) / n) + r * .03); }
      if (sd < 0) c.lineTo(0, -r);
    }
    c.closePath(); c.fill();
    c.strokeStyle = vein; c.lineWidth = r * .03; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, r * 1.15); c.quadraticCurveTo(r * .04, 0, 0, -r * .88); c.stroke();
    c.lineWidth = r * .016; for (let i = 0; i < 6; i++) { const y0 = r * (.62 - i * .25); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, y0); c.quadraticCurveTo(s * r * .25, y0 - r * .05, s * r * (.52 - i * .05), y0 - r * .2); c.stroke(); } }
    c.restore();
  }
  function palm(c, x, y, r, rot, col) {
    c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = c.strokeStyle = col; c.lineWidth = r * .025; c.beginPath(); c.moveTo(0, r); c.quadraticCurveTo(r * .12, 0, 0, -r); c.stroke();
    for (let i = 0; i < 15; i++) { const t = i / 14, y0 = r * (.72 - 1.66 * t), l = r * .62 * Math.sin(Math.PI * (t * .82 + .16)); for (const s of [-1, 1]) { c.save(); c.translate(r * .05 * Math.sin(Math.PI * t), y0); c.rotate(s * (1.05 - t * .5)); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-r * .05, -l * .5, 0, -l); c.quadraticCurveTo(r * .05, -l * .5, 0, 0); c.fill(); c.restore(); } }
    c.restore();
  }
  const oval = (c, x, y, a, b, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, 7); c.fill(); };
  const at = (c, x, y, a, f) => { c.save(); c.translate(x, y); c.rotate(a); f(); c.restore(); };
  function pineapple(c, x, y, r, rot, w) { at(c, x, y, rot, () => {
    for (const [a, l] of [[-1.05, .62], [1.05, .62], [-.7, .82], [.7, .82], [-.35, 1], [.35, 1], [0, 1.1]]) at(c, 0, -r * .42, a, () => { c.fillStyle = Math.abs(a) > .6 ? w.l1 : w.l3; c.beginPath(); c.moveTo(-r * .13, 0); c.quadraticCurveTo(-r * .16, -l * r * .55, 0, -l * r * .9); c.quadraticCurveTo(r * .16, -l * r * .55, r * .13, 0); c.fill(); });
    c.save(); c.beginPath(); c.ellipse(0, r * .22, r * .5, r * .7, 0, 0, 7); c.fillStyle = w.st; c.fill(); c.clip(); c.strokeStyle = w.f2; c.lineWidth = r * .045; for (let i = -9; i < 10; i++) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(i * r * .22 - s * r, -r * .9); c.lineTo(i * r * .22 + s * r, r * 1.3); c.stroke(); }
    c.globalAlpha = .28; oval(c, r * .32, r * .3, r * .3, r * .8, w.f2); c.restore(); }); }
  function plumeria(c, x, y, r, rot, w) { at(c, x, y, rot, () => { for (let i = 0; i < 5; i++) at(c, 0, 0, i * Math.PI * .4, () => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-r * .62, -r * .4, -r * .34, -r * 1.02, r * .06, -r); c.bezierCurveTo(r * .42, -r * .9, r * .34, -r * .3, 0, 0); c.fillStyle = w.f1; c.fill(); c.lineWidth = r * .03; c.strokeStyle = w.f2; c.globalAlpha = .5; c.stroke(); c.globalAlpha = 1; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-r * .22, -r * .3, 0, -r * .5); c.quadraticCurveTo(r * .16, -r * .3, 0, 0); c.fillStyle = w.st; c.fill(); }); }); }
  function paradise(c, x, y, r, rot, w) { at(c, x, y, rot, () => {
    c.strokeStyle = w.l3; c.lineWidth = r * .09; c.lineCap = 'round'; c.beginPath(); c.moveTo(-r * .25, r * 1.15); c.quadraticCurveTo(-r * .3, r * .5, -r * .1, r * .16); c.stroke();
    const blade = (a, l, col, wd) => at(c, 0, r * .05, a, () => { c.fillStyle = col; c.beginPath(); c.moveTo(0, r * .08); c.quadraticCurveTo(-r * wd, -l * r * .5, 0, -l * r); c.quadraticCurveTo(r * wd, -l * r * .45, 0, r * .08); c.fill(); });
    blade(-.5, .95, w.f2, .2); blade(-.12, 1.15, w.st, .2); blade(.25, 1.05, w.f2, .2); blade(.6, .85, w.st, .18); blade(.98, .95, w.f1, .11);
    c.fillStyle = w.l3; c.beginPath(); c.moveTo(-r * .32, r * .3); c.quadraticCurveTo(r * .3, r * .28, r * 1.05, -r * .16); c.quadraticCurveTo(r * .4, -r * .1, -r * .12, -r * .06); c.quadraticCurveTo(-r * .36, 0, -r * .32, r * .3); c.fill(); c.strokeStyle = w.f2; c.lineWidth = r * .035; c.beginPath(); c.moveTo(-r * .1, -r * .05); c.quadraticCurveTo(r * .4, -r * .1, r * 1.02, -r * .15); c.stroke(); }); }
  function turtle(c, x, y, r, rot, w) { at(c, x, y, rot, () => {
    for (const s of [-1, 1]) { c.fillStyle = w.l3; c.beginPath(); c.moveTo(s * r * .3, -r * .42); c.bezierCurveTo(s * r * .8, -r * .85, s * r * 1.15, -r * .35, s * r * 1.12, r * .12); c.bezierCurveTo(s * r * .9, -r * .2, s * r * .7, -r * .2, s * r * .45, -r * .05); c.fill(); oval(c, s * r * .46, r * .68, r * .13, r * .32, w.l3, -s * .7); }
    oval(c, 0, -r * .88, r * .2, r * .27, w.l3); oval(c, 0, 0, r * .57, r * .74, w.f1); oval(c, 0, 0, r * .5, r * .67, w.f2); c.fillStyle = w.st; c.strokeStyle = w.f1; c.lineWidth = r * .05;
    for (const y0 of [-.38, 0, .38]) { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * Math.PI / 3) * r * .2, (y0 + Math.sin(i * Math.PI / 3) * .19) * r); c.closePath(); c.fill(); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * r * .2, y0 * r); c.lineTo(s * r * .5, y0 * r * 1.1); c.stroke(); } } }); }
  function board(c, x, y, r, rot, w, k) { at(c, x, y, rot, () => { const p = () => { c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * .34, -r * .6, r * .32, r * .5, r * .12, r); c.lineTo(-r * .12, r); c.bezierCurveTo(-r * .32, r * .5, -r * .34, -r * .6, 0, -r); }; const C = [[w.f1, w.f2, w.st], [w.f2, w.f1, w.st], [w.st, w.f2, w.f1]][k % 3]; p(); c.fillStyle = C[0]; c.fill(); c.save(); c.clip(); c.fillStyle = C[1]; if (k % 2) { c.fillRect(-r, -r * .5, 2 * r, r * .16); c.fillRect(-r, -r * .26, 2 * r, r * .07); c.fillRect(-r, r * .55, 2 * r, r * .2); } else { c.fillRect(-r * .2, -r, r * .08, 2 * r); c.fillRect(r * .12, -r, r * .08, 2 * r); } c.fillStyle = C[2]; c.fillRect(-r * .02, -r, r * .04, 2 * r); c.restore(); }); }
  function island(c, x, y, r, w) { at(c, x, y, 0, () => {
    c.save(); c.beginPath(); c.arc(0, 0, r * .78, 0, 7); c.fillStyle = w.st; c.fill(); c.clip(); c.fillStyle = w.f2; for (let i = 0; i < 5; i++) c.fillRect(-r, r * (-.12 + i * .17), 2 * r, r * (.035 + i * .022)); c.restore();
    c.fillStyle = w.l2; c.beginPath(); c.moveTo(-r * 1.25, r * .5); c.quadraticCurveTo(-r * .8, r * .08, -r * .45, r * .3); c.quadraticCurveTo(r * .1, -r * .02, r * .5, r * .3); c.quadraticCurveTo(r * .95, r * .3, r * 1.25, r * .5); c.fill();
    const tree = (x, h, b) => { c.strokeStyle = c.fillStyle = w.l2; c.lineWidth = r * .06; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, r * .4); c.quadraticCurveTo(x + b * .2 * r, -h * .4, x + b * r, -h); c.stroke(); for (const a of [-1.9, -1.25, -.55, .55, 1.25, 1.9]) at(c, x + b * r, -h, a, () => { c.beginPath(); c.moveTo(0, r * .03); c.quadraticCurveTo(-r * .14, -r * .32, a * r * .06, -r * .52); c.quadraticCurveTo(r * .1, -r * .28, 0, r * .03); c.fill(); }); };
    tree(r * .25, r * .72, .18); tree(-r * .15, r * .45, -.2);
    for (let i = 0; i < 3; i++) { c.fillStyle = [w.f1, w.l3, w.l1][i]; c.beginPath(); const y0 = r * (.52 + i * .13), n = 7, W = r * (1.28 - i * .16); c.moveTo(-W, y0); for (let j = 0; j < n; j++) c.quadraticCurveTo(-W + (j + .5) * 2 * W / n, y0 - r * .11, -W + (j + 1) * 2 * W / n, y0); c.quadraticCurveTo(0, y0 + r * .26, -W, y0); c.fill(); } }); }
  const PALMS = [[8, 30, 17, .5], [58, 8, 18, -.7], [90, 58, 17, 2.4], [36, 78, 18, -2.2], [70, 92, 15, .9], [28, 52, 15, 1.9]];
  // the maker's own prints: seamless pictures, the small copy for its button and the full one loaded when worn
  const photo = (name, id, btn, bg) => ({ name, id, btn, bg, image: new Image(), small: new Image() });
  const load = (k, full) => { const m = MOTIFS[k], i = full ? m.image : m.small; return i._p ||= new Promise(ok => { i.onload = ok; i.onerror = () => { i._p = null; ok(); }; i.src = m.id + (full ? '.jpg' : '-s.jpg'); }); };
  const MOTIFS = {
    sunflower: photo('Sunflowers', 'sunflower', '#24405c', '#fdf6e0'),
    redbird: photo('Red birds', 'redbird', '#f3ead2', '#1f3047'),
    lily: photo('Water lilies', 'lily', '#c9973f', '#151f2e'),
    berry: photo('Berries', 'berry', '#d8a03a', '#070b16'),
    roses: photo('Roses', 'roses', '#e9dcc0', '#bcd6d9'),
    pineapple: { name: 'Pineapple', draw(c, w, r) { r(PALMS, (x, y, s, a) => palm(c, x, y, s, a, w.l2)); r([[4, 8, 12, .8], [55, 32, 12, -1], [28, 95, 12, 2.2], [78, 66, 12, -2.4]], (x, y, s, a) => monstera(c, x, y, s, a, w.l1, w.l3)); r([[24, 22, 13, -.2], [74, 16, 12, .25], [50, 60, 13.5, .12], [96, 46, 12, -.3], [14, 70, 12, .3], [78, 88, 12.5, -.15]], (x, y, s, a) => pineapple(c, x, y, s, a, w)); r([[46, 16, 6, 0], [36, 42, 6.5, 1], [73, 43, 6.5, .5], [32, 74, 5.5, .2], [55, 88, 6.5, .8], [96, 74, 6, .4], [97, 14, 5.5, 1.3], [8, 46, 5, .1]], (x, y, s, a) => plumeria(c, x, y, s, a, w)); } },
    island: { name: 'Sunset', draw(c, w, r) { r(PALMS, (x, y, s, a) => palm(c, x, y, s * .8, a, w.l1)); r([[25, 24, 17], [75, 48, 17], [25, 75, 17], [75, 98, 17]], (x, y, s) => island(c, x, y, s, w)); r([[52, 12, 7, .2], [50, 40, 6, 1], [2, 50, 7, .6], [51, 66, 7, .4], [98, 72, 6, .9], [48, 92, 6, 1.4], [90, 22, 7.5, .1], [68, 20, 5, .8]], (x, y, s, a) => hibiscus(c, x, y, s, a, w)); } },
    hibiscus: { name: 'Hibiscus', draw(c, w, r) { r(PALMS, (x, y, s, a) => palm(c, x, y, s, a, w.l2)); r([[22, 12, 14, -.5], [74, 34, 15, .6], [48, 58, 14, -1.1], [12, 72, 14, .9], [86, 84, 13, -2.3], [52, 97, 11, 2.7]], (x, y, s, a, i) => monstera(c, x, y, s, a, i % 3 === 1 ? w.l3 : w.l1, i % 3 === 1 ? w.l1 : w.l3)); r([[40, 30, 10.5, .3], [89, 14, 9.5, 1.3], [66, 66, 10.5, -.4], [18, 91, 10, .9], [4, 50, 8, 2], [60, 45, 5.2, .1], [36, 8, 5.4, 2.2], [40, 92, 5, 1.1], [92, 38, 5.2, .6], [27, 70, 5, .2], [78, 78, 5, 1.6], [66, 21, 4.4, .8]], (x, y, s, a) => hibiscus(c, x, y, s, a, w)); } },
    paradise: { name: 'Paradise', draw(c, w, r) { r(PALMS, (x, y, s, a) => palm(c, x, y, s * 1.1, a, w.l1)); r([[45, 20, 14, .8], [92, 34, 14, -.8], [12, 58, 14, .4], [60, 72, 14, -1.5], [30, 98, 12, 2.4]], (x, y, s, a) => monstera(c, x, y, s, a, w.l2, w.l1)); r([[20, 24, 15, -.2], [68, 26, 16, .15], [40, 58, 15, .3], [90, 62, 14, -.35], [16, 86, 14, .2], [66, 92, 15, -.1]], (x, y, s, a) => paradise(c, x, y, s, a, w)); } },
    turtle: { name: 'Sea turtle', draw(c, w, r) { r([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [0, i * 10 + 5, 1, 0]), (x, y, s, a, i) => { c.strokeStyle = i % 2 ? w.l1 : w.l2; c.lineWidth = s * 1.1; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) c.bezierCurveTo(x + (j * 20 + 6) * s, y - 7 * s, x + (j * 20 + 14) * s, y + 7 * s, x + (j + 1) * 20 * s, y); c.stroke(); }); r([[24, 22, 13, .5], [72, 16, 11, -.7], [50, 52, 13, -.3], [92, 50, 11, .9], [14, 72, 12, -.9], [74, 84, 13, .3], [40, 90, 9, 1.2]], (x, y, s, a) => turtle(c, x, y, s, a, w)); r([[48, 10, 5.5, .2], [2, 40, 6, .7], [72, 40, 6, .1], [32, 64, 5, 1], [94, 74, 6, .4], [56, 74, 5, .9], [8, 95, 6, .3], [94, 4, 4.5, 1]], (x, y, s, a) => plumeria(c, x, y, s, a, w)); } },
    surf: { name: 'Surfboards', draw(c, w, r) { r(PALMS, (x, y, s, a) => palm(c, x, y, s, a, w.l1)); r([[16, 24, 15, .35], [50, 14, 15, -.4], [84, 26, 15, .25], [34, 56, 15, -.3], [68, 58, 15, .45], [98, 74, 15, -.35], [18, 88, 15, .5], [54, 92, 14, -.15]], (x, y, s, a, i) => board(c, x, y, s, a, w, i)); r([[33, 28, 6.5, .2], [67, 32, 6.5, .9], [2, 46, 6.5, .5], [50, 52, 6, .1], [82, 60, 5.5, 1.1], [18, 62, 6.5, .7], [36, 80, 6, .3], [76, 88, 7, .8], [98, 6, 6, .4]], (x, y, s, a) => hibiscus(c, x, y, s, a, w)); } },
    solid: { name: 'Solid', draw() {} },
  };
  function tile(motif, way, S = 1536) {
    const m = MOTIFS[motif]; if (m.image) { const v = document.createElement('canvas'), n = Math.min(2048, S * 4 / 3 | 0), z = m.user ? m.image.naturalHeight / m.image.naturalWidth || 1 : 1, h = Math.max(1, Math.round(n * z)); v.width = n; v.height = h; const q = v.getContext('2d'); q.fillStyle = m.bg; q.fillRect(0, 0, n, h); const i = S < 500 || !m.image.naturalWidth ? m.small : m.image; if (i.naturalWidth) q.drawImage(i, 0, 0, n, h); return v; }
    const w = WAYS[way], cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'); c.fillStyle = w.bg; c.fillRect(0, 0, S, S); const u = S / 100;
    MOTIFS[motif].draw(c, w, (list, f) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { c.save(); c.translate(dx, dy); list.forEach(([x, y, s, a], i) => { if (motif === 'turtle' && s === 1 && dx) return; f(x * u, y * u, s * u, a, i); }); c.restore(); } });
    if (S > 500) { const k = document.createElement('canvas'); k.width = k.height = 4; const q = k.getContext('2d'); q.fillStyle = 'rgba(0,0,0,.05)'; q.fillRect(0, 0, 2, 2); q.fillRect(2, 2, 2, 2); q.fillStyle = 'rgba(255,255,255,.045)'; q.fillRect(2, 0, 2, 2); q.fillRect(0, 2, 2, 2); c.fillStyle = c.createPattern(k, 'repeat'); c.fillRect(0, 0, S, S); }
    return cv;
  }
  root.Print = { load, WAYS, MOTIFS, tile, REPEAT };
})(window);
