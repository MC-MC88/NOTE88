(function () {
  'use strict';
  const L = () => Math.max(0, ['en', 'fr', 'ar'].indexOf(document.documentElement.lang));
  const S = {
    open: ['Open a PDF', 'Ouvrir un PDF', 'فتح ملف PDF'],
    load: ['Opening…', 'Ouverture…', 'جارٍ الفتح…'],
    bad: ['This file could not be opened', 'Impossible d’ouvrir ce fichier', 'تعذر فتح هذا الملف'],
    lock: ['This PDF is password protected', 'Ce PDF est protégé par mot de passe', 'هذا الملف محمي بكلمة سر'],
    back: ['Back', 'Retour', 'رجوع'],
    prev: ['Previous page', 'Page précédente', 'الصفحة السابقة'],
    next: ['Next page', 'Page suivante', 'الصفحة التالية'],
    prevShort: ['Previous', 'Précédente', 'السابقة'],
    nextShort: ['Next', 'Suivante', 'التالية'],
    zoomOut: ['Smaller', 'Plus petit', 'أصغر'],
    zoomIn: ['Bigger', 'Plus grand', 'أكبر'],
    fit: ['Fit to width', 'Ajuster à la largeur', 'ملء العرض'],
    night: ['Night mode', 'Mode nuit', 'الوضع الليلي'],
    page: ['Page {a} of {b}', 'Page {a} sur {b}', 'الصفحة {a} من {b}']
  };
  const ICONS = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    prev: '<path d="M6 15l6-6 6 6"/>',
    next: '<path d="M6 9l6 6 6-6"/>',
    out: '<path d="M5 12h14"/>',
    in: '<path d="M12 5v14M5 12h14"/>',
    night: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>'
  };
  const here = path => new URL(path, document.baseURI).href;
  const el = (tag, parent, props) => parent.appendChild(Object.assign(document.createElement(tag), props || {}));
  let lib = null;
  const load = () => lib || (lib = import('./vendor/pdf.min.js').then(m => {
    m.GlobalWorkerOptions.workerSrc = here('js/vendor/pdf.worker.min.js');
    return m;
  }));

  function button(host, kind, label, text, run) {
    const node = el('button', host, { type: 'button', className: 'rd-btn rd-' + kind, title: label, onclick: run });
    node.setAttribute('aria-label', label);
    node.innerHTML = '<svg class="ic-' + kind + '" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[kind] + '</svg>';
    el('span', node, { textContent: text });
    return node;
  }

  async function open(file) {
    const i = L();
    const view = el('div', document.body, { className: 'rd rd-reader' });
    const bar = el('div', view, { className: 'rd-bar' });
    let task = null;
    let watch = null;
    let zoom = 1;
    let current = 1;
    let pinned = 0;
    let pinnedAt = 0;
    const boxes = [];

    const close = button(bar, 'back', S.back[i], S.back[i], () => {
      if (watch) watch.disconnect();
      if (task) task.destroy();
      view.remove();
    });
    close.dataset.close = '';
    const title = el('div', bar, { className: 'rd-title' });
    el('b', title, { textContent: file.name, dir: 'auto' });
    const where = el('small', title);
    const night = button(bar, 'night', S.night[i], S.night[i], () => {
      night.setAttribute('aria-pressed', String(view.classList.toggle('rd-night')));
    });
    night.setAttribute('aria-pressed', 'false');

    const scroll = el('div', view, { className: 'rd-scroll' });
    const note = el('p', scroll, { textContent: S.load[i] });

    const tools = el('div', view, { className: 'rd-tools' });
    const pageGroup = el('div', tools, { className: 'rd-group' });
    const previous = button(pageGroup, 'prev', S.prev[i], S.prevShort[i], () => go(current - 1));
    const count = el('span', pageGroup, { className: 'rd-count', dir: 'ltr' });
    const following = button(pageGroup, 'next', S.next[i], S.nextShort[i], () => go(current + 1));
    const zoomGroup = el('div', tools, { className: 'rd-group' });
    const smaller = button(zoomGroup, 'out', S.zoomOut[i], S.zoomOut[i], () => resize(zoom - 0.25));
    const level = el('button', zoomGroup, { type: 'button', className: 'rd-btn rd-level', title: S.fit[i], onclick: () => resize(1) });
    level.setAttribute('aria-label', S.fit[i]);
    const bigger = button(zoomGroup, 'in', S.zoomIn[i], S.zoomIn[i], () => resize(zoom + 0.25));

    function paint() {
      const total = boxes.length;
      count.textContent = total ? current + ' / ' + total : '–';
      where.textContent = total ? S.page[i].replace('{a}', current).replace('{b}', total) : '';
      level.textContent = Math.round(zoom * 100) + '%';
      previous.disabled = !total || current <= 1;
      following.disabled = !total || current >= total;
      smaller.disabled = !total || zoom <= 0.5;
      bigger.disabled = !total || zoom >= 3;
      level.disabled = !total;
    }

    function go(number) {
      const box = boxes[number - 1];
      if (!box) return;
      current = number;
      box.scrollIntoView();
      pinned = number;
      pinnedAt = scroll.scrollTop;
      paint();
    }

    function resize(next) {
      zoom = Math.min(3, Math.max(0.5, next));
      scroll.style.setProperty('--z', zoom);
      if (!watch) return;
      boxes.forEach(box => {
        watch.unobserve(box);
        box.replaceChildren();
        delete box.dataset.on;
        watch.observe(box);
      });
      go(current);
    }

    paint();

    try {
      const pdfjs = await load();
      const data = await file.arrayBuffer();
      if (!view.isConnected) return;
      task = pdfjs.getDocument({ useWasm: false, data: data, wasmUrl: here('js/vendor/wasm/'), standardFontDataUrl: here('js/vendor/standard_fonts/') });
      const doc = await task.promise;
      const key = 'n88pdf:' + file.name + ':' + file.size;
      const draw = async box => {
        const token = box.dataset.on = String(Math.random());
        const page = await doc.getPage(Number(box.dataset.n));
        const base = page.getViewport({ scale: 1 });
        box.style.aspectRatio = base.width + ' / ' + base.height;
        const viewport = page.getViewport({ scale: Math.min(2400, box.clientWidth * Math.min(window.devicePixelRatio, 2)) / base.width });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvas: canvas, viewport: viewport }).promise;
        if (box.dataset.on === token) box.replaceChildren(canvas);
      };
      note.remove();
      for (let n = 1; n <= doc.numPages; n++) {
        const box = el('div', scroll, { className: 'rd-page' });
        box.dataset.n = n;
        boxes.push(box);
      }
      watch = new IntersectionObserver(entries => entries.forEach(entry => {
        const box = entry.target;
        if (entry.isIntersecting) {
          if (!box.dataset.on) draw(box).catch(() => {});
        } else {
          box.replaceChildren();
          delete box.dataset.on;
        }
      }), { root: scroll, rootMargin: '100% 0px' });
      const track = () => {
        if (pinned && Math.abs(scroll.scrollTop - pinnedAt) < 2) {
          current = pinned;
        } else {
          pinned = 0;
          const line = scroll.getBoundingClientRect().top + scroll.clientHeight / 3;
          const index = boxes.findIndex(box => box.getBoundingClientRect().bottom > line);
          const atEnd = scroll.scrollTop > 0 && scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 2;
          current = atEnd || index < 0 ? boxes.length : index + 1;
        }
        paint();
        try { localStorage.setItem(key, current); } catch (e) { return; }
      };
      let last = 1;
      try { last = Number(localStorage.getItem(key)) || 1; } catch (e) { last = 1; }
      boxes.forEach(box => watch.observe(box));
      scroll.onscroll = track;
      if (last > 1 && boxes[last - 1]) go(last);
      else paint();
    } catch (error) {
      note.textContent = S[error && error.name === 'PasswordException' ? 'lock' : 'bad'][i];
      if (!note.isConnected) scroll.appendChild(note);
    }
  }

  const input = el('input', document.body, { type: 'file', accept: 'application/pdf,.pdf', hidden: true });
  input.onchange = () => {
    if (input.files[0]) open(input.files[0]);
    input.value = '';
  };
  const card = document.querySelector('[data-i18n="set_files"]').parentNode;
  const entry = el('button', card, { type: 'button', className: 'btn primary rd-open', onclick: () => input.click() });
  const label = () => { entry.textContent = S.open[L()]; };
  new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  label();

  window.N88Reader = { pick: () => input.click() };
})();
