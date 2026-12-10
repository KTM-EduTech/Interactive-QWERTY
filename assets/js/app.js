/* ==========================================================================
   KeySense — QWERTY Keyboard & Shortcut Inspector  ·  v2.0.0
   KTM EduTech · © 2026 Kyd Tantano Masong · MIT Licence
   ========================================================================== */
(function () {
  'use strict';

  const DATA = window.KTM_SHORTCUTS;
  const $ = (id) => document.getElementById(id);
  const MOD_ORDER = ['Ctrl', 'Alt', 'Shift', 'Meta'];
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. Storage (guarded: embeds and private modes can block it)
     ---------------------------------------------------------------------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('keysense:' + k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem('keysense:' + k, JSON.stringify(v)); } catch (_) { /* ignore */ } }
  };

  function detectOs() {
    const p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    return /mac|iphone|ipad|ipod/i.test(p) ? 'mac' : 'win';
  }

  const params = new URLSearchParams(location.search);
  const pick = (name, allowed, fallback) => (allowed.includes(params.get(name)) ? params.get(name) : fallback);

  const state = {
    os: pick('os', ['win', 'mac'], store.get('os', detectOs())),
    layout: pick('layout', ['tkl', 'full'], store.get('layout', 'tkl')),
    theme: pick('theme', ['light', 'dark'], store.get('theme', 'light')),
    sound: params.get('sound') === 'off' ? false : params.get('sound') === 'on' ? true : store.get('sound', true),
    caps: false,
    num: true,
    scroll: false,
    pressed: new Set(),      // physical codes currently held
    latched: new Set(),      // sticky modifier tokens (Ctrl / Alt / Shift / Meta)
    history: [],
    escArmed: false,
    audio: null,
    demoTimers: [],
    lastRender: null
  };

  /* ------------------------------------------------------------------------
     2. Keyboard layout (ANSI). Units: 1u = one standard keycap.
     ---------------------------------------------------------------------- */
  const KEYS = {};          // code -> definition
  const ROW_Y = [0, 1.25, 2.25, 3.25, 4.25, 5.25];
  const NAV_X = 15.25;
  const PAD_X = 18.5;
  const HEIGHT_U = 6.25;

  const MOD_CODES = {
    ControlLeft: 'Ctrl', ControlRight: 'Ctrl', AltLeft: 'Alt', AltRight: 'Alt',
    ShiftLeft: 'Shift', ShiftRight: 'Shift', MetaLeft: 'Meta', MetaRight: 'Meta',
    OSLeft: 'Meta', OSRight: 'Meta'
  };
  const LEFT_MOD_CODE = { Ctrl: 'ControlLeft', Alt: 'AltLeft', Shift: 'ShiftLeft', Meta: 'MetaLeft' };

  function row(y, x, list) {
    let cx = x;
    list.forEach((item) => {
      if (item.gap) { cx += item.gap; return; }
      const w = item.w || 1;
      KEYS[item.code] = Object.assign({ x: cx, y, w, h: item.h || 1 }, item);
      cx += w;
    });
  }
  const L = (letter, extra) => Object.assign({ code: 'Key' + letter.toUpperCase(), letter }, extra || {});
  const S = (code, base, shift) => ({ code, base, shift });

  function buildLayout() {
    Object.keys(KEYS).forEach((k) => delete KEYS[k]);
    const mac = state.os === 'mac';
    row(ROW_Y[0], 0, [
      { code: 'Escape', label: 'Esc', type: 'accent' }, { gap: 1 },
      { code: 'F1', label: 'F1' }, { code: 'F2', label: 'F2' }, { code: 'F3', label: 'F3' }, { code: 'F4', label: 'F4' }, { gap: 0.5 },
      { code: 'F5', label: 'F5', type: 'mod' }, { code: 'F6', label: 'F6', type: 'mod' }, { code: 'F7', label: 'F7', type: 'mod' }, { code: 'F8', label: 'F8', type: 'mod' }, { gap: 0.5 },
      { code: 'F9', label: 'F9' }, { code: 'F10', label: 'F10' }, { code: 'F11', label: 'F11' }, { code: 'F12', label: 'F12' }
    ]);
    row(ROW_Y[1], 0, [
      S('Backquote', '`', '~'), S('Digit1', '1', '!'), S('Digit2', '2', '@'), S('Digit3', '3', '#'), S('Digit4', '4', '$'),
      S('Digit5', '5', '%'), S('Digit6', '6', '^'), S('Digit7', '7', '&'), S('Digit8', '8', '*'), S('Digit9', '9', '('),
      S('Digit0', '0', ')'), S('Minus', '-', '_'), S('Equal', '=', '+'),
      { code: 'Backspace', label: mac ? 'delete' : 'Backspace', sub: '⌫', type: 'mod', w: 2 }
    ]);
    row(ROW_Y[2], 0, [
      { code: 'Tab', label: 'Tab', sub: '⇥', type: 'mod', w: 1.5 },
      ...'qwertyuiop'.split('').map((c) => L(c)),
      S('BracketLeft', '[', '{'), S('BracketRight', ']', '}'),
      Object.assign(S('Backslash', '\\', '|'), { w: 1.5 })
    ]);
    row(ROW_Y[3], 0, [
      { code: 'CapsLock', label: mac ? 'caps lock' : 'Caps Lock', sub: '⇪', type: 'mod', w: 1.75 },
      L('a'), L('s'), L('d'), L('f', { homing: true }), L('g'), L('h'), L('j', { homing: true }), L('k'), L('l'),
      S('Semicolon', ';', ':'), S('Quote', "'", '"'),
      { code: 'Enter', label: mac ? 'return' : 'Enter', sub: '↵', type: 'accent', w: 2.25 }
    ]);
    row(ROW_Y[4], 0, [
      { code: 'ShiftLeft', label: mac ? 'shift' : 'Shift', sub: '⇧', type: 'mod', mod: 'Shift', w: 2.25 },
      ...'zxcvbnm'.split('').map((c) => L(c)),
      S('Comma', ',', '<'), S('Period', '.', '>'), S('Slash', '/', '?'),
      { code: 'ShiftRight', label: mac ? 'shift' : 'Shift', sub: '⇧', type: 'mod', mod: 'Shift', w: 2.75 }
    ]);
    const ctrl = (side) => ({ code: 'Control' + side, label: mac ? 'control' : 'Ctrl', sub: mac ? '⌃' : '', type: 'mod', mod: 'Ctrl', w: 1.25 });
    const alt = (side) => ({ code: 'Alt' + side, label: mac ? 'option' : 'Alt', sub: mac ? '⌥' : '', type: 'mod', mod: 'Alt', w: 1.25 });
    const meta = (side) => ({ code: 'Meta' + side, label: mac ? 'command' : 'Win', sub: mac ? '⌘' : '⊞', type: 'mod', mod: 'Meta', w: 1.25 });
    const space = { code: 'Space', label: '', type: 'space', w: 6.25 };
    const menu = { code: 'ContextMenu', label: 'Menu', sub: '☰', type: 'mod', w: 1.25 };
    row(ROW_Y[5], 0, mac
      ? [ctrl('Left'), alt('Left'), meta('Left'), space, meta('Right'), alt('Right'), menu, ctrl('Right')]
      : [ctrl('Left'), meta('Left'), alt('Left'), space, alt('Right'), meta('Right'), menu, ctrl('Right')]);

    // Navigation cluster
    row(ROW_Y[0], NAV_X, [{ code: 'PrintScreen', label: 'PrtSc', type: 'mod' }, { code: 'ScrollLock', label: 'ScrLk', type: 'mod' }, { code: 'Pause', label: 'Pause', type: 'mod' }]);
    row(ROW_Y[1], NAV_X, [{ code: 'Insert', label: 'Ins', type: 'mod' }, { code: 'Home', label: 'Home', type: 'mod' }, { code: 'PageUp', label: 'PgUp', type: 'mod' }]);
    row(ROW_Y[2], NAV_X, [{ code: 'Delete', label: 'Del', sub: mac ? '⌦' : '', type: 'mod' }, { code: 'End', label: 'End', type: 'mod' }, { code: 'PageDown', label: 'PgDn', type: 'mod' }]);
    row(ROW_Y[4], NAV_X + 1, [{ code: 'ArrowUp', label: '↑', type: 'mod' }]);
    row(ROW_Y[5], NAV_X, [{ code: 'ArrowLeft', label: '←', type: 'mod' }, { code: 'ArrowDown', label: '↓', type: 'mod' }, { code: 'ArrowRight', label: '→', type: 'mod' }]);

    if (state.layout === 'full') {
      row(ROW_Y[1], PAD_X, [
        { code: 'NumLock', label: mac ? 'clear' : 'Num', type: 'mod' }, { code: 'NumpadDivide', label: '/', type: 'mod' },
        { code: 'NumpadMultiply', label: '*', type: 'mod' }, { code: 'NumpadSubtract', label: '−', type: 'mod' }
      ]);
      row(ROW_Y[2], PAD_X, [{ code: 'Numpad7', label: '7', sub: 'Home' }, { code: 'Numpad8', label: '8', sub: '↑' }, { code: 'Numpad9', label: '9', sub: 'PgUp' }, { code: 'NumpadAdd', label: '+', type: 'mod', h: 2 }]);
      row(ROW_Y[3], PAD_X, [{ code: 'Numpad4', label: '4', sub: '←' }, { code: 'Numpad5', label: '5', homing: true }, { code: 'Numpad6', label: '6', sub: '→' }]);
      row(ROW_Y[4], PAD_X, [{ code: 'Numpad1', label: '1', sub: 'End' }, { code: 'Numpad2', label: '2', sub: '↓' }, { code: 'Numpad3', label: '3', sub: 'PgDn' }, { code: 'NumpadEnter', label: mac ? 'enter' : 'Enter', type: 'accent', h: 2 }]);
      row(ROW_Y[5], PAD_X, [{ code: 'Numpad0', label: '0', sub: 'Ins', w: 2 }, { code: 'NumpadDecimal', label: '.', sub: 'Del' }]);
    }
  }

  const NUMPAD_NAV = { Numpad7: 'Home', Numpad8: 'ArrowUp', Numpad9: 'PageUp', Numpad4: 'ArrowLeft', Numpad6: 'ArrowRight', Numpad1: 'End', Numpad2: 'ArrowDown', Numpad3: 'PageDown', Numpad0: 'Insert', NumpadDecimal: 'Delete' };
  const NUMPAD_ALIAS = { NumpadAdd: '=', NumpadSubtract: '-', NumpadDivide: '/', NumpadMultiply: '*', NumpadDecimal: '.', NumpadEnter: 'Enter' };

  const KEYCODES = (() => {
    const t = { Backspace: 8, Tab: 9, Enter: 13, NumpadEnter: 13, ShiftLeft: 16, ShiftRight: 16, ControlLeft: 17, ControlRight: 17, AltLeft: 18, AltRight: 18, Pause: 19, CapsLock: 20, Escape: 27, Space: 32, PageUp: 33, PageDown: 34, End: 35, Home: 36, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, PrintScreen: 44, Insert: 45, Delete: 46, MetaLeft: 91, MetaRight: 92, ContextMenu: 93, NumpadMultiply: 106, NumpadAdd: 107, NumpadSubtract: 109, NumpadDecimal: 110, NumpadDivide: 111, NumLock: 144, ScrollLock: 145, Semicolon: 186, Equal: 187, Comma: 188, Minus: 189, Period: 190, Slash: 191, Backquote: 192, BracketLeft: 219, Backslash: 220, BracketRight: 221, Quote: 222 };
    for (let i = 0; i < 10; i++) { t['Digit' + i] = 48 + i; t['Numpad' + i] = 96 + i; }
    for (let i = 0; i < 26; i++) t['Key' + String.fromCharCode(65 + i)] = 65 + i;
    for (let i = 1; i <= 12; i++) t['F' + i] = 111 + i;
    return t;
  })();

  /* ------------------------------------------------------------------------
     3. Shortcut dictionaries
     ---------------------------------------------------------------------- */
  function normCombo(str) {
    const parts = str.split('+');
    const main = parts.pop();
    const mods = MOD_ORDER.filter((m) => parts.includes(m));
    return [...mods, main].join('+');
  }
  function splitCombo(str) {
    const parts = str.split('+');
    const main = parts.pop();
    return { mods: MOD_ORDER.filter((m) => parts.includes(m)), main };
  }
  const DICT = { win: new Map(), mac: new Map() };
  const DUPLICATES = [];
  ['win', 'mac'].forEach((os) => {
    DATA[os].forEach((entry) => {
      const key = normCombo(entry.combo);
      if (DICT[os].has(key)) DUPLICATES.push(os + ':' + key);
      DICT[os].set(key, Object.assign({}, entry, { combo: key, pairCombo: entry.pairCombo ? normCombo(entry.pairCombo) : null }));
    });
  });

  // Reverse lookup: main-key token -> physical code
  function codeForToken(token) {
    if (/^[A-Z]$/.test(token)) return 'Key' + token;
    if (/^[0-9]$/.test(token)) return 'Digit' + token;
    const sym = { '`': 'Backquote', '-': 'Minus', '=': 'Equal', '[': 'BracketLeft', ']': 'BracketRight', '\\': 'Backslash', ';': 'Semicolon', "'": 'Quote', ',': 'Comma', '.': 'Period', '/': 'Slash' };
    return sym[token] || token;
  }

  function mainToken(code) {
    const def = KEYS[code];
    if (def && def.letter) return def.letter.toUpperCase();
    if (def && def.base !== undefined) return def.base;
    if (/^Numpad[0-9]$/.test(code)) return code.slice(6);
    if (NUMPAD_ALIAS[code]) return NUMPAD_ALIAS[code];
    return code;
  }

  /* ------------------------------------------------------------------------
     4. Display helpers
     ---------------------------------------------------------------------- */
  const MOD_LABEL = {
    win: { Ctrl: 'Ctrl', Alt: 'Alt', Shift: 'Shift', Meta: '⊞ Win' },
    mac: { Ctrl: '⌃ Control', Alt: '⌥ Option', Shift: '⇧ Shift', Meta: '⌘ Cmd' }
  };
  const KEY_LABEL = {
    ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Escape: 'Esc', Delete: 'Del', PageUp: 'PgUp', PageDown: 'PgDn',
    PrintScreen: 'PrtSc', Space: 'Space', Insert: 'Ins', ScrollLock: 'ScrLk', ContextMenu: 'Menu', CapsLock: 'Caps Lock', NumLock: 'Num Lock'
  };
  function modLabel(m, os) { return MOD_LABEL[os || state.os][m]; }
  function tokenLabel(token, os) {
    os = os || state.os;
    if (token === 'Backspace') return os === 'mac' ? 'Delete ⌫' : 'Backspace';
    if (token === 'Enter') return os === 'mac' ? 'Return' : 'Enter';
    if (token === 'Delete' && os === 'mac') return 'Fwd Del ⌦';
    return KEY_LABEL[token] || token;
  }
  function codeLabel(code) {
    if (/^Numpad/.test(code)) {
      const def = KEYS[code];
      return 'Num ' + (def ? def.label : code.slice(6));
    }
    if (MOD_CODES[code]) return modLabel(MOD_CODES[code]);
    return tokenLabel(mainToken(code));
  }
  function comboTokens(combo, os) {
    const { mods, main } = splitCombo(combo);
    return [...mods.map((m) => ({ text: modLabel(m, os), mod: true })), { text: tokenLabel(main, os), mod: false }];
  }
  function comboText(combo, os) { return comboTokens(combo, os).map((t) => t.text).join(' + '); }
  const OS_NAME = { win: 'Windows', mac: 'macOS' };

  const SYMBOL_NAMES = {
    '!': 'exclamation mark', '@': 'at sign', '#': 'hash', '$': 'dollar sign', '%': 'percent sign', '^': 'caret', '&': 'ampersand',
    '*': 'asterisk', '(': 'opening bracket', ')': 'closing bracket', '-': 'hyphen / minus', '_': 'underscore', '=': 'equals sign',
    '+': 'plus sign', '[': 'opening square bracket', ']': 'closing square bracket', '{': 'opening curly brace', '}': 'closing curly brace',
    '\\': 'backslash', '|': 'vertical bar (pipe)', ';': 'semicolon', ':': 'colon', "'": 'apostrophe', '"': 'quotation mark',
    ',': 'comma', '<': 'less-than sign', '.': 'full stop', '>': 'greater-than sign', '/': 'forward slash', '?': 'question mark',
    '`': 'backtick (grave accent)', '~': 'tilde'
  };

  const MOD_INFO = {
    win: {
      Ctrl: ['Ctrl (Control)', 'Ctrl starts most Windows shortcuts, such as Ctrl + C to copy and Ctrl + Z to undo.'],
      Alt: ['Alt', 'Alt works with Tab and F4 for window shortcuts, and shows menu key tips in many apps. On many non-US layouts the right Alt is AltGr, for extra characters.'],
      Shift: ['Shift', 'Hold Shift for capital letters and the top symbol on number and punctuation keys. It also extends selections with the arrow keys.'],
      Meta: ['⊞ Windows key', 'On its own it opens the Start menu. With other keys it runs Windows system shortcuts, such as ⊞ + E for File Explorer.']
    },
    mac: {
      Ctrl: ['⌃ Control', 'On a Mac, Control is used less than ⌘ Command. It switches tabs (⌃ Tab) and desktops, and Control-click is a right-click.'],
      Alt: ['⌥ Option', 'Option types special characters (on a US layout, ⌥ + 2 gives ™) and moves by whole words with the arrow keys.'],
      Shift: ['⇧ Shift', 'Hold Shift for capital letters and the top symbol on number and punctuation keys. It also extends selections with the arrow keys.'],
      Meta: ['⌘ Command', 'Command starts most Mac shortcuts, such as ⌘ C to copy and ⌘ Z to undo.']
    }
  };

  /* ------------------------------------------------------------------------
     5. Rendering the keyboard
     ---------------------------------------------------------------------- */
  const plate = $('kbPlate');
  const stage = $('keyboardStage');
  const stageScroll = $('stageScroll');

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function renderKeyboard() {
    buildLayout();
    plate.textContent = '';
    Object.values(KEYS).forEach((def) => {
      const b = el('button', 'key');
      b.type = 'button';
      b.tabIndex = -1;
      b.dataset.code = def.code;
      ['x', 'y', 'w', 'h'].forEach((p) => b.style.setProperty('--' + p, def[p]));
      if (def.type === 'mod') b.classList.add('mod');
      if (def.type === 'accent') b.classList.add('accent');
      let aria;
      if (def.letter) {
        b.classList.add('letter', 'center');
        b.appendChild(el('span', 'k-main k-letter', def.letter));
        aria = def.letter.toUpperCase();
      } else if (def.base !== undefined) {
        b.appendChild(el('span', 'k-shift', def.shift));
        b.appendChild(el('span', 'k-base', def.base));
        aria = def.base + ' and ' + def.shift;
      } else {
        if (def.label && def.label.length === 1) b.classList.add('center', 'big');
        if (def.label) b.appendChild(el('span', 'k-main', def.label));
        if (def.label && ((def.label.length > 3 && def.w <= 1) || (def.label.length > 5 && def.w <= 1.25))) b.classList.add('small-label');
        if (def.sub) b.appendChild(el('span', 'k-sub', def.sub));
        aria = def.code === 'Space' ? 'Space bar' : codeLabel(def.code);
      }
      if (def.homing) b.appendChild(el('span', 'homing'));
      if (def.mod) b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', aria);
      b.addEventListener('pointerdown', onKeyPointer);
      b.addEventListener('click', (e) => { if (e.detail === 0) onKeyPointer(e); }); // keyboard-free assistive "click"
      plate.appendChild(b);
    });
    fitKeyboard();
    refreshKeyStates();
  }

  function fitKeyboard() {
    const units = state.layout === 'full' ? PAD_X + 4 : NAV_X + 3;
    const cs = getComputedStyle(stage);
    const pad = parseFloat(cs.getPropertyValue('--kb-pad')) || 14;
    const gap = parseFloat(cs.getPropertyValue('--kb-gap')) || 5;
    const avail = stageScroll.clientWidth - pad * 2 - gap - 4;
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const minU = coarse ? 34 : 28;
    let u = Math.floor((avail / units) * 100) / 100;
    u = Math.min(60, u);
    const tooSmall = u < minU;
    if (tooSmall) u = minU;
    stage.style.setProperty('--u', u + 'px');
    plate.style.setProperty('width', (units * u + gap) + 'px');
    plate.style.setProperty('height', (HEIGHT_U * u + gap) + 'px');
    $('scrollHint').hidden = !tooSmall;
  }

  function keyEl(code) { return plate.querySelector('.key[data-code="' + code + '"]'); }
  function setActive(code, on) { const k = keyEl(code); if (k) k.classList.toggle('active', on); }

  function shiftOn() { return state.pressed.has('ShiftLeft') || state.pressed.has('ShiftRight') || state.latched.has('Shift'); }

  function refreshKeyStates() {
    const shift = shiftOn();
    const upper = shift !== state.caps;
    stage.classList.toggle('shift-on', shift);
    plate.querySelectorAll('.k-letter').forEach((s) => {
      const def = KEYS[s.parentNode.dataset.code];
      s.textContent = upper ? def.letter.toUpperCase() : def.letter;
    });
    plate.querySelectorAll('.key').forEach((k) => {
      const def = KEYS[k.dataset.code];
      if (!def || !def.mod) return;
      const on = state.latched.has(def.mod);
      k.classList.toggle('latched', on);
      k.setAttribute('aria-pressed', String(on || state.pressed.has(def.code)));
    });
    $('ledCaps').classList.toggle('is-on', state.caps);
    $('ledNum').classList.toggle('is-on', state.num);
    $('ledScroll').classList.toggle('is-on', state.scroll);
  }

  /* ------------------------------------------------------------------------
     6. Sound (Web Audio, created after the first gesture)
     ---------------------------------------------------------------------- */
  function click(down, big) {
    if (!state.sound) return;
    try {
      if (!state.audio) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        state.audio = new AC();
      }
      const ctx = state.audio;
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const freq = (big ? 135 : down ? 190 : 240) + (Math.random() - 0.5) * 40;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.032);
      gain.gain.setValueAtTime(down ? 0.12 : 0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.04);
    } catch (_) { /* audio blocked: stay silent */ }
  }
  const isBig = (code) => code === 'Space' || code === 'Enter' || code === 'Backspace' || code === 'NumpadEnter';

  /* ------------------------------------------------------------------------
     7. Analysis: what does this key / combination do?
     ---------------------------------------------------------------------- */
  function analyse(code, mods, ctx) {
    ctx = ctx || {};
    const os = state.os;
    const other = os === 'win' ? 'mac' : 'win';
    const def = KEYS[code];
    const modToken = MOD_CODES[code];
    const res = { code, mods, kind: 'unknown', title: '', desc: '', hint: '', badges: [], combo: '', history: true };

    // ----- Modifier on its own
    if (modToken) {
      const all = MOD_ORDER.filter((m) => m === modToken || mods.includes(m));
      res.kind = 'modifier';
      res.tokens = all.map((m) => ({ text: modLabel(m), mod: true }));
      res.combo = all.join('+');
      if (all.length > 1) {
        res.title = all.map((m) => modLabel(m)).join(' + ') + ' held';
        res.desc = 'Now press another key to complete the combination.';
      } else {
        res.title = MOD_INFO[os][modToken][0];
        res.desc = MOD_INFO[os][modToken][1];
      }
      if (state.latched.has(modToken)) {
        res.badges.push(['Latched', 'gold']);
        res.desc += ' It’s latched: tap another key to use it, or tap it again to release it.';
      }
      res.badges.unshift(['Modifier']);
      res.history = false;
      return res;
    }

    // Numpad with Num Lock off acts as navigation keys
    let meaningCode = code;
    if (NUMPAD_NAV[code] && !state.num) meaningCode = NUMPAD_NAV[code];
    const token = mainToken(meaningCode);
    const combo = [...mods, token].join('+');
    res.combo = combo;
    res.tokens = [...mods.map((m) => ({ text: modLabel(m), mod: true })), { text: codeLabel(code), mod: false }];

    const match = DICT[os].get(combo);
    const otherMatch = DICT[other].get(combo);

    if (match) {
      res.kind = 'shortcut';
      res.title = match.title;
      res.desc = match.desc;
      res.badges.push(['Shortcut', 'gold'], [match.cat]);
      if (match.osLevel) res.badges.push(['OS-level', 'warn']);
      if (match.classroom) res.badges.push(['Classroom']);
      if (match.pairCombo && DICT[other].has(match.pairCombo)) {
        res.hint = '<strong>On ' + OS_NAME[other] + ':</strong> ' + esc(comboText(match.pairCombo, other)) + ' does the same.';
      } else if (otherMatch) {
        res.hint = '<strong>On ' + OS_NAME[other] + ',</strong> the same keys mean “' + esc(otherMatch.title) + '”.';
      }
      if (match.osLevel) res.hint = (res.hint ? res.hint + ' ' : '') + 'Your operating system usually handles this one, so a web page may not see it.';
      return res;
    }

    const onlyShift = mods.length === 0 || (mods.length === 1 && mods[0] === 'Shift');
    const single = DATA.SINGLE[meaningCode];

    if (onlyShift && def && def.letter) {
      const upper = mods.includes('Shift') !== state.caps;
      const ch = upper ? def.letter.toUpperCase() : def.letter;
      res.kind = 'character';
      res.title = (upper ? 'Capital ' : 'Lowercase ') + '“' + ch + '”';
      res.desc = upper
        ? (state.caps ? 'Typed with Caps Lock on.' : 'Typed while holding Shift.')
        : (state.caps ? 'Caps Lock is on, so Shift gives a lowercase letter.' : 'A standard lowercase letter.');
      res.badges.push(['Character']);
      res.histLabel = ch;
      return res;
    }
    if (onlyShift && def && def.base !== undefined) {
      const shifted = mods.includes('Shift');
      const ch = shifted ? def.shift : def.base;
      const isDigit = /^[0-9]$/.test(ch);
      res.kind = 'character';
      res.title = isDigit ? 'Digit “' + ch + '”' : '“' + ch + '” · ' + SYMBOL_NAMES[ch];
      res.desc = shifted
        ? 'The top symbol on the ' + def.base + ' key, typed while holding Shift.'
        : 'The main character on this key. Hold Shift for “' + def.shift + '” (' + SYMBOL_NAMES[def.shift] + ').';
      res.badges.push([isDigit ? 'Digit' : 'Symbol']);
      res.histLabel = ch;
      return res;
    }
    if (onlyShift && /^Numpad/.test(code) && !NUMPAD_NAV[meaningCode] && meaningCode === code) {
      const ch = /^Numpad[0-9]$/.test(code) ? code.slice(6) : (KEYS[code] ? KEYS[code].label : code);
      res.kind = 'character';
      res.title = code === 'NumpadEnter' ? 'Number-pad Enter' : 'Number pad “' + ch + '”';
      res.desc = code === 'NumpadEnter' ? 'Works like Enter. It has its own code, NumpadEnter, so apps can tell them apart.' : 'Types ' + ch + '. Num Lock decides whether these keys type digits or move the cursor.';
      res.badges.push(['Number pad']);
      res.histLabel = ch;
      return res;
    }
    if (single && mods.length === 0) {
      const t = os === 'mac' && single[2] ? single[2] : single[0];
      const d = os === 'mac' && single[3] ? single[3] : single[1];
      res.kind = 'function';
      res.title = t;
      res.desc = d;
      if (meaningCode !== code) res.desc = 'Num Lock is off, so this number-pad key acts as ' + tokenLabel(meaningCode) + '. ' + d;
      if (code === 'CapsLock') res.desc += state.caps ? ' It’s now ON.' : ' It’s now off.';
      if (code === 'NumLock') res.desc += state.num ? ' It’s now ON.' : ' It’s now off.';
      if (code === 'ScrollLock') res.desc += state.scroll ? ' It’s now ON.' : ' It’s now off.';
      res.badges.push([/^F\d+$/.test(code) ? 'Function key' : 'Key']);
      return res;
    }
    if (single && onlyShift) {
      res.kind = 'function';
      res.title = 'Shift + ' + (os === 'mac' && single[2] ? single[2] : single[0]);
      res.desc = 'No common shortcut uses this combination. On its own, the key: ' + (os === 'mac' && single[3] ? single[3] : single[1]).replace(/^./, (c) => c.toLowerCase());
      res.badges.push(['Key']);
      return res;
    }

    if (!def && !NUMPAD_NAV[code] && !/^Numpad/.test(code)) {
      res.kind = 'unknown';
      res.title = 'Key “' + (ctx.key && ctx.key !== 'Unidentified' ? ctx.key : code) + '”';
      res.desc = 'This key isn’t on the US (ANSI) layout shown here. Its physical code is ' + code + '.';
      res.badges.push(['Extra key']);
      return res;
    }

    // Unmapped combination
    res.kind = 'unmapped';
    res.title = 'No common shortcut';
    res.desc = comboText(combo) + ' isn’t a standard ' + OS_NAME[os] + ' shortcut. Individual apps can still assign their own actions to it.';
    if (os === 'mac' && mods.length && mods.every((m) => m === 'Alt' || m === 'Shift') && ctx.key && ctx.key.length === 1) {
      res.title = 'Special character “' + ctx.key + '”';
      res.desc = 'On a Mac, Option (with or without Shift) types extra characters and accents.';
      res.kind = 'character';
    }
    const hints = [];
    if (ctx.altGraph) hints.push('<strong>AltGr:</strong> on Windows the right Alt key on many layouts reports Ctrl + Alt, to type extra characters.');
    // Common habit: using Ctrl on a Mac, or the Windows key instead of Ctrl
    const swapped = mods.map((m) => (m === 'Ctrl' ? 'Meta' : m === 'Meta' ? 'Ctrl' : m));
    const swapCombo = [...MOD_ORDER.filter((m) => swapped.includes(m)), token].join('+');
    const sw = DICT[os].get(swapCombo);
    if (!ctx.altGraph && sw && swapCombo !== combo) hints.push('<strong>Did you mean</strong> ' + esc(comboText(swapCombo)) + '? On ' + OS_NAME[os] + ' that’s “' + esc(sw.title) + '”.');
    if (otherMatch) hints.push('<strong>On ' + OS_NAME[other] + ',</strong> the same keys mean “' + esc(otherMatch.title) + '”.');
    res.hint = hints.join(' ');
    res.badges.push(['Combination']);
    return res;
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ------------------------------------------------------------------------
     8. Readout, telemetry, history
     ---------------------------------------------------------------------- */
  function showReadout(res) {
    state.lastRender = res;
    const comboEl = $('comboDisplay');
    comboEl.textContent = '';
    res.tokens.forEach((t, i) => {
      if (i) comboEl.appendChild(el('span', 'plus', '+'));
      const k = el('kbd', t.mod ? 'is-mod' : '', t.text);
      comboEl.appendChild(k);
    });
    $('readoutCard').dataset.kind = res.kind;
    $('readoutTitle').textContent = res.title;
    $('readoutDesc').textContent = res.desc;
    const hint = $('readoutHint');
    hint.hidden = !res.hint;
    hint.innerHTML = res.hint || '';
    const badges = $('readoutBadges');
    badges.textContent = '';
    res.badges.forEach(([label, tone]) => badges.appendChild(el('span', 'badge' + (tone ? ' badge-' + tone : ''), label)));
    $('srAnnounce').textContent = res.tokens.map((t) => t.text).join(' plus ') + ': ' + res.title + '. ' + res.desc;
  }

  const LOCATIONS = ['0 · Standard', '1 · Left', '2 · Right', '3 · Numpad'];
  function locationFor(code) {
    if (/Left$/.test(code) && MOD_CODES[code]) return 1;
    if (/Right$/.test(code) && MOD_CODES[code]) return 2;
    if (/^Numpad/.test(code)) return 3;
    return 0;
  }
  function showTelemetry(t) {
    $('tKey').textContent = t.key === ' ' ? '" " (space)' : (t.key || '—');
    $('tCode').textContent = t.code || '—';
    $('tKeyCode').textContent = t.keyCode != null ? String(t.keyCode) + (t.virtual ? ' (virtual)' : '') : '—';
    $('tLocation').textContent = t.location != null ? LOCATIONS[t.location] || String(t.location) : '—';
    $('tMods').textContent = t.mods && t.mods.length ? t.mods.join(' · ') : 'None';
    $('tRepeat').textContent = t.repeat ? 'true (held)' : 'false';
    $('tSource').textContent = t.source || '—';
  }

  function virtualKey(code, mods) {
    const def = KEYS[code];
    const shift = mods.includes('Shift');
    if (def && def.letter) return (shift !== state.caps) ? def.letter.toUpperCase() : def.letter;
    if (def && def.base !== undefined) return shift ? def.shift : def.base;
    if (code === 'Space') return ' ';
    if (MOD_CODES[code]) return { Ctrl: 'Control', Alt: 'Alt', Shift: 'Shift', Meta: 'Meta' }[MOD_CODES[code]];
    if (/^Numpad[0-9]$/.test(code)) return state.num ? code.slice(6) : NUMPAD_NAV[code] || code;
    const map = { NumpadAdd: '+', NumpadSubtract: '-', NumpadMultiply: '*', NumpadDivide: '/', NumpadDecimal: state.num ? '.' : 'Delete', NumpadEnter: 'Enter', NumLock: 'NumLock' };
    return map[code] || code;
  }

  function addHistory(res) {
    if (!res.history) return;
    const label = res.tokens.map((t) => t.text).join(' + ');
    const action = res.kind === 'character' && res.histLabel ? 'Typed “' + res.histLabel + '”' : res.title;
    const top = state.history[0];
    if (top && top.label === label && top.action === action) return;
    state.history.unshift({ label, action, code: res.code, mods: res.mods.slice(), os: state.os });
    if (state.history.length > 12) state.history.length = 12;
    renderHistory();
  }

  function renderHistory() {
    const list = $('historyList');
    list.textContent = '';
    state.history.forEach((h, i) => {
      const li = el('li');
      const b = el('button', 'history-item' + (i === 0 ? ' is-latest' : ''));
      b.type = 'button';
      b.appendChild(el('span', 'h-combo', h.label));
      b.appendChild(el('span', 'h-action', h.action));
      b.setAttribute('aria-label', h.label + ': ' + h.action + '. Show again.');
      b.addEventListener('click', () => {
        if (h.os !== state.os) setOs(h.os);
        play(h.mods, h.code, 'History', false);
      });
      li.appendChild(b);
      list.appendChild(li);
    });
    $('historyEmpty').hidden = state.history.length > 0;
  }

  /* ------------------------------------------------------------------------
     9. Input: physical keyboard
     ---------------------------------------------------------------------- */
  const CAPTURE = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', 'Backspace',
    'F1', 'F3', 'F5', 'F6', 'F7', 'F10', 'ContextMenu', 'AltLeft', 'AltRight', 'Slash', 'Quote']);

  function passThrough(e) {
    // Let developers reach DevTools, and keep full-screen available for projecting.
    if (e.code === 'F12' || e.code === 'F11') return true;
    if (e.ctrlKey && e.shiftKey && ['KeyI', 'KeyJ', 'KeyC'].includes(e.code)) return true;
    if (e.metaKey && e.altKey && ['KeyI', 'KeyJ', 'KeyC'].includes(e.code)) return true;
    return false;
  }
  function inTypingContext(t) {
    return !!(t && t.nodeType === 1 && t.closest && t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], dialog[open]'));
  }

  function physicalMods(e) {
    const mods = [];
    if (e.ctrlKey || state.latched.has('Ctrl')) mods.push('Ctrl');
    if (e.altKey || state.latched.has('Alt')) mods.push('Alt');
    if (e.shiftKey || state.latched.has('Shift')) mods.push('Shift');
    if (e.metaKey || state.latched.has('Meta')) mods.push('Meta');
    return mods;
  }
  function eventModList(e) {
    const out = [];
    ['Control', 'Alt', 'AltGraph', 'Shift', 'Meta', 'CapsLock', 'NumLock'].forEach((m) => {
      try { if (e.getModifierState && e.getModifierState(m)) out.push(m); } catch (_) { /* ignore */ }
    });
    state.latched.forEach((m) => out.push(m + ' (latched)'));
    return out;
  }
  function syncLocks(e) {
    if (typeof e.getModifierState !== 'function') return;
    state.caps = e.getModifierState('CapsLock');
    if (state.os !== 'mac') {
      state.num = e.getModifierState('NumLock');
      state.scroll = e.getModifierState('ScrollLock');
    }
  }

  function onKeyDown(e) {
    if (inTypingContext(e.target)) return;
    const target = e.target && e.target.nodeType === 1 ? e.target : document.body;
    const onStage = stage.contains(target);
    const onControl = !onStage && target.closest('button, a, summary, [role="button"]');

    let prevent;
    if (e.code === 'Tab' && state.escArmed) {
      prevent = false;
    } else if (onStage) {
      prevent = !passThrough(e);
    } else if (onControl) {
      prevent = (e.ctrlKey || e.metaKey) && !passThrough(e);
    } else {
      prevent = e.code !== 'Tab' && (CAPTURE.has(e.code) || e.ctrlKey || e.metaKey || e.altKey) && !passThrough(e);
    }
    if (prevent) e.preventDefault();

    if (e.code === 'Escape' && !e.ctrlKey && !e.metaKey && !e.altKey) state.escArmed = true;
    else if (!MOD_CODES[e.code]) state.escArmed = false;

    syncLocks(e);
    const code = e.code || e.key;
    const telemetry = { key: e.key, code, keyCode: e.keyCode || e.which, location: e.location, repeat: e.repeat, source: 'Physical', mods: eventModList(e) };

    if (e.repeat || state.pressed.has(code)) {
      showTelemetry(Object.assign(telemetry, { repeat: true }));
      return;
    }
    cancelDemo();
    state.pressed.add(code);
    setActive(code, true);
    click(true, isBig(code));

    const mods = physicalMods(e).filter((m) => m !== MOD_CODES[code]);
    const res = analyse(code, mods, { key: e.key, altGraph: e.getModifierState && e.getModifierState('AltGraph') });
    showReadout(res);
    showTelemetry(telemetry);
    addHistory(res);
    if (!MOD_CODES[code] && state.latched.size) state.latched.clear();
    refreshKeyStates();
  }

  function releaseAll(exceptMods) {
    state.pressed.forEach((c) => {
      if (exceptMods && MOD_CODES[c]) return;
      setActive(c, false);
      state.pressed.delete(c);
    });
  }

  function onKeyUp(e) {
    if (inTypingContext(e.target)) return;
    syncLocks(e);
    const code = e.code || e.key;
    // Windows sends PrintScreen on key-up only.
    if (code === 'PrintScreen' && !state.pressed.has(code)) {
      const res = analyse(code, physicalMods(e), { key: e.key });
      showReadout(res);
      showTelemetry({ key: e.key, code, keyCode: e.keyCode, location: e.location, repeat: false, source: 'Physical (key-up only)', mods: eventModList(e) });
      addHistory(res);
      flash(code, 160);
    }
    state.pressed.delete(code);
    setActive(code, false);
    // macOS doesn't send key-up for keys released while ⌘ is held.
    if (MOD_CODES[code] === 'Meta') releaseAll(true);
    click(false, false);
    refreshKeyStates();
  }

  /* ------------------------------------------------------------------------
     10. Input: pointer / touch on virtual keys
     ---------------------------------------------------------------------- */
  function flash(code, ms) {
    setActive(code, true);
    state.demoTimers.push(setTimeout(() => { if (!state.pressed.has(code)) setActive(code, false); }, ms));
  }

  function onKeyPointer(e) {
    if (e.type === 'pointerdown' && e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const code = e.currentTarget.dataset.code;
    const def = KEYS[code];
    if (!def) return;
    if (document.activeElement !== stage) stage.focus({ preventScroll: true });
    cancelDemo();
    click(true, isBig(code));

    if (code === 'CapsLock') state.caps = !state.caps;
    if (code === 'NumLock') state.num = !state.num;
    if (code === 'ScrollLock') state.scroll = !state.scroll;

    if (def.mod) {
      if (state.latched.has(def.mod)) state.latched.delete(def.mod); else state.latched.add(def.mod);
      flash(code, 140);
      refreshKeyStates();
      if (state.latched.size === 0) {
        showReadout({ kind: 'modifier', tokens: [{ text: modLabel(def.mod), mod: true }], title: modLabel(def.mod) + ' released', desc: 'No modifiers are latched now.', hint: '', badges: [['Modifier']] });
      } else {
        const first = state.latched.has(def.mod) ? def.mod : [...state.latched][0];
        const latchedMods = MOD_ORDER.filter((m) => state.latched.has(m) && m !== first);
        showReadout(analyse(LEFT_MOD_CODE[first], latchedMods));
      }
      showTelemetry({ key: virtualKey(code, []), code, keyCode: KEYCODES[code], virtual: true, location: locationFor(code), repeat: false, source: 'Pointer (latched)', mods: [...state.latched] });
      return;
    }

    const mods = MOD_ORDER.filter((m) => state.latched.has(m) ||
      (m === 'Ctrl' && (state.pressed.has('ControlLeft') || state.pressed.has('ControlRight'))) ||
      (m === 'Alt' && (state.pressed.has('AltLeft') || state.pressed.has('AltRight'))) ||
      (m === 'Shift' && shiftOn()) ||
      (m === 'Meta' && (state.pressed.has('MetaLeft') || state.pressed.has('MetaRight'))));
    flash(code, 170);
    mods.forEach((m) => flash(LEFT_MOD_CODE[m], 170));
    const res = analyse(code, mods, { key: virtualKey(code, mods) });
    showReadout(res);
    showTelemetry({ key: virtualKey(code, mods), code, keyCode: KEYCODES[code], virtual: true, location: locationFor(code), repeat: false, source: 'Pointer', mods: mods.slice() });
    addHistory(res);
    state.latched.clear();
    refreshKeyStates();
  }

  /* ------------------------------------------------------------------------
     11. Demos (quick chips, library, history replay)
     ---------------------------------------------------------------------- */
  function cancelDemo() {
    state.demoTimers.forEach(clearTimeout);
    state.demoTimers = [];
    plate.querySelectorAll('.key.active').forEach((k) => { if (!state.pressed.has(k.dataset.code)) k.classList.remove('active'); });
  }

  function play(mods, code, source, withSound) {
    cancelDemo();
    state.latched.clear();
    refreshKeyStates();
    const modCodes = mods.map((m) => LEFT_MOD_CODE[m]);
    const step = reduceMotion ? 0 : 110;
    modCodes.forEach((c, i) => state.demoTimers.push(setTimeout(() => { setActive(c, true); if (withSound) click(true, false); }, i * step)));
    state.demoTimers.push(setTimeout(() => { setActive(code, true); if (withSound) click(true, isBig(code)); }, modCodes.length * step));
    state.demoTimers.push(setTimeout(() => { [...modCodes, code].forEach((c) => setActive(c, false)); }, modCodes.length * step + (reduceMotion ? 900 : 750)));

    const res = analyse(code, mods, { key: virtualKey(code, mods) });
    showReadout(res);
    showTelemetry({ key: virtualKey(code, mods), code, keyCode: KEYCODES[code], virtual: true, location: locationFor(code), repeat: false, source, mods: mods.slice() });
    if (source !== 'History') addHistory(res);
  }

  function playCombo(combo, source) {
    const { mods, main } = splitCombo(combo);
    play(mods, codeForToken(main), source, true);
  }

  const DEMOS = {
    win: ['Ctrl+C', 'Ctrl+V', 'Ctrl+Z', 'Ctrl+A', 'Ctrl+S', 'Ctrl+F', 'Ctrl+T', 'Alt+Tab', 'Shift+Meta+S', 'Ctrl+=', 'Meta+L'],
    mac: ['Meta+C', 'Meta+V', 'Meta+Z', 'Meta+A', 'Meta+S', 'Meta+F', 'Meta+T', 'Meta+Tab', 'Shift+Meta+4', 'Meta+=', 'Ctrl+Meta+Q']
  };
  function renderDemos() {
    const box = $('demoChips');
    box.textContent = '';
    DEMOS[state.os].forEach((c) => {
      const combo = normCombo(c);
      const entry = DICT[state.os].get(combo);
      if (!entry) return;
      const b = el('button', 'chip');
      b.type = 'button';
      b.appendChild(el('span', '', entry.title.split(' / ')[0]));
      b.appendChild(el('span', 'chip-keys', comboText(combo)));
      b.setAttribute('aria-label', entry.title + ', ' + comboText(combo) + '. Show on keyboard.');
      b.addEventListener('click', () => playCombo(combo, 'Demo'));
      box.appendChild(b);
    });
  }

  /* ---- Library ---------------------------------------------------------- */
  const CATS = ['Editing', 'Selection', 'Cursor', 'File', 'Search', 'Browser', 'Format', 'View', 'System', 'Accessibility', 'DevTools', 'Keys'];
  const lib = { filter: 'all', query: '' };

  function libraryEntries() {
    const list = [...DICT[state.os].values()];
    Object.entries(DATA.SINGLE).forEach(([code, v]) => {
      list.push({ combo: code, title: state.os === 'mac' && v[2] ? v[2] : v[0], desc: state.os === 'mac' && v[3] ? v[3] : v[1], cat: 'Keys', single: true });
    });
    return list;
  }

  function renderFilters() {
    const box = $('libraryFilters');
    box.textContent = '';
    [['all', 'All'], ['classroom', 'Classroom essentials'], ['system', 'OS-level'], ...CATS.map((c) => [c, c === 'Keys' ? 'Single keys' : c])].forEach(([id, label]) => {
      const b = el('button', 'chip', label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(lib.filter === id));
      b.addEventListener('click', () => { lib.filter = id; renderFilters(); renderLibrary(); });
      box.appendChild(b);
    });
  }

  function renderLibrary() {
    const all = libraryEntries();
    const q = lib.query.trim().toLowerCase();
    const items = all.filter((e) => {
      if (lib.filter === 'classroom' && !e.classroom) return false;
      if (lib.filter === 'system' && !e.osLevel) return false;
      if (CATS.includes(lib.filter) && e.cat !== lib.filter) return false;
      if (!q) return true;
      const hay = (e.title + ' ' + e.desc + ' ' + e.cat + ' ' + (e.single ? tokenLabel(e.combo) : comboText(e.combo)) + ' ' + e.combo).toLowerCase();
      return q.split(/\s+/).every((w) => hay.includes(w));
    });
    const list = $('libraryList');
    list.textContent = '';
    $('libraryCount').textContent = 'Showing ' + items.length + ' of ' + all.length + ' for ' + OS_NAME[state.os];
    if (!items.length) {
      const li = el('li', 'library-empty', 'No shortcuts match “' + lib.query + '”. Try a simpler word, such as “copy” or “tab”.');
      list.appendChild(li);
      return;
    }
    CATS.forEach((cat) => {
      const group = items.filter((e) => e.cat === cat);
      if (!group.length) return;
      const h = el('li', 'lib-group', cat === 'Keys' ? 'Single keys' : cat);
      list.appendChild(h);
      group.forEach((e) => {
        const li = el('li');
        const b = el('button', 'lib-item');
        b.type = 'button';
        const keys = el('span', 'lib-keys');
        const toks = e.single ? [{ text: tokenLabel(e.combo), mod: false }] : comboTokens(e.combo);
        toks.forEach((t, i) => { if (i) keys.appendChild(el('span', 'plus', '+')); keys.appendChild(el('kbd', '', t.text)); });
        const text = el('span');
        const title = el('span', 'lib-title', e.title);
        text.appendChild(title);
        if (e.osLevel) title.appendChild(el('span', 'badge badge-warn lib-tag', 'OS-level'));
        text.appendChild(el('span', 'lib-desc', e.desc));
        b.appendChild(keys);
        b.appendChild(text);
        b.setAttribute('aria-label', toks.map((t) => t.text).join(' plus ') + ': ' + e.title + '. Show on keyboard.');
        b.addEventListener('click', () => {
          $('libraryDialog').close();
          if (e.single) play([], e.combo, 'Library', true); else playCombo(e.combo, 'Library');
          stage.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
        });
        li.appendChild(b);
        list.appendChild(li);
      });
    });
  }

  /* ------------------------------------------------------------------------
     12. Settings & UI wiring
     ---------------------------------------------------------------------- */
  function setOs(os) {
    state.os = os;
    store.set('os', os);
    if (os === 'mac') { state.num = false; state.scroll = false; }
    document.querySelectorAll('[data-os]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.os === os)));
    $('librarySub').textContent = OS_NAME[os] + ' shortcuts · select one to see it on the keyboard';
    state.pressed.clear();
    renderKeyboard();
    renderDemos();
    if ($('libraryDialog').open) renderLibrary();
    if (state.lastRender && state.lastRender.code) {
      const r = state.lastRender;
      showReadout(analyse(r.code, r.mods || []));
    }
  }
  function setLayout(layout) {
    state.layout = layout;
    store.set('layout', layout);
    document.querySelectorAll('[data-layout]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layout === layout)));
    renderKeyboard();
  }
  function setTheme(theme) {
    state.theme = theme;
    store.set('theme', theme);
    const root = document.documentElement;
    root.classList.toggle('theme-dark', theme === 'dark');
    root.classList.toggle('theme-light', theme !== 'dark');
    $('btnTheme').setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#1C2B42' : '#F8F9FB');
  }
  function setSound(on) {
    state.sound = on;
    store.set('sound', on);
    $('btnSound').setAttribute('aria-pressed', String(on));
    $('soundLabel').textContent = on ? 'Sound on' : 'Sound off';
  }
  function resetAll() {
    cancelDemo();
    state.latched.clear();
    releaseAll(false);
    state.escArmed = false;
    state.lastRender = null;
    refreshKeyStates();
    $('comboDisplay').innerHTML = '<span class="combo-placeholder">Press any key, or tap a keycap below</span>';
    $('readoutCard').dataset.kind = '';
    $('readoutTitle').textContent = 'Ready when you are';
    $('readoutDesc').textContent = 'Modifiers released. Press a key or tap a keycap to start again.';
    $('readoutHint').hidden = true;
    $('readoutBadges').textContent = '';
    showTelemetry({});
    $('tMods').textContent = 'None';
    $('tRepeat').textContent = '—';
    $('srAnnounce').textContent = 'Reset. All modifiers released.';
  }

  function updateListening() {
    const pill = $('listenPill');
    const focused = document.hasFocus();
    const onStage = focused && stage.contains(document.activeElement);
    pill.dataset.state = focused ? 'on' : 'idle';
    stage.classList.toggle('is-listening', onStage);
    $('listenText').textContent = !focused ? 'Click the keyboard to start listening'
      : onStage ? 'Listening · shortcuts captured'
      : 'Listening';
  }

  function openDialog(d) {
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  }

  function init() {
    // Logo fallback if the image host is unreachable (no inline handlers: CSP-friendly)
    document.querySelectorAll('.brand-mark img').forEach((img) => {
      const fail = () => img.parentNode.classList.add('is-fallback');
      if (img.complete && img.naturalWidth === 0) fail(); else img.addEventListener('error', fail);
    });
    if (DUPLICATES.length && window.console) console.warn('KeySense: duplicate shortcut entries', DUPLICATES);
    setTheme(state.theme);
    setSound(state.sound);
    document.querySelectorAll('[data-layout]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.layout === state.layout));
      b.addEventListener('click', () => setLayout(b.dataset.layout));
    });
    document.querySelectorAll('[data-os]').forEach((b) => b.addEventListener('click', () => setOs(b.dataset.os)));
    setOs(state.os);

    $('btnTheme').addEventListener('click', () => setTheme(state.theme === 'dark' ? 'light' : 'dark'));
    $('btnSound').addEventListener('click', () => { setSound(!state.sound); if (state.sound) click(true, false); });
    $('btnReset').addEventListener('click', resetAll);
    $('btnClearHistory').addEventListener('click', () => { state.history = []; renderHistory(); });
    $('btnInfo').addEventListener('click', () => openDialog($('aboutDialog')));
    $('btnLibrary').addEventListener('click', () => {
      renderFilters();
      renderLibrary();
      openDialog($('libraryDialog'));
      $('librarySearch').focus();
    });
    $('librarySearch').addEventListener('input', (e) => { lib.query = e.target.value; renderLibrary(); });
    // Esc always closes the library (Chrome would otherwise clear the search box first).
    $('librarySearch').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); $('libraryDialog').close(); } });
    document.querySelectorAll('dialog').forEach((d) => {
      d.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => d.close()));
      d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); // backdrop click
      d.addEventListener('close', updateListening);
    });

    stage.addEventListener('pointerdown', (e) => { if (e.target === stage || !e.target.closest('.key')) stage.focus({ preventScroll: true }); });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', () => { releaseAll(false); refreshKeyStates(); updateListening(); });
    window.addEventListener('focus', updateListening);
    document.addEventListener('focusin', updateListening);
    document.addEventListener('focusout', () => setTimeout(updateListening, 0));
    document.addEventListener('visibilitychange', () => { if (document.hidden) { releaseAll(false); refreshKeyStates(); } });

    const header = $('appHeader');
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 4);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if ('ResizeObserver' in window) new ResizeObserver(() => fitKeyboard()).observe(stageScroll);
    else window.addEventListener('resize', fitKeyboard);

    renderHistory();
    updateListening();

    // Test hook (read-only facts for automated checks)
    window.KeySense = { version: '2.0.0', state, analyse: (code, mods) => analyse(code, mods || []), duplicates: DUPLICATES, counts: { win: DICT.win.size, mac: DICT.mac.size } };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
