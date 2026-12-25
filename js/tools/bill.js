(function () {
  const { $, store, blobOf, save, share, wrap, fonts, remember: shared } = Tools, W = 1240, H = 1754;
  const say = t => $('msg').textContent = t;
  const money = p => (p < 0 ? '-' : '') + '₹' + (Math.abs(p) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const val = v => Math.max(0, parseFloat(v) || 0);
  const KEEP = ['shop', 'addr', 'phone', 'gstin', 'rate', 'billno'];
  function row(data = {}) {
    const d = document.createElement('div'); d.className = 'item';
    d.innerHTML = '<input class="n" placeholder="Item" aria-label="Item name" maxlength="80" list="known" autocomplete="off"><input class="q" type="number" inputmode="decimal" min="0" step="any" placeholder="Qty" aria-label="Quantity"><input class="p" type="number" inputmode="decimal" min="0" step="any" placeholder="Price ₹" aria-label="Price of one"><button type="button" class="x" aria-label="Remove item">×</button><small class="amt"></small>';
    d.querySelector('.q').value = data.q || '1'; d.querySelector('.n').value = data.n || ''; d.querySelector('.p').value = data.p || '';
    // an item sold before brings back its last price
    d.querySelector('.n').addEventListener('change', e => { const k = known[e.target.value.trim()]; if (k && !d.querySelector('.p').value) { d.querySelector('.p').value = k; total(); draft(); } });
    d.querySelector('.x').onclick = () => { d.remove(); if (!$('items').children.length) row(); done = false; total(); draft(); };
    $('items').appendChild(d);
  }
  function calc() {
    const items = [...$('items').children].map(d => ({ n: d.querySelector('.n').value.trim(), q: val(d.querySelector('.q').value), p: val(d.querySelector('.p').value) }))
      .filter(i => i.n || i.p).map(i => ({ ...i, amt: Math.round(i.q * i.p * 100) }));
    const sub = items.reduce((s, i) => s + i.amt, 0), disc = Math.min(sub, Math.round(val($('disc').value) * 100)), net = sub - disc, rate = +$('rate').value, incl = $('incl').checked;
    const tax = !rate ? 0 : Math.round(incl ? net - net * 100 / (100 + rate) : net * rate / 100);
    return { items, sub, disc, rate, incl, tax, cgst: Math.floor(tax / 2), sgst: tax - Math.floor(tax / 2), total: incl ? net : net + tax };
  }
  let done = false, known = store.get('dos-items', {});
  const list = () => { $('known').textContent = ''; Object.keys(known).forEach(n => { const o = document.createElement('option'); o.value = n; $('known').appendChild(o); }); };
  const draft = () => store.set('dos-draft', { items: [...$('items').children].map(d => ({ n: d.querySelector('.n').value, q: d.querySelector('.q').value, p: d.querySelector('.p').value })), cust: $('cust').value, disc: $('disc').value, done });
  function learn(items) {
    items.forEach(i => { if (i.n && i.p) { delete known[i.n]; known[i.n] = i.p; } });
    known = Object.fromEntries(Object.entries(known).slice(-200)); store.set('dos-items', known); list();
  }
  function total() {
    [...$('items').children].forEach(d => { const q = val(d.querySelector('.q').value), p = val(d.querySelector('.p').value); d.querySelector('.amt').textContent = p && q !== 1 ? q + ' × ' + money(Math.round(p * 100)) + ' = ' + money(Math.round(q * p * 100)) : ''; });
    $('total').textContent = money(calc().total); $('incl-row').hidden = $('rate').value === '0'; }
  function draw(b) {
    const pages = []; let cv, x, y;
    const font = (s, w) => x.font = (w || 400) + ' ' + s + 'px Poppins,"Hind Siliguri",sans-serif';
    const put = (t, px, py, s, w, align, colour) => { font(s, w); x.textAlign = align || 'left'; x.fillStyle = colour || '#111'; x.fillText(t, px, py); };
    const rule = py => { x.fillStyle = '#c9d0e0'; x.fillRect(80, py, W - 160, 2); };
    const head = () => { x.fillStyle = '#eef1f8'; x.fillRect(80, y, W - 160, 56); [['Item', 100], ['Qty', 760, 'right'], ['Price', 950, 'right'], ['Amount', 1140, 'right']].forEach(c => put(c[0], c[1], y + 12, 24, 600, c[2])); y += 70; };
    function page() {
      cv = document.createElement('canvas'); cv.width = W; cv.height = H; x = cv.getContext('2d'); pages.push(cv);
      x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.textBaseline = 'top'; y = 80;
    }
    page();
    font(48, 800); wrap(x, $('shop').value.trim(), 1080).forEach(l => { put(l, W / 2, y, 48, 800, 'center'); y += 62; });
    font(24); wrap(x, $('addr').value.trim(), 1000).forEach(l => { put(l, W / 2, y, 24, 400, 'center', '#444'); y += 34; });
    const contact = [$('phone').value.trim() && 'Phone: ' + $('phone').value.trim(), $('gstin').value.trim() && 'GSTIN: ' + $('gstin').value.trim().toUpperCase()].filter(Boolean).join('   ');
    if (contact) { put(contact, W / 2, y, 24, 400, 'center', '#444'); y += 34; }
    y += 20; rule(y); y += 24;
    put('Bill no: ' + ($('billno').value.trim() || '-'), 80, y, 26, 600);
    put('Date: ' + $('date').value.split('-').reverse().join('-'), W - 80, y, 26, 600, 'right'); y += 44;
    if ($('cust').value.trim()) { font(26); wrap(x, 'Customer: ' + $('cust').value.trim(), 1080).forEach(l => { put(l, 80, y, 26); y += 38; }); }
    y += 16; head();
    b.items.forEach((it, i) => {
      font(26); const lines = wrap(x, (i + 1) + '. ' + (it.n || 'Item'), 540), h = lines.length * 38 + 14;
      if (y + h > H - 130) { page(); head(); }
      lines.forEach((l, k) => put(l, 100, y + k * 38, 26));
      put(String(it.q), 760, y, 26, 400, 'right'); put(money(Math.round(it.p * 100)), 950, y, 26, 400, 'right'); put(money(it.amt), 1140, y, 26, 400, 'right');
      y += h; rule(y - 8);
    });
    if (y > H - 460) page();
    y += 16;
    const line = (label, v, s, w) => { put(label, 900, y, s || 26, w || 400, 'right'); put(v, 1140, y, s || 26, w || 400, 'right'); y += (s || 26) + 18; };
    if (b.disc || (b.rate && !b.incl)) line('Subtotal', money(b.sub));
    if (b.disc) line('Discount', money(-b.disc));
    if (b.rate) { line((b.incl ? 'Includes CGST ' : 'CGST ') + b.rate / 2 + '%', money(b.cgst)); line((b.incl ? 'Includes SGST ' : 'SGST ') + b.rate / 2 + '%', money(b.sgst)); }
    y += 8; line('Total', money(b.total), 36, 800);
    put('Thank you! ধন্যবাদ', W / 2, Math.max(y + 40, H - 120), 30, 600, 'center', '#444');
    return pages;
  }
  // a small PDF with one full-page JPEG per page, so Bengali prints correctly
  async function pdf(pages) {
    const enc = new TextEncoder(), parts = [], off = []; let len = 0;
    const add = d => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); len += b.length; };
    const obj = (n, body, stream) => { off[n] = len; add(n + ' 0 obj\n' + body + '\n'); if (stream) { add('stream\n'); add(stream); add('\nendstream\n'); } add('endobj\n'); };
    add('%PDF-1.4\n');
    obj(1, '<</Type/Catalog/Pages 2 0 R>>');
    obj(2, '<</Type/Pages/Count ' + pages.length + '/Kids[' + pages.map((_, i) => (3 + i * 3) + ' 0 R').join(' ') + ']>>');
    for (let i = 0; i < pages.length; i++) {
      const n = 3 + i * 3, jpg = new Uint8Array(await (await blobOf(pages[i], 'image/jpeg', .92)).arrayBuffer()), c = 'q 595 0 0 842 0 0 cm /I Do Q';
      obj(n, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ' + (n + 2) + ' 0 R>>>>/Contents ' + (n + 1) + ' 0 R>>');
      obj(n + 1, '<</Length ' + c.length + '>>', c);
      obj(n + 2, '<</Type/XObject/Subtype/Image/Width ' + W + '/Height ' + H + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + jpg.length + '>>', jpg);
    }
    const count = 3 + pages.length * 3, start = len;
    add('xref\n0 ' + count + '\n0000000000 65535 f \n');
    for (let n = 1; n < count; n++) add(String(off[n]).padStart(10, '0') + ' 00000 n \n');
    add('trailer\n<</Size ' + count + '/Root 1 0 R>>\nstartxref\n' + start + '\n%%EOF');
    return new Blob(parts, { type: 'application/pdf' });
  }
  async function make(action) {
    const b = calc();
    if (!$('shop').value.trim()) { say('Type your shop name first.'); $('own').open = true; return $('shop').focus(); }
    if (!b.items.some(i => i.amt)) { say('Add at least one item with a price.'); return $('items').querySelector('.n').focus(); }
    await fonts();
    const file = await pdf(draw(b)), name = 'bill-' + ($('billno').value.trim().replace(/[^\w-]+/g, '-') || 'new') + '.pdf';
    say(''); learn(b.items); done = true; draft();
    if (action === 'share') await share(file, name, say); else { save(file, name); say('Your bill is downloaded.'); }
  }
  const saved = store.get('dos-bill', {});
  KEEP.forEach(k => { if (saved[k] != null) $(k).value = saved[k]; });
  $('incl').checked = !!saved.incl;
  const n = new Date(); $('date').value = new Date(n - n.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const remember = () => store.set('dos-bill', Object.assign(Object.fromEntries(KEEP.map(k => [k, $(k).value])), { incl: $('incl').checked }));
  $('f').addEventListener('input', () => { say(''); done = false; total(); remember(); draft(); });
  $('f').addEventListener('submit', e => { e.preventDefault(); make('save'); });
  $('sh').onclick = () => make('share');
  $('add').onclick = () => { row(); $('items').lastChild.querySelector('.n').focus(); done = false; };
  $('new').onclick = () => {
    if (!done && calc().items.length && !confirm('This bill is not downloaded yet. Clear it and start a new one?')) return;
    done = false; $('items').textContent = ''; row(); $('cust').value = ''; $('disc').value = '';
    const m = $('billno').value.match(/^(.*?)(\d+)$/);
    if (m) $('billno').value = m[1] + String(BigInt(m[2]) + 1n).padStart(m[2].length, '0');
    remember(); total(); draft(); say('Ready for the next bill.');
  };
  shared({ shop: 'shop', phone: 'phone' });
  $('own').open = !$('shop').value;
  const label = () => { const n = $('shop').value.trim(); $('ownname').textContent = $('own').open || !n ? 'Shop details · দোকানের তথ্য' : n + ' · tap to change'; };
  $('own').addEventListener('toggle', label); label();
  const old = store.get('dos-draft', {});
  $('cust').value = old.cust || ''; $('disc').value = old.disc || ''; done = !!old.done;
  (old.items && old.items.length ? old.items : [{}]).forEach(i => row(i));
  list(); total();
})();
