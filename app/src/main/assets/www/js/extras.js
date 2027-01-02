window.N88X = (function () {
  'use strict';
  const L = () => Math.max(0, ['en', 'fr', 'ar'].indexOf(document.documentElement.lang));
  const S = {
    head: ['Templates', 'Modèles', 'قوالب جاهزة'],
    wm: ['Watermark (optional)', 'Filigrane (facultatif)', 'علامة مائية (اختياري)'],
    sg: ['Signature (optional): draw it, then tap the page to place it', 'Signature (facultative) : dessinez puis touchez la page', 'التوقيع (اختياري): ارسمه ثم المس الصفحة لتحديد مكانه'],
    clr: ['Clear signature', 'Effacer la signature', 'مسح التوقيع'],
    ok: ['Export', 'Exporter', 'تصدير'],
    no: ['Cancel', 'Annuler', 'إلغاء']
  };
  const TPL = [
    [['Report', 'Rapport', 'تقرير'], ['Subject:\nDate:\nSummary:\nDetails:\nRecommendations:', 'Objet :\nDate :\nRésumé :\nDétails :\nRecommandations :', 'الموضوع:\nالتاريخ:\nالملخص:\nالتفاصيل:\nالتوصيات:']],
    [['Meeting minutes', 'Compte rendu', 'محضر اجتماع'], ['Date:\nAttendees:\nAgenda:\nDecisions:\nNext actions:', 'Date :\nParticipants :\nOrdre du jour :\nDécisions :\nActions :', 'التاريخ:\nالحاضرون:\nجدول الأعمال:\nالقرارات:\nالمهام القادمة:']],
    [['Formal letter', 'Lettre officielle', 'رسالة رسمية'], ['From:\nTo:\nSubject:\nDear Sir or Madam,\n[Your message]\nYours faithfully,', 'De :\nÀ :\nObjet :\nMadame, Monsieur,\n[Votre message]\nCordialement,', 'من:\nإلى:\nالموضوع:\nتحية طيبة وبعد،\n[نص الرسالة]\nوتفضلوا بقبول فائق الاحترام،']],
    [['Invoice', 'Facture', 'فاتورة'], ['Number:\nDate:\nClient:\nItem | Qty | Price\nTotal:', 'Numéro :\nDate :\nClient :\nArticle | Qté | Prix\nTotal :', 'الرقم:\nالتاريخ:\nالعميل:\nالصنف | الكمية | السعر\nالمجموع:']],
    [['Study plan', 'Plan d’étude', 'خطة دراسة'], ['Goal:\nSubjects:\nWeek 1:\nWeek 2:\nReview:', 'Objectif :\nMatières :\nSemaine 1 :\nSemaine 2 :\nRévision :', 'الهدف:\nالمواد:\nالأسبوع 1:\nالأسبوع 2:\nالمراجعة:']],
    [['CV', 'CV', 'سيرة ذاتية'], ['Name:\nContact:\nProfile:\nExperience:\nEducation:\nSkills:', 'Nom :\nContact :\nProfil :\nExpérience :\nFormation :\nCompétences :', 'الاسم:\nالتواصل:\nنبذة:\nالخبرات:\nالتعليم:\nالمهارات:']],
    [['Shopping list', 'Liste de courses', 'قائمة التسوق'], ['- Bread\n- Milk\n- Fruit\n- Vegetables\nBudget:', '- Pain\n- Lait\n- Fruits\n- Légumes\nBudget :', '- خبز\n- حليب\n- فواكه\n- خضار\nالميزانية:']],
    [['Weekly planner', 'Plan de la semaine', 'مخطط الأسبوع'], ['Monday:\nTuesday:\nWednesday:\nThursday:\nFriday:\nWeekend:', 'Lundi :\nMardi :\nMercredi :\nJeudi :\nVendredi :\nWeek-end :', 'الاثنين:\nالثلاثاء:\nالأربعاء:\nالخميس:\nالجمعة:\nالعطلة:']]
  ];
  const el = (tag, parent, props) => parent.appendChild(Object.assign(document.createElement(tag), props || {}));
  let pad = null;

  function templates() {
    const box = document.getElementById('tplBox');
    const i = L();
    box.firstElementChild.textContent = S.head[i];
    box.lastElementChild.textContent = '';
    TPL.forEach(t => el('button', box.lastElementChild, { type: 'button', className: 'btn', textContent: t[0][i], onclick: () => window.n88.onImport(t[0][i], t[1][i]) }));
  }

  function ask(page, done) {
    const i = L();
    let signed = false;
    let drawing = false;
    let sx = 0.6;
    let sy = 0.78;
    const wrap = el('div', document.body, { className: 'modal-wrap' });
    const box = el('div', wrap, { className: 'modal x' });
    const mark = el('input', box, { placeholder: S.wm[i], maxLength: 40, dir: 'auto' });
    el('small', box, { textContent: S.sg[i] });
    pad = el('canvas', box, { className: 'pad', width: 600, height: 200 });
    const view = el('div', box, { className: 'pg' });
    view.appendChild(page);
    const ghost = el('img', view, { alt: '', hidden: true });
    const pen = pad.getContext('2d');
    pen.lineWidth = 5;
    pen.lineCap = 'round';
    pen.strokeStyle = '#12233d';
    const point = e => {
      const r = pad.getBoundingClientRect();
      return [(e.clientX - r.left) * 600 / r.width, (e.clientY - r.top) * 200 / r.height];
    };
    const place = () => {
      ghost.style.left = sx * 100 + '%';
      ghost.style.top = sy * 100 + '%';
    };
    place();
    pad.onpointerdown = e => {
      drawing = true;
      pad.setPointerCapture(e.pointerId);
      pen.beginPath();
      pen.moveTo(...point(e));
    };
    pad.onpointermove = e => {
      if (!drawing) return;
      pen.lineTo(...point(e));
      pen.stroke();
      signed = true;
    };
    pad.onpointerup = pad.onpointercancel = () => {
      drawing = false;
      if (!signed) return;
      ghost.src = pad.toDataURL();
      ghost.hidden = false;
    };
    view.onclick = e => {
      const r = view.getBoundingClientRect();
      sx = Math.min(0.7, Math.max(0, (e.clientX - r.left) / r.width - 0.15));
      sy = Math.min(0.92, Math.max(0, (e.clientY - r.top) / r.height - 0.035));
      place();
    };
    el('button', box, { type: 'button', className: 'btn', textContent: S.clr[i], onclick: () => {
      pen.clearRect(0, 0, 600, 200);
      signed = false;
      ghost.hidden = true;
    } });
    const row = el('div', box, { className: 'btn-row' });
    el('button', row, { type: 'button', className: 'btn', textContent: S.no[i], onclick: () => wrap.remove() });
    el('button', row, { type: 'button', className: 'btn primary', textContent: S.ok[i], onclick: () => {
      wrap.remove();
      done({ watermark: mark.value.trim(), sign: signed ? pad.toDataURL() : '', sx: sx, sy: sy });
    } });
  }

  function stamp(pages, p) {
    pages.forEach((c, n) => {
      const g = c.getContext('2d');
      g.save();
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (p.sign && n === pages.length - 1) g.drawImage(pad, p.sx * c.width, p.sy * c.height, 0.3 * c.width, 0.1 * c.width);
      if (p.watermark) {
        g.translate(c.width / 2, c.height / 2);
        g.rotate(-Math.PI / 4);
        g.globalAlpha = 0.16;
        g.fillStyle = '#808080';
        g.textAlign = 'center';
        g.font = '700 ' + c.width / 10 + 'px sans-serif';
        g.fillText(p.watermark, 0, 0, c.width);
      }
      g.restore();
    });
    return pages;
  }

  new MutationObserver(templates).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  templates();
  return { ask: ask, stamp: stamp };
})();
