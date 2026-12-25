/* True-scale files: PDF (tiled or one sheet), SVG and DXF. Inches in, no libraries. */
(function (root) {
  const D = typeof module !== 'undefined' && module.exports ? require('./draft.js') : root.Draft, f = v => (Math.round(v * 1000) / 1000).toString();
  const esc = s => String(s).replace(/(\d)(?=[⅛¼⅜½⅝¾⅞])/g, '$1 ').replace(/⅛/g, '1/8').replace(/⅞/g, '7/8').replace(/[()\\]/g, '\\$&').replace(/[\u2019\u2018]/g, "'").replace(/[\u2013\u2014]/g, '-').replace(/½/g, '1/2').replace(/¼/g, '1/4').replace(/⅜/g, '3/8').replace(/⅝/g, '5/8').replace(/¾/g, '3/4').replace(/[^\x20-\x7e]/g, '');
  const uniq = d => ['frontL', 'back', 'yoke', 'collar', 'sleeveL', 'pocket'].map(id => { const p = d.P[id]; return { p: id === 'frontL' ? { ...p, name: 'Front', note: 'Cut 2, one mirrored. Pocket and buttonholes: wearer\'s left. Buttons: right.' } : id === 'sleeveL' ? { ...p, name: 'Sleeve', note: 'Cut 2, one mirrored' } : p }; });

  function pdf(objs) { let o = '%PDF-1.4\n'; const x = []; objs.forEach((s, i) => { x.push(o.length); o += `${i + 1} 0 obj\n${s}\nendobj\n`; }); const p = o.length; o += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + x.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${p}\n%%EOF`; return o; }
  const stream = (s, d = '') => `<< ${d} /Length ${s.length} >>\nstream\n${s}\nendstream`;

  function sheet(n, size) { // everything drawn in points, y up
    let s = '1 J 1 j\n'; const H = n.H;
    for (const { p, x, y } of n.items) {
      const X = q => f((q[0] + x) * 72) + ' ' + f((H - q[1] - y) * 72), path = (a, close) => a.map((q, i) => X(q) + (i ? ' l' : ' m')).join('\n') + (close ? ' s\n' : ' S\n');
      s += '0 G [] 0 d 1.1 w\n' + path(p.cut, 1) + '0.35 G [5 4] 0 d .6 w\n' + path(p.seam, 1);
      for (const l of p.lines) s += (l.t === 'fold' ? '[10 4 2 4] 0 d .6 w\n' : l.t === 'hole' ? '[] 0 d 1.6 w\n' : '[2 3] 0 d .7 w\n') + path(l.p);
      if (p.id === 'frontL') for (const l of p.lines) if (l.t === 'hole') { const c = [(l.p[0][0]), (l.p[0][1] + l.p[1][1]) / 2]; s += '[] 0 d .6 w\n' + path([[c[0] - .12, c[1]], [c[0] + .12, c[1]]]); }
      s += '0 G [] 0 d 1.4 w\n'; for (const q of p.notches) s += path(q);
      if (p.grain) { const [a, b] = p.grain, k = Math.sign(b[1] - a[1]) * .18; s += '.7 w\n' + path(p.grain) + path([[a[0] - .1, a[1] + k], a, [a[0] + .1, a[1] + k]]) + path([[b[0] - .1, b[1] - k], b, [b[0] + .1, b[1] - k]]); }
      const small = p.h < 9, fs = small ? 11 : 18, lab = p.label, tx = small ? Math.max(p.box[0] + 1, lab[0] - 1) : lab[0] - 1.6;
      const words = p.note.split(' '), rows = ['']; for (const w of words) { if ((rows[rows.length - 1] + w).length > (small ? 26 : 34)) rows.push(''); rows[rows.length - 1] += w + ' '; }
      const T = (t, i, z, b) => { s += `BT /F${b} ${z} Tf 0 g ${X([tx, lab[1] + i])} Td (${esc(t)}) Tj ET\n`; };
      T(`${p.name}  -  ${size}`, 0, fs, 2); rows.forEach((r, i) => T(r, (small ? .17 : .27) + i * (small ? .15 : .19), small ? 8.5 : 11, 1));
      for (const [t, q] of p.sideLabels || []) s += `BT /F1 9 Tf ${X([q[0] - .3, q[1]])} Td (${t}) Tj ET\n`;
    }
    return s;
  }
  function tiled(d, info, paper) {
    const [pw, ph] = paper === 'a4' ? [595.28, 841.89] : [612, 792], m = 36, tw = (pw - 2 * m) / 72, th = (ph - 2 * m) / 72, cols = 5, n = D.nest(uniq(d), cols * tw - .4), rows = Math.ceil((n.H + .2) / th);
    n.items.forEach(i => { i.x += .15; i.y += .1; }); n.H += .2; const tiles = [], insid = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x0 = c * tw, y0 = r * th; const hit = n.items.some(({ p, x, y }) => { for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) if (insid([x0 + tw * i / 8 - x, y0 + th * j / 8 - y], p.cut)) return true; return p.cut.some((q, i) => { const b = p.cut[(i + 1) % p.cut.length], L = Math.max(1, Math.ceil(D.dist(q, b) / .25)); for (let k = 0; k < L; k++) { const X = q[0] + (b[0] - q[0]) * k / L + x, Y = q[1] + (b[1] - q[1]) * k / L + y; if (X >= x0 && X <= x0 + tw && Y >= y0 && Y <= y0 + th) return true; } return false; }); }); if (hit) tiles.push([r, c]); }
    const name = (r, c) => String.fromCharCode(65 + r) + (c + 1);
    const pages = [...cover(info, pw, ph, { tiles, rows, cols, name, tw, th, n })];
    for (const [r, c] of tiles) {
      const dx = m - c * tw * 72, dy = m + th * 72 - (n.H - r * th) * 72, W = tw * 72, Hh = th * 72, mk = (x, y) => `${f(x - 7)} ${f(y)} m ${f(x)} ${f(y + 7)} l ${f(x + 7)} ${f(y)} l ${f(x)} ${f(y - 7)} l s\n`;
      let s = `q ${m} ${m} ${f(W)} ${f(Hh)} re W n q 1 0 0 1 ${f(dx)} ${f(dy)} cm /S Do Q .6 G .8 w ${mk(m, m + Hh / 2)}${mk(m + W, m + Hh / 2)}${mk(m + W / 2, m)}${mk(m + W / 2, m + Hh)}Q\n`;
      s += `.6 G .5 w ${m} ${m} ${f(W)} ${f(Hh)} re S\nBT /F2 26 Tf .8 g ${m + 8} ${m + 8} Td (${name(r, c)}) Tj ET\nBT /F1 8 Tf .4 g ${m} ${m - 14} Td (Row ${String.fromCharCode(65 + r)}, column ${c + 1}. Trim on the grey frame, match the diamonds, tape.) Tj ET\n`; pages.push(s);
    }
    return assemble(pages, [pw, ph], sheet(n, info.size), [cols * tw, n.H]);
  }
  function cover(info, pw, ph, t) {
    const pages = []; let s = '', y = ph - 54; const T = (x, z, b, tx) => { s += `BT /F${b} ${z} Tf 0 g ${f(x)} ${f(y)} Td (${esc(tx)}) Tj ET\n`; };
    T(40, 22, 2, 'Camp shirt pattern'); y -= 18; T(40, 11, 1, `Size ${info.size}. Seam allowance ${info.sa} in, already included. Print at 100% (no "fit to page").`); y -= 24;
    s += `0 G 1 w 40 ${f(y - 144)} 144 144 re S\n`; { const y0 = y; y = y0 - 76; T(58, 10, 2, '2 in x 2 in test square'); y -= 13; T(58, 9, 1, 'Measure before cutting'); y = y0; }
    const g = 22, gh = g * t.th / t.tw, gx = 230; y -= 8; T(gx, 11, 2, 'How the pages join'); const y1 = y - 10;
    t.tiles.forEach(([r, c]) => { const X = gx + c * g, Y = y1 - (r + 1) * gh; s += `.5 G .5 w ${f(X)} ${f(Y)} ${g} ${f(gh)} re S\nBT /F1 7 Tf 0 g ${f(X + 6)} ${f(Y + gh / 2 - 3)} Td (${t.name(r, c)}) Tj ET\n`; });
    const kx = g / t.tw; for (const { p, x, y: py } of t.n.items) s += '0 G .7 w ' + p.cut.map((q, i) => `${f(gx + (q[0] + x) * kx)} ${f(y1 - (q[1] + py) * kx)} ${i ? 'l' : 'm'}`).join(' ') + ' s\n';
    const save = y; let y2 = y + 0; info.finished.forEach(([a, b], i) => { y = save - 14 - i * 26; T(gx + 5 * g + 26, 9, 1, a); y -= 12; T(gx + 5 * g + 26, 11, 2, b); });
    y = Math.min(save - 160, y1 - t.rows * gh - 26, y - 20); y = Math.min(y, ph - 54 - 42 - 170);
    const wrap = (tx, n) => { const o = ['']; for (const w of tx.split(/\s+/)) { if ((o[o.length - 1] + w).length > n) o.push(''); o[o.length - 1] += w + ' '; } return o; };
    const room = k => { if (y < 46 + k) { pages.push(s); s = ''; y = ph - 54; } };
    T(40, 13, 2, 'Cut'); y -= 15; for (const c of info.cut) { room(12); T(40, 10, 1, c); y -= 13; }
    y -= 10; room(40); T(40, 13, 2, 'Sew'); y -= 16;
    info.steps.forEach(([h, b], i) => { const w = wrap(b, 100); room(16 + w.length * 12.5); T(40, 10.5, 2, `${i + 1}. ${h}`); y -= 13; for (const l of w) { T(54, 9.5, 1, l); y -= 12.5; } y -= 4; });
    pages.push(s); return pages;
  }
  function assemble(pages, [pw, ph], form, [fw, fh]) {
    const o = ['<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>', stream(form, `/Type /XObject /Subtype /Form /BBox [-36 -36 ${f(fw * 72 + 36)} ${f(fh * 72 + 36)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >>`)], kids = [];
    for (const p of pages) { o.push(stream(p)); const c = o.length; o.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(pw)} ${f(ph)}] /Contents ${c} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /S 5 0 R >> >> >>`); kids.push(o.length + ' 0 R'); }
    o[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`; return { data: pdf(o), pages: kids.length };
  }
  function plot(d, info) { const W = 36, n = D.nest(uniq(d), W - 1); const w = W * 72, h = (n.H + 3.6) * 72; const s = `q 1 0 0 1 36 36 cm /S Do Q\n0 G 1 w 36 ${f(h - 36 - 144)} 144 144 re S BT /F2 11 Tf 0 g 48 ${f(h - 110)} Td (2 in x 2 in test square) Tj ET BT /F2 26 Tf 200 ${f(h - 80)} Td (Camp shirt pattern, size ${esc(info.size)}) Tj ET BT /F1 13 Tf 200 ${f(h - 104)} Td (Print at 100%. Seam allowance ${esc(info.sa)} in included. Solid = cut, dashed = sew, dash-dot = fold.) Tj ET`; return assemble([s], [w, h], sheet(n, info.size), [W, n.H]); }

  function svg(d, W, info) {
    const n = D.nest(D.allPieces(d), W), g = (a, x, y, c) => `<path d="M${a.map(q => f(q[0] + x) + ' ' + f(q[1] + y)).join('L')}${c ? 'Z' : ''}"/>`; let cut = '', mk = '', lab = '';
    for (const { p, x, y } of n.items) { cut += g(p.cut, x, y, 1) + '\n'; for (const q of p.notches) mk += g(q, x, y); for (const l of p.lines) if (l.t === 'place' || l.t === 'hole') mk += g(l.p, x, y); for (const [a, b, r] of p.circles) mk += `<circle cx="${f(a + x)}" cy="${f(b + y)}" r=".06"/>`; mk += '\n'; lab += `<text x="${f(p.label[0] + x - .8)}" y="${f(p.label[1] + y)}">${p.name}</text>\n`; }
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${f(W)}in" height="${f(n.H)}in" viewBox="0 0 ${f(W)} ${f(n.H)}">\n<title>Camp shirt, size ${info.size}, every piece to cut, allowances included</title>\n<g id="CUT" fill="none" stroke="#ff0000" stroke-width="0.01">\n${cut}</g>\n<g id="MARK" fill="none" stroke="#0000ff" stroke-width="0.01">\n${mk}</g>\n<g id="LABEL" fill="#00aa00" font-family="Arial" font-size="0.4">\n${lab}</g>\n</svg>`;
  }
  function dxf(d, W, info) {
    const n = D.nest(D.allPieces(d), W), o = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$INSUNITS', '70', '1', '0', 'ENDSEC', '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '70', '3']; for (const [l, c] of [['CUT', 1], ['MARK', 5], ['LABEL', 3]]) o.push('0', 'LAYER', '2', l, '70', '0', '62', String(c), '6', 'CONTINUOUS'); o.push('0', 'ENDTAB', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES');
    const pl = (a, x, y, l, c) => { o.push('0', 'POLYLINE', '8', l, '66', '1', '70', c ? '1' : '0', '10', '0', '20', '0', '30', '0'); for (const q of a) o.push('0', 'VERTEX', '8', l, '10', f(q[0] + x), '20', f(n.H - q[1] - y), '30', '0'); o.push('0', 'SEQEND', '8', l); };
    for (const { p, x, y } of n.items) { pl(p.cut, x, y, 'CUT', 1); for (const q of p.notches) pl(q, x, y, 'MARK'); for (const l of p.lines) if (l.t === 'place' || l.t === 'hole') pl(l.p, x, y, 'MARK'); for (const [a, b] of p.circles) o.push('0', 'CIRCLE', '8', 'MARK', '10', f(a + x), '20', f(n.H - b - y), '30', '0', '40', '.06'); o.push('0', 'TEXT', '8', 'LABEL', '10', f(p.label[0] + x - .8), '20', f(n.H - p.label[1] - y), '30', '0', '40', '.4', '1', p.name); }
    o.push('0', 'ENDSEC', '0', 'EOF'); return o.join('\r\n') + '\r\n';
  }
  const api = { tiled, plot, svg, dxf }; if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Export = api;
})(typeof window !== 'undefined' ? window : globalThis);
