(function () {
  'use strict';
  const S = {
    h_merge: ['Choose a file, then choose another. They are joined in that order.', 'Choisissez un fichier puis un autre. Ils sont réunis dans cet ordre.', 'اختر ملفاً ثم اختر آخر، وستُدمج بنفس الترتيب.'],
    h_extract: ['Type the pages to keep, in order. 3,1 puts page 3 first.', 'Saisissez les pages à garder, dans l’ordre. 3,1 met la page 3 en premier.', 'اكتب الصفحات التي تريدها بالترتيب، مثلاً 3,1 تجعل الثالثة أولاً.'],
    h_rotate: ['Turns the chosen pages a quarter turn to the right.', 'Pivote les pages d’un quart de tour à droite.', 'يدير الصفحات ربع دورة إلى اليمين.'],
    h_number: ['Writes 1 / 3, 2 / 3… at the bottom of every page.', 'Écrit 1 / 3, 2 / 3… en bas de chaque page.', 'يكتب 1 / 3 ثم 2 / 3 أسفل كل صفحة.'],
    h_mark: ['Type a word such as DRAFT. It is printed across every page.', 'Saisissez un mot comme BROUILLON. Il barre chaque page.', 'اكتب كلمة مثل «مسودة» لتظهر مائلة على كل صفحة.'],
    h_images: ['Choose pictures. Each one becomes a page.', 'Choisissez des images. Chacune devient une page.', 'اختر الصور، وكل صورة تصبح صفحة.'],
    two: ['Choose at least two files', 'Choisissez au moins deux fichiers', 'اختر ملفين على الأقل'],
    need: ['Fill in the box first', 'Remplissez d’abord le champ', 'املأ الخانة أولاً'],
    count: ['Pages: ', 'Pages : ', 'عدد الصفحات: '],
    title: ['PDF tools', 'Outils PDF', 'أدوات PDF'],
    merge: ['Merge PDFs', 'Fusionner des PDF', 'دمج ملفات PDF'],
    extract: ['Extract or reorder pages', 'Extraire ou réordonner', 'استخراج أو ترتيب الصفحات'],
    rotate: ['Rotate pages', 'Pivoter les pages', 'تدوير الصفحات'],
    number: ['Add page numbers', 'Numéroter les pages', 'ترقيم الصفحات'],
    mark: ['Add a watermark', 'Ajouter un filigrane', 'إضافة علامة مائية'],
    images: ['Images to PDF', 'Images vers PDF', 'تحويل الصور إلى PDF'],
    range: ['Pages, e.g. 1-3,5 (empty: all)', 'Pages, ex. 1-3,5 (vide : toutes)', 'الصفحات مثل 1-3,5 (فارغ: الكل)'],
    wmtext: ['Watermark text', 'Texte du filigrane', 'نص العلامة المائية'],
    run: ['Save PDF', 'Enregistrer le PDF', 'حفظ PDF'],
    busy: ['Working…', 'En cours…', 'جارٍ العمل…'],
    done: ['Ready', 'Prêt', 'جاهز'],
    bad: ['Check the files and pages, then try again', 'Vérifiez les fichiers et les pages', 'تحقق من الملفات والصفحات ثم أعد المحاولة'],
    back: ['Back', 'Retour', 'رجوع'],
    read: ['Open a PDF', 'Ouvrir un PDF', 'فتح ملف PDF'],
    readSub: ['Read with zoom and night mode', 'Lire avec zoom et mode nuit', 'قراءة مع التكبير والوضع الليلي'],
    g_pages: ['Pages', 'Pages', 'الصفحات'],
    g_sign: ['Sign and mark', 'Signer et marquer', 'التوقيع والتعليم'],
    g_convert: ['Convert and shrink', 'Convertir et réduire', 'التحويل والضغط']
  };
  const GROUPS = [
    ['g_pages', ['merge', 'extract', 'rotate', 'number']],
    ['g_sign', ['sign', 'mark', 'redact', 'meta']],
    ['g_convert', ['images', 'toimg', 'text', 'compress']]
  ];
  const ICONS = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    read: '<path d="M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2Z"/><path d="M22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8Z"/>',
    merge: '<path d="M6 3v4a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3M12 13v8M9 18l3 3 3-3"/>',
    extract: '<path d="M4 7h8M4 12h8M4 17h8M18 4v16M15 7l3-3 3 3M15 17l3 3 3-3"/>',
    rotate: '<path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5"/>',
    number: '<path d="M5 9h15M4 15h15M10 4L8 20M16 4l-2 16"/>',
    sign: '<path d="M3 16c2-5 4-9 6-9s0 9 2 9 3-4 4-4 1 4 3 4h3M3 21h18"/>',
    mark: '<path d="M12 3s7 7.3 7 11.5a7 7 0 0 1-14 0C5 10.3 12 3 12 3Z"/>',
    redact: '<path d="M4 5h16M4 19h16"/><rect x="3" y="9" width="18" height="6" rx="1.5" fill="currentColor"/>',
    meta: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9Z"/><circle cx="8" cy="8" r="1.5"/>',
    images: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-9 9"/>',
    toimg: '<rect x="3" y="3" width="14" height="14" rx="2"/><path d="M8 21h11a2 2 0 0 0 2-2V8M17 13l-4-4-7 8"/>',
    text: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8ZM14 3v5h5M9 13h6M9 17h4"/>',
    compress: '<path d="M4 12h16M12 3v6M9 6l3 3 3-3M12 21v-6M9 18l3-3 3 3"/>'
  };
  Object.assign(S, window.N88More.strings);
  const T = key => S[key][Math.max(0, ['en', 'fr', 'ar'].indexOf(document.documentElement.lang))];
  const el = (tag, parent, props) => parent.appendChild(Object.assign(document.createElement(tag), props || {}));
  let lib = null;
  const load = () => lib || (lib = new Promise((resolve, reject) => {
    el('script', document.head, { src: 'js/vendor/pdf-lib.min.js', onload: () => resolve(window.PDFLib), onerror: reject });
  }));

  function pages(text, total) {
    const plain = text.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).trim();
    if (!plain) return Array.from({ length: total }, (_, i) => i);
    return plain.split(/[,،]/).flatMap(part => {
      const match = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      const a = match ? Number(match[1]) : 0;
      const b = match ? Number(match[2] || match[1]) : 0;
      if (Math.min(a, b) < 1 || Math.max(a, b) > total) throw new Error('range');
      return Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => (a <= b ? a + i : a - i) - 1);
    });
  }

  function canvas(width, height) {
    return Object.assign(document.createElement('canvas'), { width: width, height: height });
  }

  async function build(id, files, value) {
    const P = await load();
    const out = await P.PDFDocument.create();
    if (id === 'images') {
      for (const file of files) {
        const bitmap = await createImageBitmap(file);
        const k = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
        const c = canvas(bitmap.width * k, bitmap.height * k);
        const g = c.getContext('2d');
        g.fillStyle = '#fff';
        g.fillRect(0, 0, c.width, c.height);
        g.drawImage(bitmap, 0, 0, c.width, c.height);
        const image = await out.embedJpg(c.toDataURL('image/jpeg', 0.9));
        const s = Math.min(595 / image.width, 842 / image.height);
        out.addPage([595, 842]).drawImage(image, { x: (595 - image.width * s) / 2, y: (842 - image.height * s) / 2, width: image.width * s, height: image.height * s });
      }
      return out.save();
    }
    for (const file of files) {
      const source = await P.PDFDocument.load(await file.arrayBuffer());
      const list = id === 'extract' ? pages(value, source.getPageCount()) : source.getPageIndices();
      (await out.copyPages(source, list)).forEach(page => out.addPage(page));
    }
    const all = out.getPages();
    if (id === 'rotate') {
      pages(value, all.length).forEach(i => all[i].setRotation(P.degrees((all[i].getRotation().angle + 90) % 360)));
    }
    if (id === 'number') {
      const font = await out.embedFont(P.StandardFonts.Helvetica);
      all.forEach((page, i) => {
        const label = (i + 1) + ' / ' + all.length;
        const size = Math.max(12, page.getHeight() / 55);
        page.drawText(label, { x: (page.getWidth() - font.widthOfTextAtSize(label, size)) / 2, y: size * 1.5, size: size, font: font });
      });
    }
    if (id === 'mark') {
      if (!value.trim()) throw new Error('text');
      const probe = canvas(1, 1).getContext('2d');
      probe.font = '700 130px sans-serif';
      const c = canvas(Math.ceil(probe.measureText(value).width) + 40, 180);
      const g = c.getContext('2d');
      g.font = probe.font;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#808080';
      g.fillText(value, c.width / 2, 90);
      const image = await out.embedPng(c.toDataURL());
      const turn = Math.SQRT1_2;
      all.forEach(page => {
        const w = Math.min(Math.min(page.getWidth(), page.getHeight()) * 0.2 * c.width / c.height, Math.hypot(page.getWidth(), page.getHeight()) * 0.75);
        const h = w * c.height / c.width;
        page.drawImage(image, { x: page.getWidth() / 2 - (w - h) * turn / 2, y: page.getHeight() / 2 - (w + h) * turn / 2, width: w, height: h, rotate: P.degrees(45), opacity: 0.25 });
      });
    }
    return out.save();
  }

  function save(bytes, name, ext = 'pdf', type = 'application/pdf') {
    const bridge = window.AndroidBridge;
    if (bridge && bridge.saveFile) {
      let text = '';
      for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
      bridge.saveFile(btoa(text), name, ext);
      return;
    }
    const url = URL.createObjectURL(new Blob([bytes], { type: type }));
    el('a', document.body, { href: url, download: name + '.' + ext }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function form(area, id) {
    area.textContent = '';
    area.classList.remove('home');
    if (window.N88More.ids.includes(id)) { window.N88More.form(area, id, { el: el, T: T, load: load, save: save, canvas: canvas }); return; }
    el('p', area, { textContent: T('h_' + id) });
    const many = id === 'merge' || id === 'images';
    const input = el('input', area, { type: 'file', multiple: many, accept: id === 'images' ? 'image/*' : 'application/pdf' });
    const list = el('p', area, { dir: 'auto' });
    const needs = id === 'extract' || id === 'rotate' || id === 'mark';
    const value = needs ? el('input', area, { type: 'text', placeholder: T(id === 'mark' ? 'wmtext' : 'range'), dir: 'auto' }) : null;
    const status = el('p', area);
    let chosen = [];
    input.onchange = async () => {
      chosen = many ? chosen.concat(Array.from(input.files)) : Array.from(input.files);
      input.value = '';
      list.textContent = chosen.map((file, i) => (i + 1) + '. ' + file.name).join('  ');
      status.textContent = '';
      if (id === 'images') return;
      try {
        const P = await load();
        let total = 0;
        for (const file of chosen) total += (await P.PDFDocument.load(await file.arrayBuffer())).getPageCount();
        list.textContent += ' — ' + T('count') + total;
      } catch (e) {
        status.textContent = T('bad');
      }
    };
    el('button', area, { type: 'button', className: 'btn primary', textContent: T('run'), onclick: async () => {
      if (id === 'merge' && chosen.length < 2) { status.textContent = T('two'); return; }
      if (!chosen.length) { status.textContent = T('bad'); return; }
      if ((id === 'extract' || id === 'mark') && !value.value.trim()) { status.textContent = T('need'); return; }
      status.textContent = T('busy');
      try {
        save(await build(id, chosen, value ? value.value : ''), 'note88-' + id);
        status.textContent = T('done');
      } catch (e) {
        status.textContent = T('bad');
      }
    } });
  }

  function icon(name) {
    return '<svg class="ic-' + name + '" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + '</svg>';
  }

  function tile(host, name, label, className, run) {
    const node = el('button', host, { type: 'button', className: className, onclick: run });
    node.innerHTML = icon(name);
    el('span', node, { textContent: label });
    return node;
  }

  function show() {
    const view = el('div', document.body, { className: 'rd rd-studio' });
    const bar = el('div', view, { className: 'rd-bar' });
    const area = el('div', view, { className: 'rd-scroll tl' });
    let current = null;
    const back = el('button', bar, { type: 'button', className: 'rd-btn rd-back', title: T('back'), onclick: () => (current ? home() : view.remove()) });
    back.innerHTML = icon('back');
    back.setAttribute('aria-label', T('back'));
    back.dataset.close = '';
    const heading = el('b', el('div', bar, { className: 'rd-title' }));

    function home() {
      current = null;
      area.textContent = '';
      area.classList.add('home');
      heading.textContent = T('title');
      const read = tile(area, 'read', T('read'), 'tl-read', () => window.N88Reader.pick());
      el('small', read.lastChild, { textContent: T('readSub') });
      GROUPS.forEach(([name, ids]) => {
        const group = el('section', area, { className: 'tl-group' });
        el('h4', group, { textContent: T(name) });
        const grid = el('div', group, { className: 'tl-grid' });
        ids.forEach(id => tile(grid, id, T(id), 'tl-tile', () => {
          current = id;
          heading.textContent = T(id);
          form(area, id);
          area.scrollTop = 0;
        }));
      });
    }

    home();
  }

  const card = document.querySelector('[data-i18n="set_files"]').parentNode;
  const entry = el('button', card, { type: 'button', className: 'btn rd-open', onclick: show });
  const label = () => { entry.textContent = T('title'); };
  new MutationObserver(label).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  label();
})();
