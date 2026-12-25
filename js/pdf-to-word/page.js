(function () {
  'use strict';
  const $ = id => document.getElementById(id), base = 'js/pdf-to-word/';
  let file = null, url = null, busy = false, libs = null;
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('load')); }; document.head.appendChild(s); });
  // the converter is only downloaded once someone picks a file
  const getLibs = () => libs || (libs = Promise.all(['pdf.min.js', 'docx.min.js', 'converter.js'].map(f => load(base + f))).catch(e => { libs = null; throw e; }));
  const say = (t, err) => { $('msg').textContent = t; $('msg').classList.toggle('err', !!err); };
  const reset = () => { $('dl').hidden = true; if (url) { URL.revokeObjectURL(url); url = null; } say(''); };

  function pick(f) {
    if (!f || busy) return;
    reset(); $('pw').hidden = true; $('pass').value = '';
    if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') { file = null; $('go').disabled = true; $('fname').textContent = 'Choose a PDF file'; $('fsub').textContent = 'or drop it here'; return say('That is not a PDF. Please choose a file ending in .pdf.', true); }
    file = f; $('go').disabled = false; $('fname').textContent = f.name;
    $('fsub').textContent = (f.size > 1048576 ? (f.size/1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size/1024)) + ' KB') + ' · tap to change';
    getLibs().catch(() => {});
  }
  $('file').addEventListener('change', e => { pick(e.target.files[0]); e.target.value = ''; });
  const drop = $('drop');
  ['dragenter', 'dragover'].forEach(n => drop.addEventListener(n, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(n => drop.addEventListener(n, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => pick(e.dataTransfer.files[0]));
  document.querySelectorAll('[name=mode]').forEach(r => r.addEventListener('change', () => { if (!busy) reset(); }));

  const pages = a => (a.length > 1 ? 'Pages ' : 'Page ') + (a.length > 6 ? a.slice(0, 6).join(', ') + ' and more' : a.join(', '));
  $('p2w').addEventListener('submit', async e => {
    e.preventDefault();
    if (!file || busy) return;
    reset(); busy = true; $('go').disabled = $('file').disabled = true; $('bar').hidden = false; $('bar').value = 0; say('Getting ready…');
    const src = file;
    try {
      await getLibs();
      const r = await pdfToWord(await src.arrayBuffer(), { mode: document.querySelector('[name=mode]:checked').value, password: $('pass').value || undefined, workerSrc: base + 'pdf.worker.min.js',
        onProgress: (n, of) => { $('bar').value = (n-1)/of*100; say('Converting page ' + n + ' of ' + of + '…'); } });
      url = URL.createObjectURL(r.blob);
      $('dl').href = url; $('dl').download = src.name.replace(/\.pdf$/i, '') + '.docx'; $('dl').hidden = false; $('pw').hidden = true;
      let t = 'Your Word file is ready (' + r.pages + (r.pages > 1 ? ' pages).' : ' page).');
      if (r.scanned.length) t += ' ' + pages(r.scanned) + (r.scanned.length > 1 ? ' had' : ' has') + ' no readable text, so we kept the page as a picture.';
      if (r.garbled.length) t += ' ' + pages(r.garbled) + (r.garbled.length > 1 ? ' have' : ' has') + ' letters that this PDF does not store correctly, so we kept the page as a picture.';
      if (/FBAN|FBAV|Instagram/i.test(navigator.userAgent)) t += ' If the download does not start, open this page in Chrome.';
      say(t); $('dl').scrollIntoView({ block: 'center' });
    } catch (x) {
      if (x && x.name === 'PasswordException') { $('pw').hidden = false; say(x.code === 2 ? 'That password did not work. Please try again.' : 'Type the password, then tap Convert again.', x.code === 2); $('pass').focus(); }
      else if (x && x.name === 'InvalidPDFException') say('This file is damaged or is not a real PDF.', true);
      else if (x && x.message === 'load') say('The converter could not load. Check your internet and try again.', true);
      else { console.error(x); say('Sorry, this PDF could not be converted. It may be too large for this device. Try the other option or a smaller file.', true); }
    } finally { busy = false; $('bar').hidden = true; $('go').disabled = $('file').disabled = false; }
  });
})();
