window.N88More = (function () {
  'use strict';
  const strings = {
    sign: ['Sign a PDF', 'Signer un PDF', 'توقيع PDF'],
    redact: ['Redact', 'Caviarder', 'حجب المعلومات'],
    compress: ['Compress PDF', 'Compresser', 'ضغط PDF'],
    toimg: ['PDF to images', 'PDF vers images', 'PDF إلى صور'],
    text: ['Text, CSV, HTML, JSON to PDF', 'Texte, CSV, HTML, JSON vers PDF', 'نص أو CSV أو HTML أو JSON إلى PDF'],
    meta: ['Edit title and author', 'Titre et auteur', 'تعديل العنوان والمؤلف'],
    h_sign: ['Choose a file, draw your signature, then tap the page.', 'Choisissez, signez, puis touchez la page.', 'اختر الملف وارسم توقيعك ثم المس الصفحة.'],
    h_redact: ['Tap two opposite corners to black out an area. Pages become images.', 'Touchez deux coins opposés. Les pages deviennent des images.', 'المس زاويتين متقابلتين لحجب منطقة، وتتحول الصفحات إلى صور.'],
    h_compress: ['Best for scanned files. Text becomes an image.', 'Idéal pour les scans. Le texte devient une image.', 'يناسب الملفات الممسوحة، ويصير النص صورة.'],
    h_toimg: ['Saves each page as a picture.', 'Chaque page devient une image.', 'يحفظ كل صفحة كصورة.'],
    h_text: ['Choose a text file.', 'Choisissez un fichier texte.', 'اختر ملفاً نصياً.'],
    h_meta: ['Changes the file information.', 'Modifie les informations du fichier.', 'يغيّر معلومات الملف.'],
    small: ['This file is already small', 'Ce fichier est déjà léger', 'الملف صغير أصلاً'],
    saveimg: ['Save images', 'Enregistrer les images', 'حفظ الصور'],
    mt: ['Title', 'Titre', 'العنوان'],
    ma: ['Author', 'Auteur', 'المؤلف'],
    clear: ['Clear', 'Effacer', 'مسح']
  };
  const here = path => new URL(path, document.baseURI).href;

  async function openDoc(file) {
    const pdf = await import('./vendor/pdf.min.js');
    pdf.GlobalWorkerOptions.workerSrc = here('js/vendor/pdf.worker.min.js');
    return pdf.getDocument({ useWasm: false, data: await file.arrayBuffer(), wasmUrl: here('js/vendor/wasm/'), standardFontDataUrl: here('js/vendor/standard_fonts/') }).promise;
  }

  async function render(doc, n, scale, kit) {
    const page = await doc.getPage(n);
    const view = page.getViewport({ scale: scale });
    const c = kit.canvas(view.width, view.height);
    await page.render({ canvas: c, viewport: view }).promise;
    return { c: c, view: view };
  }

  async function addImage(out, c, width, height, quality) {
    const image = await out.embedJpg(c.toDataURL('image/jpeg', quality));
    out.addPage([width, height]).drawImage(image, { x: 0, y: 0, width: width, height: height });
  }

  async function textPages(file, kit) {
    let text = await file.text();
    const ext = file.name.split('.').pop().toLowerCase();
    if (ext === 'json') text = JSON.stringify(JSON.parse(text), null, 2);
    if (ext === 'csv') text = text.replace(/,/g, '   |   ');
    if (ext === 'html' || ext === 'htm') {
      const html = new DOMParser().parseFromString(text.replace(/<(br|\/p|\/div|\/h\d|\/li|\/tr)[^>]*>/gi, '$&\n'), 'text/html');
      html.querySelectorAll('script,style').forEach(node => node.remove());
      text = html.body.textContent;
    }
    const pages = [];
    let g = null;
    let y = 0;
    let row = '';
    const next = () => {
      const c = kit.canvas(1240, 1754);
      g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 1240, 1754);
      g.fillStyle = '#111';
      g.font = '28px serif';
      pages.push(c);
      y = 110;
    };
    const emit = () => {
      if (y > 1660) next();
      const rtl = /[\u0590-\u08FF]/.test(row);
      g.direction = rtl ? 'rtl' : 'ltr';
      g.textAlign = rtl ? 'right' : 'left';
      g.fillText(row, rtl ? 1150 : 90, y, 1060);
      y += 42;
    };
    next();
    text.split(/\r?\n/).forEach(line => {
      row = '';
      line.split(' ').forEach(word => {
        const longer = row ? row + ' ' + word : word;
        if (row && g.measureText(longer).width > 1060) {
          emit();
          row = word;
        } else row = longer;
      });
      emit();
    });
    return pages;
  }

  function form(area, id, kit) {
    const { el, T, load, save } = kit;
    el('p', area, { textContent: T('h_' + id) });
    const input = el('input', area, { type: 'file', accept: id === 'text' ? 'text/*,.csv,.json,.html,.md' : 'application/pdf' });
    const title = id === 'meta' ? el('input', area, { type: 'text', placeholder: T('mt'), dir: 'auto' }) : null;
    const author = id === 'meta' ? el('input', area, { type: 'text', placeholder: T('ma'), dir: 'auto' }) : null;
    let pad = null;
    let signed = false;
    let marks = [];
    if (id === 'sign') {
      pad = el('canvas', area, { className: 'sigpad', width: 600, height: 200 });
      const pen = pad.getContext('2d');
      let drawing = false;
      const point = e => {
        const r = pad.getBoundingClientRect();
        return [(e.clientX - r.left) * 600 / r.width, (e.clientY - r.top) * 200 / r.height];
      };
      pad.onpointerdown = e => {
        drawing = true;
        pad.setPointerCapture(e.pointerId);
        pen.lineWidth = 5;
        pen.lineCap = 'round';
        pen.strokeStyle = '#12233d';
        pen.beginPath();
        pen.moveTo(...point(e));
      };
      pad.onpointermove = e => {
        if (!drawing) return;
        pen.lineTo(...point(e));
        pen.stroke();
        signed = true;
      };
      pad.onpointerup = pad.onpointercancel = () => { drawing = false; };
      el('button', area, { type: 'button', className: 'btn', textContent: T('clear'), onclick: () => {
        pen.clearRect(0, 0, 600, 200);
        signed = false;
      } });
    }
    const status = el('p', area);
    const run = el('button', area, { type: 'button', className: 'btn primary', textContent: T(id === 'toimg' ? 'saveimg' : 'run') });
    const preview = el('div', area, { className: 'prev' });

    input.onchange = async () => {
      marks = [];
      preview.textContent = '';
      status.textContent = '';
      if ((id !== 'sign' && id !== 'redact') || !input.files[0]) return;
      try {
        const doc = await openDoc(input.files[0]);
        for (let n = 1; n <= doc.numPages; n++) {
          const wrap = el('div', preview, { className: 'pg' });
          const { c } = await render(doc, n, 1.2, kit);
          wrap.appendChild(c);
          let corner = null;
          c.onclick = e => {
            const r = c.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width;
            const y = (e.clientY - r.top) / r.height;
            const box = (left, top, width, height, name) => {
              const mark = el('i', wrap, { className: name });
              Object.assign(mark.style, { left: left * 100 + '%', top: top * 100 + '%', width: width * 100 + '%', height: height * 100 + '%' });
              return mark;
            };
            if (id === 'sign') {
              preview.querySelectorAll('i').forEach(node => node.remove());
              marks = [{ n: n, x: x, y: y }];
              box(x - 0.15, y - 0.05 * r.width / r.height, 0.3, 0.1 * r.width / r.height, 'sg');
            } else if (!corner) {
              corner = { x: x, y: y, dot: box(x - 0.01, y - 0.007, 0.02, 0.014, '') };
            } else {
              const mark = { n: n, x: Math.min(x, corner.x), y: Math.min(y, corner.y), w: Math.abs(x - corner.x), h: Math.abs(y - corner.y) };
              corner.dot.remove();
              corner = null;
              marks.push(mark);
              box(mark.x, mark.y, mark.w, mark.h, '');
            }
          };
        }
      } catch (e) {
        status.textContent = T('bad');
      }
    };

    run.onclick = async () => {
      const file = input.files[0];
      if (!file) { status.textContent = T('bad'); return; }
      if ((id === 'sign' && (!signed || !marks.length)) || (id === 'redact' && !marks.length)) { status.textContent = T('need'); return; }
      status.textContent = T('busy');
      try {
        const P = await load();
        if (id === 'sign' || id === 'meta') {
          const out = await P.PDFDocument.load(await file.arrayBuffer());
          if (id === 'meta') {
            if (title.value) out.setTitle(title.value);
            if (author.value) out.setAuthor(author.value);
          } else {
            const mark = marks[0];
            const view = (await (await openDoc(file)).getPage(mark.n)).getViewport({ scale: 1 });
            const page = out.getPages()[mark.n - 1];
            const wrapper = op => out.context.register(out.context.contentStream([op()]));
            page.node.normalize();
            page.node.wrapContentStreams(wrapper(P.pushGraphicsState), wrapper(P.popGraphicsState));
            const width = view.width * 0.3;
            const height = width / 3;
            const [x, y] = view.convertToPdfPoint(mark.x * view.width - width / 2, mark.y * view.height + height / 2);
            page.drawImage(await out.embedPng(pad.toDataURL()), { x: x, y: y, width: width, height: height, rotate: P.degrees(view.rotation) });
          }
          save(await out.save(), 'note88-' + id);
        } else {
          const out = await P.PDFDocument.create();
          if (id === 'text') {
            for (const c of await textPages(file, kit)) await addImage(out, c, 595, 842, 0.92);
          } else {
            const doc = await openDoc(file);
            const images = [];
            for (let n = 1; n <= doc.numPages; n++) {
              const { c, view } = await render(doc, n, id === 'compress' ? 1.4 : 2, kit);
              const scale = view.scale;
              if (id === 'redact') {
                const g = c.getContext('2d');
                g.fillStyle = '#000';
                marks.filter(m => m.n === n).forEach(m => g.fillRect(m.x * c.width, m.y * c.height, m.w * c.width, m.h * c.height));
              }
              if (id === 'toimg') images.push(c.toDataURL('image/jpeg', 0.9).split(',')[1]);
              else await addImage(out, c, view.width / scale, view.height / scale, id === 'compress' ? 0.6 : 0.9);
            }
            if (id === 'toimg') {
              if (images.length === 1) {
                save(Uint8Array.from(atob(images[0]), ch => ch.charCodeAt(0)), 'note88-page', 'jpg', 'image/jpeg');
              } else {
                if (!window.JSZip) await new Promise((resolve, reject) => el('script', document.head, { src: 'js/vendor/jszip.min.js', onload: resolve, onerror: reject }));
                const zip = new window.JSZip();
                images.forEach((data, i) => zip.file('page-' + (i + 1) + '.jpg', data, { base64: true }));
                save(await zip.generateAsync({ type: 'uint8array' }), 'note88-pages', 'zip', 'application/zip');
              }
              status.textContent = T('done');
              return;
            }
          }
          const bytes = await out.save();
          if (id === 'compress' && bytes.length >= file.size) { status.textContent = T('small'); return; }
          save(bytes, 'note88-' + id);
        }
        status.textContent = T('done');
      } catch (e) {
        status.textContent = T('bad');
      }
    };
  }

  return { strings: strings, ids: ['sign', 'redact', 'compress', 'toimg', 'text', 'meta'], form: form };
})();
