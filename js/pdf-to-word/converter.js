/* PDF to Word, entirely in the visitor's browser. Uses pdf.js (reading) and docx (writing). */
(function () {
  'use strict';
  const LEGACY = /sutonny|bijoy|shree-?lipi|shreebang|krutidev|kruti ?dev|chanakya|akruti|bangla.*mj|mj$/i;
  const T = n => Math.round(n * 20); // points -> Word twips
  const med = a => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : 0;
  const mul = (a, b) => [a[0]*b[0]+a[2]*b[1], a[1]*b[0]+a[3]*b[1], a[0]*b[2]+a[2]*b[3], a[1]*b[2]+a[3]*b[3], a[0]*b[4]+a[2]*b[5]+a[4], a[1]*b[4]+a[3]*b[5]+a[5]];
  const pt = (m, x, y) => [m[0]*x+m[2]*y+m[4], m[1]*x+m[3]*y+m[5]];
  const clean = s => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[\ud800-\udbff](?![\udc00-\udfff])|(^|[^\ud800-\udbff])[\udc00-\udfff]/g, '$1');

  function fontInfo(page, id, cache) {
    if (cache[id]) return cache[id];
    let raw = '';
    try { raw = page.commonObjs.get(id).name || ''; } catch (e) { /* font not loaded */ }
    const n = raw.replace(/^[A-Z]{6}\+/, '');
    let family = n.split(/[-,]/)[0].replace(/(PS)?MT$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').trim();
    if (/times|nimbusrom|liberation ?serif|tinos/i.test(n)) family = 'Times New Roman';
    else if (/arial|helvet|nimbussan|liberation ?sans|arimo/i.test(n)) family = 'Arial';
    else if (/courier|nimbusmon|liberation ?mono/i.test(n)) family = 'Courier New';
    else if (!family || /^(g_|f\d|cidfont|type3|t3)/i.test(family) || family.length < 3) family = 'Calibri';
    return cache[id] = { family, bold: /bold|black|heavy|semibold|demi/i.test(n), italic: /ital|obliq/i.test(n), legacy: LEGACY.test(n) };
  }

  /* ---------- read one page ---------- */
  async function readPage(page, vp, fonts) {
    const OPS = pdfjsLib.OPS, ops = await page.getOperatorList(), tc = await page.getTextContent();
    let ctm = vp.transform.slice(), pend = null, lost = 0;
    const stack = [], images = [], hs = [], vs = [];
    const seg = (a, b) => {
      const dx = Math.abs(a[0]-b[0]), dy = Math.abs(a[1]-b[1]);
      if (dy < 1 && dx > 6) hs.push({ p: (a[1]+b[1])/2, a: Math.min(a[0],b[0]), b: Math.max(a[0],b[0]) });
      else if (dx < 1 && dy > 6) vs.push({ p: (a[0]+b[0])/2, a: Math.min(a[1],b[1]), b: Math.max(a[1],b[1]) });
    };
    const flush = stroke => {
      if (!pend) return;
      for (const r of pend.rects) {
        const [x0, y0, x1, y1] = r, w = x1-x0, h = y1-y0;
        if (h < 3 && w > 6) hs.push({ p: (y0+y1)/2, a: x0, b: x1 });
        else if (w < 3 && h > 6) vs.push({ p: (x0+x1)/2, a: y0, b: y1 });
        else if (stroke) { seg([x0,y0],[x1,y0]); seg([x0,y1],[x1,y1]); seg([x0,y0],[x0,y1]); seg([x1,y0],[x1,y1]); }
      }
      if (stroke) pend.lines.forEach(l => seg(l[0], l[1]));
      pend = null;
    };
    const strokeOps = new Set([OPS.stroke, OPS.closeStroke, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);
    const imgOps = new Set([OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintImageMaskXObject, OPS.paintJpegXObject]);
    for (let i = 0; i < ops.fnArray.length; i++) {
      const f = ops.fnArray[i], a = ops.argsArray[i];
      if (f === OPS.save) stack.push(ctm);
      else if (f === OPS.restore) ctm = stack.pop() || ctm;
      else if (f === OPS.transform) ctm = mul(ctm, a);
      else if (f === OPS.paintFormXObjectBegin) { stack.push(ctm); if (a && a[0]) ctm = mul(ctm, a[0]); }
      else if (f === OPS.paintFormXObjectEnd) ctm = stack.pop() || ctm;
      else if (f === OPS.showText) { for (const g of a[0] || []) if (g && typeof g === 'object' && g.width && !clean(g.unicode || '')) lost++; }
      else if (f === OPS.constructPath) {
        pend = pend || { rects: [], lines: [] };
        const c = a[1]; let k = 0, cur = [0,0], start = [0,0];
        for (const o of a[0]) {
          if (o === OPS.rectangle) {
            const p = pt(ctm, c[k], c[k+1]), q = pt(ctm, c[k]+c[k+2], c[k+1]+c[k+3]); k += 4;
            pend.rects.push([Math.min(p[0],q[0]), Math.min(p[1],q[1]), Math.max(p[0],q[0]), Math.max(p[1],q[1])]);
          } else if (o === OPS.moveTo) { cur = start = pt(ctm, c[k], c[k+1]); k += 2; }
          else if (o === OPS.lineTo) { const n = pt(ctm, c[k], c[k+1]); k += 2; pend.lines.push([cur, n]); cur = n; }
          else if (o === OPS.curveTo) { cur = pt(ctm, c[k+4], c[k+5]); k += 6; }
          else if (o === OPS.curveTo2 || o === OPS.curveTo3) { cur = pt(ctm, c[k+2], c[k+3]); k += 4; }
          else if (o === OPS.closePath) { pend.lines.push([cur, start]); cur = start; }
        }
      } else if (strokeOps.has(f)) flush(true);
      else if (f === OPS.fill || f === OPS.eoFill) flush(false);
      else if (f === OPS.endPath) pend = null;
      else if (imgOps.has(f)) {
        const c = [pt(ctm,0,0), pt(ctm,1,0), pt(ctm,0,1), pt(ctm,1,1)], xs = c.map(p => p[0]), ys = c.map(p => p[1]);
        images.push({ x0: Math.max(0, Math.min(...xs)), y0: Math.max(0, Math.min(...ys)), x1: Math.min(vp.width, Math.max(...xs)), y1: Math.min(vp.height, Math.max(...ys)) });
      }
    }
    const items = [];
    for (const it of tc.items) {
      const str = clean(it.str || '');
      if (!str) continue;
      const m = mul(vp.transform, it.transform), size = Math.hypot(m[2], m[3]) || it.height || 10;
      if (!str.trim() && it.width > size * 1.2) continue;
      items.push({ str, x: m[4], y: m[5], w: it.width, size, font: fontInfo(page, it.fontName, fonts) });
    }
    return { items, images, hs, vs, lost };
  }

  /* ---------- tables from ruled lines ---------- */
  function findTables(hs, vs) {
    const all = hs.map(s => ({ ...s, h: true })).concat(vs.map(s => ({ ...s, h: false })));
    if (!hs.length || !vs.length || all.length > 4000) return [];
    const par = all.map((_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    for (let i = 0; i < hs.length; i++) for (let j = 0; j < vs.length; j++) {
      const h = hs[i], v = vs[j];
      if (v.p >= h.a-3 && v.p <= h.b+3 && h.p >= v.a-3 && h.p <= v.b+3) par[find(i)] = find(hs.length + j);
    }
    const groups = {};
    all.forEach((s, i) => (groups[find(i)] = groups[find(i)] || []).push(s));
    const uniq = a => a.sort((x, y) => x - y).reduce((o, v) => { if (!o.length || v - o[o.length-1] > 4) o.push(v); return o; }, []);
    const out = [];
    for (const g of Object.values(groups)) {
      const H = g.filter(s => s.h), V = g.filter(s => !s.h), xs = uniq(V.map(s => s.p)), ys = uniq(H.map(s => s.p));
      if (xs.length < 2 || ys.length < 2 || (xs.length-1)*(ys.length-1) < 2) continue;
      const has = (S, p, a, b) => { // is the middle of this cell edge drawn?
        const m = (a+b)/2; return S.some(s => Math.abs(s.p-p) < 4.5 && s.a <= m && s.b >= m);
      };
      const R = ys.length-1, C = xs.length-1, used = Array.from({ length: R }, () => Array(C).fill(false)), cells = [];
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        if (used[r][c]) continue;
        let c2 = c, r2 = r;
        while (c2+1 < C && !used[r][c2+1] && !has(V, xs[c2+1], ys[r], ys[r+1])) c2++;
        while (r2+1 < R && !has(H, ys[r2+1], xs[c], xs[c+1])) r2++;
        for (let i = r; i <= r2; i++) for (let j = c; j <= c2; j++) used[i][j] = true;
        cells.push({ r, c, rs: r2-r+1, cs: c2-c+1, x0: xs[c], x1: xs[c2+1], y0: ys[r], y1: ys[r2+1], items: [] });
      }
      if (cells.length > 1) out.push({ xs, ys, cells, x0: xs[0], x1: xs[C], y0: ys[0], y1: ys[R] });
    }
    return out.filter(t => !out.some(o => o !== t && o.x0 <= t.x0+1 && o.x1 >= t.x1-1 && o.y0 <= t.y0+1 && o.y1 >= t.y1-1 && o.cells.length >= t.cells.length));
  }

  /* ---------- text items -> lines -> paragraphs ---------- */
  function toLines(items) {
    const rows = [];
    for (const it of items.slice().sort((a, b) => a.y - b.y || a.x - b.x)) {
      const row = rows.slice(-4).find(r => Math.abs(r.y - it.y) < Math.max(r.size, it.size) * 0.38);
      if (row) { row.items.push(it); if (it.size > row.size) { row.size = it.size; row.y = it.y; } }
      else rows.push({ y: it.y, size: it.size, items: [it] });
    }
    for (const row of rows) {
      row.items.sort((a, b) => a.x - b.x);
      row.segs = []; let s = null, prev = null;
      for (const it of row.items) {
        const gap = prev ? it.x - (prev.x + prev.w) : 0;
        if (!s || gap > row.size * 1.6) row.segs.push(s = { x0: it.x, x1: it.x + it.w, y: row.y, size: row.size, runs: [] });
        else if (gap > it.size * 0.16 && !/\s$/.test(prev.str) && !/^\s/.test(it.str)) s.runs.push({ ...prev, str: ' ' });
        s.runs.push(it); s.x1 = Math.max(s.x1, it.x + it.w); prev = it;
      }
      row.segs = row.segs.filter(s => s.runs.some(r => r.str.trim()));
    }
    return rows.filter(r => r.segs.length).sort((a, b) => a.y - b.y);
  }

  /* split off side-by-side newspaper columns: returns regions in reading order */
  function regions(rows, W) {
    if (rows.length < 8) return [rows];
    let best = null;
    for (let x = W*0.3; x <= W*0.7; x += 4) {
      let i = 0;
      while (i < rows.length) {
        let j = i, L = [], R = [];
        while (j < rows.length && !rows[j].segs.some(s => s.x0 < x+4 && s.x1 > x-4)) {
          rows[j].segs.forEach(s => (s.x1 <= x ? L : R).push(s)); j++;
        }
        const wide = a => a.length >= 4 && med(a.map(s => s.x1-s.x0)) > W*0.24, score = Math.min(L.length, R.length);
        if (wide(L) && wide(R) && (!best || score > best.score)) best = { score, x, i, j };
        i = Math.max(j, i+1);
      }
    }
    if (!best) return [rows];
    const { x, i, j } = best, side = left => rows.slice(i, j).map(r => ({ ...r, segs: r.segs.filter(s => (s.x1 <= x) === left) })).filter(r => r.segs.length);
    const L = side(true), R = side(false); L.col = R.col = true;
    return [...(i ? regions(rows.slice(0, i), W) : []), L, R, ...(j < rows.length ? regions(rows.slice(j), W) : [])];
  }

  const BUL = /^\s*[•●▪■◦○‣➢➤\uf0b7\uf0a7\uf0d8]\s*/, NUM = /^\s*(\(?[0-9০-৯]{1,3}[.)]|\(?(?:[a-zA-Z]|[ivx]{1,5}|[IVX]{1,5})[.)]|[-–—])\s+/;
  const text = l => l.segs.map(s => s.runs.map(r => r.str).join('')).join('\t');

  function toParas(rows, box) {
    const L = box ? box.x0 : Math.min(...rows.map(r => r.segs[0].x0)), R = box ? box.x1 : Math.max(...rows.map(r => r.segs[r.segs.length-1].x1));
    const width = R - L, gaps = [];
    for (let i = 1; i < rows.length; i++) { const g = rows[i].y - rows[i-1].y; if (g < rows[i].size * 2) gaps.push(g / rows[i].size); }
    const lead = med(gaps) || 1.2, out = [];
    let p = null;
    const st = r => { const f = r.segs[0].runs.find(q => q.str.trim()); return f.font.bold; };
    rows.forEach((r, i) => {
      const prev = rows[i-1], x0 = r.segs[0].x0, x1 = r.segs[r.segs.length-1].x1, t = text(r);
      const c = Math.abs((x0+x1)/2 - (L+R)/2) < Math.max(3, width*0.012) && x0-L > (box ? 6 : 14);
      const right = !c && R-x1 < 4 && x0 > L + width*0.45;
      const align = c ? 'center' : right ? 'right' : 'left';
      let join = p && r.segs.length === 1 && prev.segs.length === 1 && !BUL.test(t) && !NUM.test(t) && align === p.align
        && Math.abs(r.size-prev.size) < 0.8 && r.y-prev.y < Math.max(lead*1.22, 1.05)*r.size && st(r) === st(prev);
      if (join && align === 'left') join = R - prev.segs[0].x1 < width*0.14 + r.size*2 && (p.list || p.rows.length < 2 || Math.abs(x0-p.rows[p.rows.length-1].segs[0].x0) < 5) && x0 - prev.segs[0].x0 < (p.list ? 60 : 5);
      if (join) p.rows.push(r);
      else out.push(p = { align, rows: [r], list: BUL.test(t) ? 'bullet' : NUM.test(t) ? 'num' : '', L, R, y0: r.y - r.size, x0 });
    });
    for (const q of out) {
      q.y1 = q.rows[q.rows.length-1].y + q.rows[0].size*0.25;
      q.lead = q.rows.length > 1 ? (q.rows[q.rows.length-1].y - q.rows[0].y) / (q.rows.length-1) : 0;
      if (q.align === 'left' && q.rows.length > 2 && q.rows.slice(0, -1).every(r => R - r.segs[0].x1 < 3)) q.align = 'both';
    }
    return out;
  }

  /* ---------- Word output ---------- */
  function wordPara(p, before, inCell, slack) {
    const D = docx, kids = [], tabs = [];
    const run = (str, o) => {
      if (!str) return;
      const bn = /[\u0900-\u0dff]/.test(str), f = bn && !/nirmala|vrinda|siliguri|solaiman|kalpurush|noto/i.test(o.font.family) ? 'Nirmala UI' : o.font.family;
      kids.push({ str, f, b: o.font.bold, i: o.font.italic, s: Math.max(2, Math.round(o.size*2)) });
    };
    p.rows.forEach((r, ri) => {
      if (ri) { const l = kids[kids.length-1]; if (l && !/\s$/.test(l.str)) l.str += ' '; }
      r.segs.forEach((s, si) => {
        if (si) { run('\t', s.runs[0]); tabs.push(Math.max(1, T(s.x0 - p.L))); }
        s.runs.forEach(q => run(q.str, q));
      });
    });
    let bullet = false, m;
    if (p.list === 'bullet') { // drop the drawn bullet, Word adds a real one
      bullet = true; let done = false;
      while (kids.length && !done) { const k = kids[0], s = k.str.replace(/^[\s•●▪■◦○‣➢➤\uf0b7\uf0a7\uf0d8]+/, ''); if (s) { k.str = s; done = true; } else kids.shift(); }
      while (kids.length && kids[0].str === '\t') { kids.shift(); tabs.shift(); }
    }
    const merged = [];
    for (const k of kids) { const l = merged[merged.length-1]; if (l && l.f === k.f && l.b === k.b && l.i === k.i && l.s === k.s && k.str !== '\t' && l.str !== '\t') l.str += k.str; else merged.push({ ...k }); }
    const ind = Math.max(0, T(p.x0 - p.L)), body = p.rows[1] ? Math.max(0, T(p.rows[1].segs[0].x0 - p.L)) : ind;
    const opt = { spacing: { before: Math.max(0, Math.min(T(before), 6000)), after: 0 }, children: merged.map(k => k.str === '\t'
      ? new D.TextRun({ children: [new D.Tab()], size: k.s, sizeComplexScript: k.s })
      : new D.TextRun({ text: k.str, font: { ascii: k.f, hAnsi: k.f, cs: k.f, eastAsia: k.f }, bold: k.b || undefined, boldComplexScript: k.b || undefined, italics: k.i || undefined, size: k.s, sizeComplexScript: k.s })) };
    const size = p.rows[0].size;
    if (p.lead > size*1.1 && p.lead < size*2.2 && !/[\u0900-\u0dff]/.test(p.rows.map(text).join(''))) { opt.spacing.line = T(p.lead); opt.spacing.lineRule = D.LineRuleType.EXACT; }
    if (p.align === 'center') opt.alignment = D.AlignmentType.CENTER;
    else if (p.align === 'right') opt.alignment = D.AlignmentType.RIGHT;
    else {
      if (p.align === 'both') opt.alignment = D.AlignmentType.BOTH;
      if (bullet) opt.numbering = { reference: 'dot', level: 0 };
      const hang = bullet ? Math.max(ind, 0) : body;
      opt.indent = bullet ? { left: hang + 284, hanging: 284 } : body > ind ? { left: body, hanging: body-ind } : { left: body, firstLine: ind-body };
      if (!inCell && slack) opt.indent.right = p.align === 'both' ? 0 : -T(slack); // font differences must not re-wrap single lines
      if (tabs.length) opt.tabStops = [...new Set(tabs)].map(position => ({ type: D.TabStopType.LEFT, position }));
    }
    return new D.Paragraph(opt);
  }

  function wordTable(t, left) {
    const D = docx, rows = [];
    for (let r = 0; r < t.ys.length-1; r++) {
      const cells = t.cells.filter(c => c.r === r);
      rows.push(new D.TableRow({ height: { value: T(t.ys[r+1]-t.ys[r]), rule: D.HeightRule.ATLEAST }, children: cells.map(c => {
        const ps = c.items.length ? toParas(toLines(c.items), { x0: c.x0+4, x1: c.x1-4 }) : [];
        let y = c.y0;
        const mid = ps.length && c.y1-c.y0 > 14 && Math.abs((ps[0].y0-c.y0) - (c.y1-ps[ps.length-1].y1)) < 5;
        const kids = ps.map((p, i) => { const w = wordPara(p, i ? Math.max(0, p.y0-y-2) : 0, true); y = p.y1; return w; });
        return new D.TableCell({ columnSpan: c.cs, rowSpan: c.rs, width: { size: T(c.x1-c.x0), type: D.WidthType.DXA }, verticalAlign: mid ? D.VerticalAlign.CENTER : D.VerticalAlign.TOP,
          margins: { left: 80, right: 60, top: 0, bottom: 0 }, children: kids.length ? kids : [new D.Paragraph({ children: [] })] });
      }) }));
    }
    return new D.Table({ rows, layout: D.TableLayoutType.FIXED, columnWidths: t.xs.slice(1).map((x, i) => T(x-t.xs[i])), width: { size: T(t.x1-t.x0), type: D.WidthType.DXA }, indent: { size: T(t.x0-left), type: D.WidthType.DXA } });
  }

  async function draw(page, maxPx) {
    const b = page.getViewport({ scale: 1 }), scale = Math.min(2.2, Math.sqrt(maxPx / (b.width*b.height))), vp = page.getViewport({ scale });
    const cv = document.createElement('canvas'); cv.width = Math.ceil(vp.width); cv.height = Math.ceil(vp.height);
    await page.render({ canvasContext: cv.getContext('2d', { alpha: false }), viewport: vp, background: '#fff' }).promise;
    return { cv, scale };
  }
  const bytes = async (cv, type, q) => { const b = await new Promise(r => cv.toBlob(r, type, q)); if (!b) throw new Error('memory'); return new Uint8Array(await b.arrayBuffer()); };
  async function crop(d, x0, y0, x1, y1) {
    const c = document.createElement('canvas'), s = d.scale; c.width = Math.max(1, Math.round((x1-x0)*s)); c.height = Math.max(1, Math.round((y1-y0)*s));
    c.getContext('2d').drawImage(d.cv, x0*s, y0*s, c.width, c.height, 0, 0, c.width, c.height);
    return bytes(c, 'image/jpeg', 0.9);
  }
  const PX = 96/72;
  async function picturePage(page, vp) {
    const D = docx, d = await draw(page, 5e6), data = await bytes(d.cv, 'image/jpeg', 0.88); d.cv.width = 0;
    return section(vp, { top: 36, bottom: 36, left: 36, right: 36 }, [new D.Paragraph({ children: [new D.ImageRun({ type: 'jpg', data, transformation: { width: vp.width*PX, height: vp.height*PX },
      floating: { horizontalPosition: { relative: D.HorizontalPositionRelativeFrom.PAGE, offset: 0 }, verticalPosition: { relative: D.VerticalPositionRelativeFrom.PAGE, offset: 0 }, behindDocument: true } })] })]);
  }
  function section(vp, m, children) {
    return { properties: { page: { size: { width: T(vp.width), height: T(vp.height) }, margin: { top: T(m.top), bottom: T(m.bottom), left: T(m.left), right: T(m.right), header: 0, footer: 0, gutter: 0 } } }, children };
  }

  async function textPage(page, vp, d, info) {
    const W = vp.width, H = vp.height, tables = findTables(d.hs, d.vs), free = [];
    // one text item can run across several narrow cells: split it at the spaces
    const items = d.items.flatMap(it => {
      if (!/\S\s+\S/.test(it.str) || !tables.some(t => it.y > t.y0 && it.y < t.y1+2 && t.cells.some(c => it.y > c.y0 && it.y < c.y1+2 && it.x >= c.x0-1 && it.x < c.x1 && it.x+it.w > c.x1+2))) return [it];
      const u = it.w / it.str.length;
      return [...it.str.matchAll(/\S+\s*/g)].map(m => ({ ...it, str: m[0], x: it.x + m.index*u, w: m[0].trimEnd().length*u }));
    });
    for (const it of items) {
      const cx = it.x + Math.min(it.w/2, 8), cy = it.y - it.size*0.3, t = tables.find(t => cx >= t.x0-1 && cx <= t.x1+1 && cy >= t.y0-1 && cy <= t.y1+1);
      const c = t && t.cells.find(c => cx >= c.x0-1 && cx <= c.x1+1 && cy >= c.y0-1 && cy <= c.y1+1);
      (c ? c.items : free).push(it);
    }
    let pics = d.images.filter(i => i.x1-i.x0 > 8 && i.y1-i.y0 > 8 && (i.x1-i.x0)*(i.y1-i.y0) < W*H*0.8);
    for (let again = true; again;) { // join strips of one picture
      again = false;
      outer: for (let a = 0; a < pics.length; a++) for (let b = a+1; b < pics.length; b++) {
        const p = pics[a], q = pics[b];
        if (p.x0 < q.x1+1 && q.x0 < p.x1+1 && p.y0 < q.y1+1 && q.y0 < p.y1+1) {
          pics[a] = { x0: Math.min(p.x0,q.x0), y0: Math.min(p.y0,q.y0), x1: Math.max(p.x1,q.x1), y1: Math.max(p.y1,q.y1) }; pics.splice(b, 1); again = true; break outer;
        }
      }
    }
    // text on top of a picture is already part of the cropped picture
    const inPic = it => pics.some(p => it.x >= p.x0 && it.x+it.w <= p.x1 && it.y-it.size*0.3 >= p.y0 && it.y <= p.y1);
    const words = free.filter(it => !inPic(it));
    const boxes = [...words.filter(i => i.str.trim()).map(i => ({ x0: i.x, x1: i.x+i.w, y0: i.y-i.size, y1: i.y+i.size*0.25 })), ...tables, ...pics];
    if (!boxes.length) return section(vp, { top: 36, bottom: 36, left: 36, right: 36 }, [new docx.Paragraph({ children: [] })]);
    const lo = (k, v) => Math.max(0, Math.min(v, Math.min(...boxes.map(b => b[k])))), left = lo('x0', W*0.4), top = lo('y0', 400);
    const right = Math.max(12, Math.min(W*0.4, W - Math.max(...boxes.map(b => b.x1)))), bottom = Math.max(10, Math.min(24, H - Math.max(...boxes.map(b => b.y1))));
    // tables and pictures split the text so columns are looked for between them
    const solid = [...tables.map(t => ({ t, y0: t.y0, y1: t.y1 })), ...pics.map(p => ({ p, y0: p.y0, y1: p.y1 }))].sort((a, b) => a.y0 - b.y0);
    const rows = toLines(words), blocks = []; let k = 0;
    const emit = rs => { if (rs.length) regions(rs, W).forEach(g => toParas(g, !g.col ? { x0: left, x1: W-right } : null).forEach(p => blocks.push({ para: p, y0: p.y0, y1: p.y1 }))); };
    for (const s of solid) { const cur = []; while (k < rows.length && rows[k].y - rows[k].size*0.3 < s.y0 + (s.p ? 2 : 0)) cur.push(rows[k++]); emit(cur); blocks.push(s); }
    emit(rows.slice(k));
    const kids = []; let y = top, shot = null;
    for (const b of blocks) {
      const gap = b.y0 - y > 0 && b.y0 - y < H ? b.y0 - y : 0;
      if (b.para) { const lead = b.para.rows[0].size*0.15; kids.push(wordPara(b.para, Math.max(0, gap - lead), false, Math.min(right-6, 18))); }
      else if (b.t) { if (gap > 1 || (kids.length && kids[kids.length-1] instanceof docx.Table)) kids.push(new docx.Paragraph({ spacing: { before: 0, after: 0, line: Math.max(20, T(Math.min(gap, 200))), lineRule: docx.LineRuleType.EXACT }, children: [] })); kids.push(wordTable(b.t, left)); info.tables++; }
      else {
        shot = shot || await draw(page, 7e6);
        const p = b.p, mid = Math.abs((p.x0+p.x1)/2 - W/2) < 6;
        kids.push(new docx.Paragraph({ spacing: { before: T(gap), after: 0 }, alignment: mid ? docx.AlignmentType.CENTER : undefined, indent: mid ? undefined : { left: Math.max(0, T(p.x0-left)) },
          children: [new docx.ImageRun({ type: 'jpg', data: await crop(shot, p.x0, p.y0, p.x1, p.y1), transformation: { width: (p.x1-p.x0)*PX, height: (p.y1-p.y0)*PX } })] }));
      }
      y = b.y1;
    }
    if (shot) shot.cv.width = 0;
    if (kids[kids.length-1] instanceof docx.Table) kids.push(new docx.Paragraph({ spacing: { line: 20, lineRule: docx.LineRuleType.EXACT }, children: [] }));
    return section(vp, { top, bottom, left, right }, kids);
  }

  /* mode: 'edit' | 'exact'. Returns { blob, pages, scanned:[], garbled:[], tables } */
  window.pdfToWord = async function (buffer, { mode = 'edit', password, onProgress = () => {}, workerSrc } = {}) {
    if (workerSrc) pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
    // isEvalSupported:false closes a known pdf.js font hole; keep it
    const task = pdfjsLib.getDocument({ data: new Uint8Array(buffer), password, isEvalSupported: false });
    try {
      const pdf = await task.promise, sections = [], fonts = {}, info = { pages: pdf.numPages, scanned: [], garbled: [], tables: 0 };
      for (let n = 1; n <= pdf.numPages; n++) {
        onProgress(n, pdf.numPages);
        const page = await pdf.getPage(n), vp = page.getViewport({ scale: 1 });
        if (mode === 'exact') sections.push(await picturePage(page, vp));
        else {
          const d = await readPage(page, vp, fonts), all = d.items.map(i => i.str).join('').replace(/\s/g, '');
          const bn = (all.match(/[\u0980-\u09ff]/g) || []).length, txt = toLines(d.items).map(text).join('\n');
          // vowel signs with no letter before them mean the PDF stored its Bengali wrongly
          const orphan = (txt.match(/(^|[\s\u09be-\u09cc])[\u09be-\u09cd]/g) || []).length;
          const bad = (all.match(/[\ufffd\ue000-\uefff]/g) || []).length, legacy = d.items.filter(i => i.font.legacy).reduce((s, i) => s + i.str.length, 0);
          const cover = Math.max(0, ...d.images.map(i => (i.x1-i.x0)*(i.y1-i.y0))) / (vp.width*vp.height);
          if (all.length < 15 && (cover > 0.3 || d.images.length > 4 || !all.length && d.hs.length + d.vs.length > 0)) { info.scanned.push(n); sections.push(await picturePage(page, vp)); }
          else if (all.length && (bad > all.length*0.15 || legacy > all.length*0.3 || d.lost > all.length*0.15 || bn > 4 && (d.lost > 0 || orphan > bn*0.02))) { info.garbled.push(n); sections.push(await picturePage(page, vp)); }
          else sections.push(await textPage(page, vp, d, info));
        }
        page.cleanup();
        await new Promise(r => setTimeout(r));
      }
      const D = docx, doc = new D.Document({ creator: '', compatibility: { version: 15 }, styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
        numbering: { config: [{ reference: 'dot', levels: [{ level: 0, format: D.LevelFormat.BULLET, text: '•', alignment: D.AlignmentType.LEFT }] }] }, sections });
      info.blob = await D.Packer.toBlob(doc);
      return info;
    } finally { task.destroy(); }
  };
})();
