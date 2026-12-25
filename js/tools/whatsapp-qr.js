(function () {
  const { $, blobOf, save, share, wrap, fonts, remember } = Tools, cv = $('cv'), x = cv.getContext('2d');
  const say = t => $('msg').textContent = t;
  function number() {
    let n = $('num').value.replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).trim();
    const plus = n.startsWith('+');
    n = n.replace(/\D/g, '');
    if (!plus) { if (n.length === 11 && n[0] === '0') n = n.slice(1); if (n.length === 10) n = '91' + n; else if (!(n.length === 12 && n.startsWith('91'))) return ''; }
    return n.length >= 8 && n.length <= 15 ? n : '';
  }
  const link = () => { const n = number(), t = $('text').value.trim(); return n ? 'https://wa.me/' + n + (t ? '?text=' + encodeURIComponent(t) : '') : ''; };
  function text(t, y, size, weight, colour, maxLines) {
    x.font = weight + ' ' + size + 'px Poppins,"Hind Siliguri",sans-serif'; x.fillStyle = colour;
    const lines = wrap(x, t, 920).slice(0, maxLines);
    lines.forEach((l, i) => x.fillText(l, 540, y + i * size * 1.3));
    return y + lines.length * size * 1.3;
  }
  function draw() {
    const l = link(), ok = !!l;
    ['dl', 'sh', 'cp'].forEach(id => $(id).disabled = !ok);
    $('link').textContent = ok ? l : '';
    $('hint').hidden = !$('num').value || ok;
    $('need').hidden = ok;
    $('hint').textContent = !$('num').value || ok ? '' : 'Type a 10 digit mobile number, or start with + and the country code.';
    x.textAlign = 'center'; x.textBaseline = 'top';
    x.fillStyle = '#0b6b50'; x.fillRect(0, 0, 1080, 1520);
    x.fillStyle = '#fff'; x.beginPath(); x.roundRect(40, 40, 1000, 1440, 48); x.fill();
    text($('shop').value.trim() || 'Your shop name', 100, 66, 800, '#0d1530', 2);
    text('Scan to chat on WhatsApp', 290, 46, 600, '#0b6b50', 1);
    text('স্ক্যান করে হোয়াটসঅ্যাপে মেসেজ করুন', 355, 38, 600, '#5b6785', 1);
    try {
      const q = qrcode(0, 'M'); q.addData(ok ? l : 'https://digitaloutlookstudio.com'); q.make();
      const n = q.getModuleCount(), m = Math.floor(760 / n), o = 540 - n * m / 2, top = 450 + (760 - n * m) / 2;
      x.globalAlpha = ok ? 1 : .12; x.fillStyle = '#000';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect(o + c * m, top + r * m, m, m);
      x.globalAlpha = 1;
    } catch (e) { say('The message is too long for a QR code. Please make it shorter.'); ['dl', 'sh'].forEach(id => $(id).disabled = true); }
    const n = number();
    if (n) text('+' + (n.startsWith('91') && n.length === 12 ? '91 ' + n.slice(2, 7) + ' ' + n.slice(7) : n), 1250, 54, 800, '#0d1530', 1);
    text($('line').value.trim(), 1340, 36, 400, '#5b6785', 2);
  }
  $('f').addEventListener('input', () => { say(''); draw(); });
  $('f').addEventListener('submit', e => e.preventDefault());
  remember({ num: 'phone', shop: 'shop' });
  document.querySelectorAll('[data-fill]').forEach(b => b.onclick = () => { $('text').value = b.textContent; say(''); draw(); });
  $('dl').onclick = async () => { save(await blobOf(cv), 'whatsapp-qr-poster.png'); say('Your QR poster is downloaded.'); };
  $('sh').onclick = async () => share(await blobOf(cv), 'whatsapp-qr-poster.png', say);
  $('cp').onclick = () => navigator.clipboard.writeText(link()).then(() => say('Link copied.'), () => say('Press and hold the link to copy it.'));
  draw(); fonts().then(draw);
})();
