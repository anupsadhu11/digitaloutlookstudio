(function () {
  const { $, store, blobOf, save, share, wrap, fonts, remember } = Tools, cv = $('cv'), x = cv.getContext('2d'), W = 1080, H = 1350, TAU = Math.PI * 2;
  const say = t => $('msg').textContent = t;
  let logo = null;
  const D = {
    newyear:   { title: 'শুভ নববর্ষ ২০২৭', sub: 'Happy New Year 2027', bg: ['#071233', '#2a1a63'], ink: '#fff', accent: '#ffd35a' },
    saraswati: { title: 'শুভ সরস্বতী পূজা', sub: 'Happy Saraswati Puja', bg: ['#fff3b0', '#ffc928'], ink: '#4a2306', accent: '#b3261e' },
    boishakh:  { title: 'শুভ পয়লা বৈশাখ', sub: 'Shubho Noboborsho', bg: ['#fff8ea', '#f7e6c4'], ink: '#4a1510', accent: '#b5141e' },
    durga:     { title: 'শুভ দুর্গাপূজা', sub: 'Happy Durga Puja', bg: ['#a50f19', '#5c0710'], ink: '#fff6e8', accent: '#ffc857' },
    diwali:    { title: 'শুভ দীপাবলি', sub: 'Happy Diwali', bg: ['#1a0b33', '#3d1152'], ink: '#fff4dc', accent: '#ffb627' },
    sale:      { title: 'বিশেষ অফার', sub: 'Special Offer', bg: ['#0b1d52', '#1f5cff'], ink: '#fff', accent: '#ffe14d' }
  };
  const circle = (a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); };
  function flower(a, b, r, petal, heart, n) {
    for (let i = 0; i < n; i++) { const t = i / n * TAU; x.fillStyle = petal; x.beginPath(); x.ellipse(a + Math.cos(t) * r * .55, b + Math.sin(t) * r * .55, r * .5, r * .26, t, 0, TAU); x.fill(); }
    circle(a, b, r * .24, heart);
  }
  function ring(a, b, r, colour) { // alpona style rosette
    x.strokeStyle = colour; x.lineWidth = 5;
    for (const k of [1, .72, .4]) { x.beginPath(); x.arc(a, b, r * k, 0, TAU); x.stroke(); }
    for (let i = 0; i < 24; i++) { const t = i / 24 * TAU; x.beginPath(); x.arc(a + Math.cos(t) * r * 1.13, b + Math.sin(t) * r * 1.13, r * .11, 0, TAU); x.stroke(); }
  }
  function diya(a, b, s) {
    const g = x.createRadialGradient(a, b - s * .7, 2, a, b - s * .7, s * 1.3);
    g.addColorStop(0, 'rgba(255,200,80,.6)'); g.addColorStop(1, 'rgba(255,200,80,0)'); circle(a, b - s * .7, s * 1.3, g);
    x.fillStyle = '#ffd35a'; x.beginPath(); x.moveTo(a, b - s * 1.15); x.quadraticCurveTo(a + s * .35, b - s * .55, a, b - s * .25); x.quadraticCurveTo(a - s * .35, b - s * .55, a, b - s * 1.15); x.fill();
    x.fillStyle = '#c65d1e'; x.beginPath(); x.moveTo(a - s, b - s * .2); x.quadraticCurveTo(a, b + s * .9, a + s, b - s * .2); x.closePath(); x.fill();
  }
  const art = {
    newyear(d) { [[170, 180, 120, '#ffd35a'], [920, 140, 95, '#4fd8ff'], [900, 1000, 80, '#ff7ab0'], [150, 960, 70, '#8dff9a']].forEach(([a, b, r, c]) => { x.strokeStyle = c; x.lineWidth = 6; x.lineCap = 'round';
      for (let i = 0; i < 18; i++) { const t = i / 18 * TAU; x.beginPath(); x.moveTo(a + Math.cos(t) * r * .4, b + Math.sin(t) * r * .4); x.lineTo(a + Math.cos(t) * r, b + Math.sin(t) * r); x.stroke(); circle(a + Math.cos(t) * r * 1.18, b + Math.sin(t) * r * 1.18, 6, c); } }); },
    saraswati() { for (let i = 0; i <= 12; i++) flower(i * 90, 46 + (i % 2) * 24, 52, i % 2 ? '#ff8a00' : '#ff5a1f', '#ffd000', 10); [[90, 300], [990, 300], [90, 940], [990, 940]].forEach(p => flower(p[0], p[1], 70, '#e0461f', '#7a1c0a', 6)); },
    boishakh(d) { x.strokeStyle = d.accent; x.lineWidth = 18; x.strokeRect(30, 30, W - 60, H - 60); x.lineWidth = 4; x.strokeRect(58, 58, W - 116, H - 116); [[58, 58], [W - 58, 58], [58, H - 58], [W - 58, H - 58]].forEach(p => ring(p[0], p[1], 85, d.accent)); },
    durga(d) { ring(0, 0, 250, 'rgba(255,246,232,.5)'); ring(W, 0, 250, 'rgba(255,246,232,.5)'); [[120, 420], [960, 400], [90, 820], [990, 840], [180, 1040], [900, 1050]].forEach(p => flower(p[0], p[1], 46, '#fffaf0', '#ff7a1a', 6)); },
    diwali(d) { for (let i = 0; i < 90; i++) circle((i * 397) % W, (i * 211) % 700, i % 3 + 1.5, 'rgba(255,225,160,.55)'); for (let i = 0; i < 7; i++) diya(105 + i * 145, 1100, 55); ring(W / 2, 0, 190, 'rgba(255,182,39,.55)'); },
    sale(d) { x.fillStyle = 'rgba(255,255,255,.07)'; for (let i = -H; i < W; i += 130) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 60, 0); x.lineTo(i + 60 + H, H); x.lineTo(i + H, H); x.fill(); } circle(940, 170, 110, d.accent); x.fillStyle = '#0b1d52'; x.font = '800 130px Poppins'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('%', 940, 180); }
  };
  // draws centred text, shrinking it until it fits in maxLines; returns the new y
  function block(t, y, size, weight, colour, maxLines, family, dry) {
    if (!t) return y;
    let lines;
    do { x.font = weight + ' ' + size + 'px ' + (family || 'Poppins,"Hind Siliguri",sans-serif'); lines = wrap(x, t, 840); } while (lines.length > maxLines && (size -= 4) > 24);
    x.fillStyle = colour; x.textAlign = 'center'; x.textBaseline = 'top';
    if (!dry) lines.slice(0, maxLines).forEach((l, i) => x.fillText(l, W / 2, y + i * size * 1.32));
    return y + Math.min(lines.length, maxLines) * size * 1.32;
  }
  function draw() {
    const d = D[$('fest').value];
    x.save();
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, d.bg[0]); g.addColorStop(1, d.bg[1]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    art[$('fest').value](d);
    x.restore();
    const k = logo ? Math.min(280 / logo.width, 170 / logo.height) : 0;
    // lay out once without drawing, to centre the words between the top and the shop box
    const words = (y, dry) => {
      if (logo) { const w = logo.width * k, h = logo.height * k; if (!dry) { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(W / 2 - w / 2 - 16, y - 16, w + 32, h + 32, 24); x.fill(); x.drawImage(logo, W / 2 - w / 2, y, w, h); } y += h + 60; }
      y = block($('title').value.trim(), y, 104, 800, d.accent, 2, '"Noto Serif Bengali","Hind Siliguri",serif', dry) + 6;
      y = block(d.sub, y, 40, 600, d.ink, 1, null, dry) + 60;
      return block($('offer').value.trim(), y, 58, 600, d.ink, logo ? 3 : 4, null, dry);
    };
    words(Math.max(130, 590 - words(0, true) / 2), false);
    x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.roundRect(90, 1130, 900, 170, 28); x.fill();
    const contact = $('contact').value.trim();
    const shop = $('shop').value.trim() || 'Your shop name', lines = contact ? 1 : 2;
    const tall = block(shop, 0, 52, 800, '#0d1530', lines, null, true);
    block(shop, contact ? 1148 : 1215 - tall / 2, 52, 800, '#0d1530', lines);
    block(contact, 1225, 32, 600, '#47516f', 1);
  }
  const pick = () => { $('title').value = D[$('fest').value].title; mark(); };
  const mark = () => document.querySelectorAll('.pick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === $('fest').value));
  document.querySelectorAll('.pick button').forEach(b => {
    b.style.background = 'linear-gradient(160deg,' + D[b.dataset.f].bg + ')'; b.style.color = D[b.dataset.f].accent;
    b.onclick = () => { $('fest').value = b.dataset.f; pick(); draw(); };
  });
  $('nologo').onclick = () => { logo = null; $('logofile').value = ''; $('nologo').hidden = true; draw(); };
  remember({ shop: 'shop', contact: 'contact' });
  if (!$('contact').value) $('contact').value = store.get('dos-shop', {}).phone || '';
  $('logofile').addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const u = URL.createObjectURL(f), im = new Image();
    im.onload = () => { logo = im.width && im.height ? im : null; $('nologo').hidden = !logo; URL.revokeObjectURL(u); say(''); draw(); };
    im.onerror = () => { URL.revokeObjectURL(u); say('That picture could not be opened. Try a JPG or PNG.'); };
    im.src = u;
  });
  $('f').addEventListener('input', () => { say(''); draw(); });
  $('f').addEventListener('submit', e => e.preventDefault());
  $('dl').onclick = async () => { if (!ready()) return; save(await blobOf(cv), 'festival-poster.png'); say('Your poster is downloaded.'); };
  const ready = () => { if ($('shop').value.trim()) return true; say('Type your shop name first.'); $('shop').focus(); return false; };
  $('sh').onclick = async () => ready() && share(await blobOf(cv), 'festival-poster.png', say);
  pick(); draw(); fonts().then(draw);
})();
