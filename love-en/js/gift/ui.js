/* Love Cupido · gift builder · shared interface utilities (builder, preview, checkout)
   window.LCGiftUI */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const icon = (name, cls) => `<svg class="ic${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
  const nf = (n, d) => Number(n).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  // prices: plans.js (LCGiftPlans.fmt, Intl) is the single source; the fallback only applies if plans.js failed to load
  const money = (v) => (window.LCGiftPlans && window.LCGiftPlans.fmt) ? window.LCGiftPlans.fmt(v) : (nf(Math.round(v * 100) / 100, 2));
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const MESES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DATE_FMT = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
  /** 'YYYY-MM-DD' -> 'June 12, 2021' (no timezone shift) */
  const dateLabel = (iso) => { if (!iso) return ''; const [y, m, d] = String(iso).split('-').map(Number); if (!y || !m || !d) return ''; return DATE_FMT.format(new Date(Date.UTC(y, m - 1, d))); };
  /** 'YYYY-MM-DD' -> weekday name */
  const weekdayOf = (iso) => { if (!iso) return ''; const [y, m, d] = String(iso).split('-').map(Number); return WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] || ''; };
  /** 'HH:MM' -> '9:30 PM' */
  const timeLabel = (hm) => {
    if (!hm || !/^\d{1,2}:\d{2}/.test(hm)) return '';
    const [h, mi] = hm.split(':').map(Number);
    return `${h % 12 === 0 ? 12 : h % 12}:${String(mi).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  };
  /* maps derive.js (Portuguese) output to English labels */
  const MOON_EN = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];
  const MOON_PT = ['Lua nova', 'Lua crescente', 'Quarto crescente', 'Crescente gibosa', 'Lua cheia', 'Minguante gibosa', 'Quarto minguante', 'Lua minguante'];
  const moonName = (m) => {
    if (!m) return '';
    if (typeof m.index === 'number' && MOON_EN[m.index]) return MOON_EN[m.index];
    const i = MOON_PT.indexOf(m.name); return i >= 0 ? MOON_EN[i] : (m.name || '');
  };
  const SEASON_EN = { primavera: 'Spring', verao: 'Summer', outono: 'Fall', inverno: 'Winter' };
  const foldKey = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const seasonName = (se) => (se && (SEASON_EN[se.key] || SEASON_EN[foldKey(se.name)])) || (se && se.name) || '';
  const hemisphereName = (se) => (se && /sul|south/i.test(se.hemisphere || '')) ? 'Southern Hemisphere' : 'Northern Hemisphere';
  const ordinal = (n) => { const v = n % 100; if (v >= 11 && v <= 13) return n + 'th'; return n + (['th', 'st', 'nd', 'rd'][n % 10] || 'th'); };
  const ANNIV_EN = { 1: 'Paper', 2: 'Cotton', 3: 'Leather', 4: 'Flowers', 5: 'Wood', 6: 'Sugar', 7: 'Wool', 8: 'Pottery', 9: 'Willow', 10: 'Tin', 11: 'Steel', 12: 'Silk', 13: 'Lace', 14: 'Ivory', 15: 'Crystal', 20: 'China', 25: 'Silver', 30: 'Pearl', 35: 'Coral', 40: 'Ruby', 45: 'Sapphire', 50: 'Gold', 55: 'Emerald', 60: 'Diamond' };
  const annivName = (y) => ANNIV_EN[y] || '';
  const milestoneLabel = (m) => {
    if (!m) return '';
    if (m.kind === 'bodas' && m.years) return `${ordinal(m.years)} anniversary${ANNIV_EN[m.years] ? ` · ${ANNIV_EN[m.years]}` : ''}`;
    if (m.days) {
      if (m.days === 30) return 'First month';
      if (m.days === 365) return '1 year';
      if (m.days === 730) return '2 years';
      if (m.days === 1095) return '3 years';
      if (m.days === 1826) return '5 years';
      if (m.days === 3652) return '10 years';
      return `${nf(m.days)} days`;
    }
    return m.label || '';
  };
  function ago(isoStr) {
    const s = (Date.now() - new Date(isoStr).getTime()) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return `${Math.floor(s / 60)} min ago`;
    if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
    const d = Math.floor(s / 86400); return d === 1 ? 'yesterday' : `${d} days ago`;
  }

  /* moon drawn from the lit fraction and the lit side (hemisphere) */
  function moonSVG(fraction, litSide, size, label) {
    const r = 50, k = Math.max(0, Math.min(1, fraction));
    const rx = Math.abs(2 * k - 1) * r;
    const right = litSide !== 'left';
    const outer = right ? 1 : 0;
    const gib = k > 0.5;
    const term = right ? (gib ? 1 : 0) : (gib ? 0 : 1);
    const lit = k < 0.005 ? '' : k > 0.995 ? `<circle cx="0" cy="0" r="${r}" fill="url(#lcMoonLit)"/>`
      : `<path d="M0 ${-r} A${r} ${r} 0 0 ${outer} 0 ${r} A${rx.toFixed(2)} ${r} 0 0 ${term} 0 ${-r}Z" fill="url(#lcMoonLit)"/>`;
    const id = 'm' + Math.random().toString(36).slice(2, 7);
    return `<svg class="lc-moon" viewBox="-56 -56 112 112" width="${size || 96}" height="${size || 96}" role="img" aria-label="${esc(label || 'Moon')}">
      <defs><radialGradient id="lcMoonLit" cx="35%" cy="35%" r="75%"><stop offset="0" stop-color="#FFF7E6"/><stop offset=".7" stop-color="#F3E3C2"/><stop offset="1" stop-color="#D9C39A"/></radialGradient>
      <radialGradient id="${id}" cx="40%" cy="40%" r="70%"><stop offset="0" stop-color="#3A2230"/><stop offset="1" stop-color="#1C0E16"/></radialGradient></defs>
      <circle cx="0" cy="0" r="${r + 5}" fill="rgba(255,240,210,.08)"/>
      <circle cx="0" cy="0" r="${r}" fill="url(#${id})"/>${lit}
      <g fill="rgba(120,90,60,.16)"><circle cx="-14" cy="-12" r="7"/><circle cx="16" cy="10" r="9"/><circle cx="-6" cy="22" r="5"/><circle cx="20" cy="-20" r="4"/></g>
    </svg>`;
  }

  let toastT;
  function toast(msg) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('is-on'), 3400);
  }
  function announce(msg) {
    let a = document.getElementById('lc-announce');
    if (!a) { a = document.createElement('p'); a.id = 'lc-announce'; a.className = 'sr-only'; a.setAttribute('aria-live', 'polite'); document.body.appendChild(a); }
    a.textContent = ''; setTimeout(() => { a.textContent = msg; }, 30);
  }
  /** FLIP: animates elements from the old position to the new one (transform only) */
  function flip(els, mutate) {
    if (reduceMotion()) { mutate(); return; }
    const first = new Map(els().map((el) => [el, el.getBoundingClientRect()]));
    mutate();
    els().forEach((el) => {
      const a = first.get(el); if (!a) return;
      const b = el.getBoundingClientRect(); const dx = a.left - b.left, dy = a.top - b.top;
      if (!dx && !dy) return;
      el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' });
    });
  }
  function download(blob, name) {
    const u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (er) { ok = false; } ta.remove(); return ok;
    }
  }

  /* icons (custom stroke, same style as the landing icons) */
  const P = (d, extra) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"${extra || ''}/>`;
  const SYMBOLS = {
    'logo-mark': ['0 0 40 40', '<path d="M20 34S6 25.5 6 15.5A7.5 7.5 0 0 1 20 11a7.5 7.5 0 0 1 14 4.5C34 25.5 20 34 20 34z" fill="#E11D48"/><path d="M3 31 37 8" stroke="#2A0E18" stroke-width="2.4" stroke-linecap="round"/><path d="M37 8l-7 .6 2.6 3.8z" fill="#2A0E18"/><path d="M3 31l1.2-4.6M3 31l4.6-1.2M6 29l1.2-4.6M6 29l4.6-1.2" stroke="#E7A93B" stroke-width="2" stroke-linecap="round"/>'],
    arrow: ['0 0 24 24', P('M5 12h14M13 6l6 6-6 6')], back: ['0 0 24 24', P('M19 12H5M11 6l-6 6 6 6')],
    check: ['0 0 24 24', '<path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'],
    heart: ['0 0 24 24', '<path d="M12 21s-8-5.2-8-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 15.8 12 21 12 21z" fill="currentColor"/>'],
    book: ['0 0 24 24', P('M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zM4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5') + '<path d="M12 12.5s-3-1.9-3-4a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8c0 2.1-3 4-3 4z" fill="currentColor"/>'],
    film: ['0 0 24 24', '<rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/>' + P('M3 9h18M3 15h18M8 4v5M16 4v5M8 15v5M16 15v5')],
    stack: ['0 0 24 24', P('M7 4h11a2 2 0 0 1 2 2v11M4 8h11a2 2 0 0 1 2 2v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z') + '<path d="M10.5 17s-2.6-1.6-2.6-3.4a1.4 1.4 0 0 1 2.6-.7 1.4 1.4 0 0 1 2.6.7c0 1.8-2.6 3.4-2.6 3.4z" fill="currentColor"/>'],
    plus: ['0 0 24 24', P('M12 5v14M5 12h14')], x: ['0 0 24 24', P('M6 6l12 12M18 6 6 18')],
    trash: ['0 0 24 24', P('M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5')],
    image: ['0 0 24 24', '<rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="10" r="1.8" fill="currentColor"/>' + P('m4 18 5-5 4 4 3-3 4 4')],
    upload: ['0 0 24 24', P('M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3')],
    download: ['0 0 24 24', P('M12 4v12M7 11l5 5 5-5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3')],
    grip: ['0 0 24 24', '<g fill="currentColor"><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/></g>'],
    eye: ['0 0 24 24', P('M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z') + '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/>'],
    music: ['0 0 24 24', P('M9 18V5l11-2v13') + '<circle cx="6.5" cy="18" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.5" cy="16" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/>'],
    calendar: ['0 0 24 24', '<rect x="3.5" y="5" width="17" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/>' + P('M3.5 10h17M8 3v4M16 3v4')],
    pin: ['0 0 24 24', P('M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z') + '<circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" stroke-width="1.8"/>'],
    lock: ['0 0 24 24', '<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/>' + P('M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5')],
    gift: ['0 0 24 24', '<rect x="3.5" y="8" width="17" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.8"/>' + P('M5 12.5V20h14v-7.5M12 8v12M12 8S10.5 3.5 8 4.5 9 8 12 8zm0 0s1.5-4.5 4-3.5S15 8 12 8z')],
    sparkle: ['0 0 24 24', P('M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18')],
    clock: ['0 0 24 24', '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/>' + P('M12 7.5V12l3 2')],
    infinity: ['0 0 24 24', P('M7 8.5c-2 0-3.5 1.6-3.5 3.5S5 15.5 7 15.5c3.5 0 6.5-7 10-7 2 0 3.5 1.6 3.5 3.5S19 15.5 17 15.5c-3.5 0-6.5-7-10-7z')],
    pix: ['0 0 24 24', P('M12 2.8 21.2 12 12 21.2 2.8 12z') + '<path d="m8 12 4-4 4 4-4 4z" fill="currentColor"/>'],
    card: ['0 0 24 24', '<rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/>' + P('M2.5 9.5h19M6 15h4')],
    shield: ['0 0 24 24', P('M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6z') + P('m8.8 12 2.3 2.3 4.2-4.6')],
    copy: ['0 0 24 24', '<rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/>' + P('M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8')],
    share: ['0 0 24 24', P('M12 15V3M7.5 7.5 12 3l4.5 4.5M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7')],
    qr: ['0 0 24 24', P('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z') + '<path d="M14 14h2v2h-2zM18 14h2v2h-2zM16 16h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z" fill="currentColor"/>'],
    edit: ['0 0 24 24', P('M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4')],
    'chev-down': ['0 0 24 24', P('m6 9 6 6 6-6')], 'chev-r': ['0 0 24 24', P('m9 5 7 7-7 7')], 'chev-l': ['0 0 24 24', P('m15 5-7 7 7 7')],
    folder: ['0 0 24 24', P('M3.5 7.5a2 2 0 0 1 2-2H10l2 2.5h6.5a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z')],
    star: ['0 0 24 24', P('m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z')],
    focus: ['0 0 24 24', '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/>' + P('M12 3v4M12 17v4M3 12h4M17 12h4')],
    play: ['0 0 24 24', '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'],
    bolt: ['0 0 24 24', P('M13 2 4.5 13.5H11L10 22l8.5-11.5H12z')],
    tag: ['0 0 24 24', P('M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9z') + '<circle cx="8" cy="8" r="1.5" fill="currentColor"/>'],
    mail: ['0 0 24 24', '<rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/>' + P('m4 7 8 6 8-6')],
  };
  function injectSprite() {
    if (document.getElementById('lc-gift-sprite')) return;
    const s = Object.keys(SYMBOLS).map((k) => `<symbol id="i-${k === 'logo-mark' ? 'logo' : k}" viewBox="${SYMBOLS[k][0]}">${SYMBOLS[k][1]}</symbol>`).join('');
    document.body.insertAdjacentHTML('afterbegin', `<svg id="lc-gift-sprite" width="0" height="0" style="position:absolute" aria-hidden="true">${s}</svg>`);
  }
  if (document.body) injectSprite(); else document.addEventListener('DOMContentLoaded', injectSprite);

  window.LCGiftUI = { esc, $, $$, reduceMotion, icon, nf, money, debounce, dateLabel, weekdayOf, timeLabel, moonName, seasonName, hemisphereName, milestoneLabel, annivName, ordinal, ago, moonSVG, toast, announce, flip, download, copy, MESES, WEEKDAYS };
})();
