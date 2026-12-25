window.Tools = (function () {
  const $ = id => document.getElementById(id);
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const blobOf = (cv, type, q) => new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('canvas')), type || 'image/png', q));
  function save(blob, name) {
    const a = document.createElement('a'), u = URL.createObjectURL(blob);
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
  }
  async function share(blob, name, msg) {
    const file = new File([blob], name, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') { save(blob, name); msg('Sharing did not work, so the file was downloaded.'); } }
    } else { save(blob, name); msg('Sharing is not available here, so the file was downloaded.'); }
  }
  // break text into lines that fit the canvas width
  function wrap(x, text, max) {
    const out = [];
    for (const para of String(text).split('\n')) {
      let line = '';
      for (let word of para.split(/\s+/).filter(Boolean)) {
        const t = line ? line + ' ' + word : word;
        if (x.measureText(t).width <= max) { line = t; continue; }
        if (line) out.push(line);
        line = '';
        for (const ch of (window.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter().segment(word), s => s.segment) : Array.from(word))) {
          if (line && x.measureText(line + ch).width > max) { out.push(line); line = ''; }
          line += ch;
        }
      }
      if (line) out.push(line);
    }
    return out;
  }
  const fonts = () => document.fonts ? Promise.all(['600 40px "Hind Siliguri"', '400 40px "Hind Siliguri"', '800 40px "Noto Serif Bengali"', '600 40px Poppins', '800 40px Poppins']
    .map(f => document.fonts.load(f, 'Aঅ₹'))).catch(() => {}) : Promise.resolve();
  // shop name and phone typed in one tool are filled in the others, on this device only
  function remember(map) {
    const saved = store.get('dos-shop', {});
    for (const [id, key] of Object.entries(map)) {
      const el = $(id);
      if (saved[key] && !el.value) el.value = saved[key];
      el.addEventListener('input', () => { const s = store.get('dos-shop', {}); s[key] = el.value; store.set('dos-shop', s); });
    }
  }
  return { $, store, blobOf, save, share, wrap, fonts, remember };
})();
