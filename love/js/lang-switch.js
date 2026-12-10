/* Love Cupido · language switcher (pt-BR · 한국어 · 日本語 · English). One tiny shared file, copied into every locale by tools/build_site.py.
   - Landing: dropdown in the header (desktop) + segmented control in the mobile drawer. Builder/checkout: a compact dropdown in the top bar.
   - Switching = navigating to the SAME page in the sibling locale folder, keeping ?query and #hash. The choice is remembered in localStorage `lc_lang`.
   - First visit only (landing only): if navigator.languages prefers another supported locale, a small dismissible suggestion bar appears,
     written in THAT language. It never redirects by itself.
   - Layout: pt-BR lives at the site root, the others in /ko/ /ja/ /en/. When a source folder is previewed alone (no sibling folders), a HEAD probe
     fails and the switcher stays hidden, so nothing breaks. Styles: css/lang-switch.css (uses each landing's own CSS variables). */
(function () {
  'use strict';
  if (window.__lcLangSwitch) return; window.__lcLangSwitch = 1;
  if (location.protocol === 'file:') return;
  var L = [
    { c: 'pt', dir: '', name: 'Português', short: 'PT', label: 'Ver em Português', ask: 'Ver este site em português?', go: 'Ver em Português' },
    { c: 'ko', dir: 'ko/', name: '한국어', short: 'KO', label: '한국어로 보기', ask: '한국어로 보시겠어요?', go: '한국어로 보기' },
    { c: 'ja', dir: 'ja/', name: '日本語', short: 'JA', label: '日本語で表示', ask: '日本語で表示しますか？', go: '日本語で見る' },
    { c: 'en', dir: 'en/', name: 'English', short: 'EN', label: 'View in English', ask: 'View this site in English?', go: 'View in English' }
  ];
  var byC = {}; L.forEach(function (x) { byC[x.c] = x; });
  var doc = document, lsGet = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var lsSet = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  var ssGet = function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  var ssSet = function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } };

  var cur = ((doc.documentElement.getAttribute('lang') || 'pt').slice(0, 2).toLowerCase());
  if (!byC[cur]) cur = 'pt';

  // where are we? base = folder that holds the locale folders; rest = path inside the locale
  var m = /^(.*?\/)(ko|ja|en)\/(.*)$/.exec(location.pathname);
  var base, rest;
  if (m) { base = m[1]; rest = m[3]; }
  else { var i = location.pathname.lastIndexOf('/'); base = location.pathname.slice(0, i + 1); rest = location.pathname.slice(i + 1); }
  var isLanding = !rest || rest === 'index.html';
  var hrefFor = function (c) { return base + byC[c].dir + rest + location.search + location.hash; };

  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); };
  var GLOBE = '<svg class="lcsw__globe" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 4 5.7 4 9s-1.4 6.3-4 9c-2.6-2.7-4-5.7-4-9s1.4-6.3 4-9z"/></svg>';
  var CHEV = '<svg class="lcsw__chev" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';

  var remember = function (c) {
    if (!Object.prototype.hasOwnProperty.call(byC, c)) return;
    lsSet('lc_lang', c);
    if (location.protocol === 'https:') {
      doc.cookie = 'lc_lang=' + c + '; Max-Age=15552000; Path=/; SameSite=Lax; Secure';
    }
  };
  var onPick = function (e) {
    var a = e.target.closest && e.target.closest('a[data-lc-lang]');
    if (a) { a.setAttribute('href', hrefFor(a.getAttribute('data-lc-lang'))); remember(a.getAttribute('data-lc-lang')); } // href is rebuilt at click time: ?query / #hash may have changed since load
  };
  var refresh = function () { [].forEach.call(doc.querySelectorAll('a[data-lc-lang]'), function (a) { if (a.closest('.lcsw')) a.setAttribute('href', hrefFor(a.getAttribute('data-lc-lang'))); }); };
  window.addEventListener('hashchange', refresh);

  /* which sibling locales really exist (HEAD probe, cached per session) */
  var probe = function (cb) {
    var key = 'lc_lang_probe:' + base, cached = ssGet(key);
    if (cached) { try { return cb(JSON.parse(cached)); } catch (e) { /* re-probe */ } }
    var res = {}, pending = L.length;
    L.forEach(function (x) {
      if (x.c === cur) { res[x.c] = true; if (!--pending) done(); return; }
      var url = base + x.dir + 'index.html';
      fetch(url, { method: 'HEAD', cache: 'no-store' }).then(function (r) { res[x.c] = r.ok; }, function () { res[x.c] = false; })
        .then(function () { if (!--pending) done(); });
    });
    function done() { ssSet(key, JSON.stringify(res)); cb(res); }
  };

  var dropdown = function (avail, compact) {
    var id = 'lcsw-menu-' + (compact ? 'c' : 'h');
    var wrap = doc.createElement('div');
    wrap.className = 'lcsw lcsw--dd' + (compact ? ' lcsw--compact' : '');
    var items = L.filter(function (x) { return avail[x.c]; }).map(function (x) {
      return '<li><a href="' + esc(hrefFor(x.c)) + '" data-lc-lang="' + x.c + '" lang="' + (x.c === 'pt' ? 'pt-BR' : x.c) + '" hreflang="' + (x.c === 'pt' ? 'pt-BR' : x.c) + '" aria-label="' + esc(x.label) + '"' + (x.c === cur ? ' aria-current="true"' : '') + '><span>' + x.name + '</span></a></li>';
    }).join('');
    wrap.innerHTML = '<button type="button" class="lcsw__btn" aria-haspopup="true" aria-expanded="false" aria-controls="' + id + '" aria-label="Language: ' + esc(byC[cur].name) + '">' + GLOBE + '<span class="lcsw__cur">' + byC[cur].short + '</span>' + CHEV + '</button><ul class="lcsw__menu" id="' + id + '" hidden>' + items + '</ul>';
    var btn = wrap.querySelector('button'), menu = wrap.querySelector('ul');
    var open = function (v, focusFirst) {
      menu.hidden = !v; btn.setAttribute('aria-expanded', v ? 'true' : 'false'); wrap.classList.toggle('is-open', v);
      if (v && focusFirst) { var a = menu.querySelector('a'); if (a) a.focus(); }
    };
    btn.addEventListener('click', function () { open(menu.hidden); });
    btn.addEventListener('keydown', function (e) { if (e.key === 'ArrowDown') { e.preventDefault(); open(true, true); } });
    menu.addEventListener('keydown', function (e) {
      var as = [].slice.call(menu.querySelectorAll('a')), i = as.indexOf(doc.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); as[(i + 1) % as.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); as[(i - 1 + as.length) % as.length].focus(); }
      else if (e.key === 'Escape') { open(false); btn.focus(); }
    });
    doc.addEventListener('click', function (e) { if (!wrap.contains(e.target)) open(false); });
    wrap.addEventListener('focusout', function (e) { if (!wrap.contains(e.relatedTarget)) open(false); });
    menu.addEventListener('click', onPick);
    return wrap;
  };

  var segmented = function (avail) {
    var nav = doc.createElement('nav');
    nav.className = 'lcsw lcsw--seg'; nav.setAttribute('aria-label', 'Language');
    nav.innerHTML = L.filter(function (x) { return avail[x.c]; }).map(function (x) {
      return '<a href="' + esc(hrefFor(x.c)) + '" data-lc-lang="' + x.c + '" lang="' + (x.c === 'pt' ? 'pt-BR' : x.c) + '" hreflang="' + (x.c === 'pt' ? 'pt-BR' : x.c) + '" aria-label="' + esc(x.label) + '"' + (x.c === cur ? ' aria-current="true"' : '') + '>' + x.name + '</a>';
    }).join('');
    nav.addEventListener('click', onPick);
    return nav;
  };

  var detect = function () {
    var langs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || '']);
    for (var i = 0; i < langs.length; i++) { var c = String(langs[i] || '').slice(0, 2).toLowerCase(); if (byC[c]) return c; }
    return null;
  };

  var suggest = function (target, avail) {
    if (!avail[target] || target === cur || doc.getElementById('lcsw-suggest')) return;
    var t = byC[target], bar = doc.createElement('div');
    bar.id = 'lcsw-suggest'; bar.className = 'lcsw-suggest'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', t.name); bar.lang = target === 'pt' ? 'pt-BR' : target;
    bar.innerHTML = '<p>' + esc(t.ask) + '</p><a class="lcsw-suggest__go" href="' + esc(hrefFor(target)) + '" data-lc-lang="' + target + '" hreflang="' + bar.lang + '">' + esc(t.go) + '</a><button type="button" class="lcsw-suggest__x" aria-label="' + (target === 'ko' ? '닫기' : target === 'ja' ? '閉じる' : target === 'en' ? 'Dismiss' : 'Dispensar') + '">&times;</button>';
    doc.body.appendChild(bar);
    bar.querySelector('a').addEventListener('click', function () { remember(target); });
    bar.querySelector('button').addEventListener('click', function () { remember(cur); ssSet('lc_lang_sug_x', '1'); bar.remove(); });
  };

  var start = function () {
    probe(function (avail) {
      var others = L.filter(function (x) { return x.c !== cur && avail[x.c]; });
      if (!others.length) return; // source folder previewed alone: no siblings, no switcher
      var actions = doc.querySelector('.header__actions'), drawer = doc.querySelector('.drawer__panel'), bar = doc.querySelector('.cr-top__bar');
      if (actions) { actions.insertBefore(dropdown(avail, false), actions.firstChild); }
      if (drawer) {
        var seg = segmented(avail), nav = drawer.querySelector('.drawer__nav');
        if (nav && nav.nextSibling) drawer.insertBefore(seg, nav.nextSibling); else drawer.appendChild(seg);
      }
      if (bar && !actions) bar.appendChild(dropdown(avail, true));
      doc.documentElement.setAttribute('data-lc-lang-ready', '1');
      // suggestion bar: landing only, never auto-redirect
      if (isLanding && actions && !ssGet('lc_lang_sug_x')) {
        var saved = lsGet('lc_lang');
        if (saved && byC[saved] && saved !== cur) suggest(saved, avail);
        else if (!saved && !lsGet('lc_lang_seen')) {
          lsSet('lc_lang_seen', '1');
          var d = detect(); if (d && d !== cur) suggest(d, avail);
        }
      }
    });
  };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
})();
