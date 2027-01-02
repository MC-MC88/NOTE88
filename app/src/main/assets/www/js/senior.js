(function () {
  'use strict';
  const core = window.N88Core;
  const I = window.I18N;
  const T = I.t;
  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const make = (tag, parent, props) => parent.appendChild(Object.assign(document.createElement(tag), props || {}));

  const menu = $('#seniorMenu');
  const list = $('#seniorList');

  function close() {
    menu.hidden = true;
    list.hidden = true;
  }

  function open(screen) {
    close();
    screen.hidden = false;
    screen.querySelector('.senior-body').scrollTop = 0;
  }

  function paintMenu() {
    const prefs = core.prefs();
    const limits = core.sizeLimits();
    $$('#seniorMenu [data-screen]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.screen === prefs.theme));
    });
    $('#seniorSmaller').disabled = prefs.size <= limits.min;
    $('#seniorBigger').disabled = prefs.size >= limits.max;
    $('#seniorSample').style.fontSize = prefs.size + 'px';

    const box = $('#seniorLangs');
    box.textContent = '';
    ['ar', 'fr', 'en'].forEach(code => {
      const button = make('button', box, { type: 'button', className: 'senior-big', textContent: I.names[code], lang: code });
      button.setAttribute('aria-pressed', String(I.get() === code));
      button.onclick = () => {
        core.setLang(code);
        paintMenu();
      };
    });
  }

  function paintCards() {
    const box = $('#seniorCards');
    box.textContent = '';
    core.noteCards().forEach(note => {
      const card = make('button', box, { type: 'button', className: 'senior-card' + (note.active ? ' active' : '') });
      make('b', card, { textContent: note.title, dir: 'auto' });
      if (note.preview) make('span', card, { textContent: note.preview, dir: 'auto' });
      make('small', card, { textContent: note.date });
      card.onclick = () => {
        core.openNote(note.id);
        close();
      };
    });
  }

  $$('.senior-screen [data-close]').forEach(button => { button.onclick = close; });
  $('#seniorOn').onclick = () => core.setSenior(true);
  $('#seniorOff').onclick = () => {
    close();
    core.setSenior(false);
  };
  $('#seniorNotes').onclick = () => {
    paintCards();
    open(list);
  };
  $('#seniorNew').onclick = () => {
    core.newNote();
    $('#title').focus();
  };
  $('#seniorPdf').onclick = () => {
    close();
    window.N88Reader.pick();
  };
  $('#seniorSmaller').onclick = () => {
    core.stepSize(-1);
    paintMenu();
  };
  $('#seniorBigger').onclick = () => {
    core.stepSize(1);
    paintMenu();
  };
  $$('#seniorMenu [data-screen]').forEach(button => {
    button.onclick = () => {
      core.setTheme(button.dataset.screen);
      paintMenu();
    };
  });
  $('#seniorDelete').onclick = async () => {
    if (await core.deleteNote()) close();
  };

  const done = $('#seniorDone');
  done.addEventListener('pointerdown', event => event.preventDefault());
  done.addEventListener('mousedown', event => event.preventDefault());
  done.onclick = () => {
    if (document.activeElement) document.activeElement.blur();
  };

  window.N88Senior = {
    openMenu: () => {
      paintMenu();
      open(menu);
    },
    close: close
  };
})();
