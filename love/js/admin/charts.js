/* Love Cupido · painel admin · gráficos em SVG/HTML puro
   lineChart: linha do período + linha tracejada do período anterior (mesma métrica, mesmo eixo), crosshair
   com tooltip (mouse, toque e teclado). bars: barras horizontais com rótulo e valor sempre visíveis.
   funnel: etapas com conversão entre etapas. Toda informação dos tooltips também aparece em texto/tabela. */
(function () {
  'use strict';
  const A = window.LCAdmin;
  const { esc, nf } = A.ui;

  function niceMax(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  }

  /**
   * opts: { labels:[str], series:[{ name, values:[n], cls:'cur'|'prev' }], format:(n)=>str, axisFormat, height, title }
   */
  function lineChart(el, opts) {
    // desenha na largura real do contêiner (texto nunca esticado) e redesenha quando ela muda
    if (!el._ro && 'ResizeObserver' in window) {
      let w0 = 0;
      el._ro = new ResizeObserver(() => { const w = el.clientWidth; if (w && Math.abs(w - w0) > 8) { w0 = w; draw(el, el._opts); } });
      el._ro.observe(el);
    }
    el._opts = opts;
    draw(el, opts);
  }
  function draw(el, opts) {
    const W = Math.max(300, Math.round(el.clientWidth || 720)), H = opts.height || 240, L = 56, R = 16, T = 14, B = 30;
    const n = opts.labels.length;
    const all = opts.series.flatMap((s) => s.values);
    const max = niceMax(Math.max(0, ...all) * 1.08);
    const x = (i) => L + (n <= 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (n - 1));
    const y = (v) => T + (H - T - B) * (1 - v / max);
    const ticks = 4, fmtA = opts.axisFormat || opts.format || ((v) => nf(v));
    let grid = '';
    for (let i = 0; i <= ticks; i++) {
      const v = (max * i) / ticks, yy = y(v);
      grid += `<line x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}" class="ch-grid${i === 0 ? ' ch-base' : ''}"/><text x="${L - 8}" y="${yy + 4}" class="ch-axis" text-anchor="end">${esc(fmtA(v))}</text>`;
    }
    const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - L) / 90))));
    let xl = '';
    for (let i = 0; i < n; i += step) xl += `<text x="${x(i)}" y="${H - 8}" class="ch-axis" text-anchor="${i === 0 ? 'start' : 'middle'}">${esc(opts.labels[i])}</text>`;
    const path = (vals) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
    const cur = opts.series[0];
    const area = n > 1 ? `<path class="ch-area" d="${path(cur.values)}L${x(n - 1)} ${y(0)}L${x(0)} ${y(0)}Z"/>` : '';
    const lines = opts.series.slice().reverse().map((s) => `<path class="ch-line ch-line--${s.cls || 'cur'}" d="${path(s.values)}"/>`).join('');
    const dots = n <= 1 ? `<circle cx="${x(0)}" cy="${y(cur.values[0] || 0)}" r="4" class="ch-dot"/>` : '';
    el.innerHTML = `<div class="ch-wrap"><svg class="chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(opts.title || 'Gráfico')}">${grid}${xl}${area}${lines}${dots}
      <line class="ch-cross" x1="0" x2="0" y1="${T}" y2="${H - B}" hidden/><circle class="ch-hot" r="5" hidden/><rect class="ch-hit" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" tabindex="0" aria-label="Explorar valores: use as setas"/></svg>
      <div class="ch-tip" hidden role="status"></div></div>`;
    const svg = el.querySelector('svg'), hit = el.querySelector('.ch-hit'), cross = el.querySelector('.ch-cross'), hot = el.querySelector('.ch-hot'), tip = el.querySelector('.ch-tip');
    const fmt = opts.format || ((v) => nf(v));
    let at = -1;
    function show(i) {
      if (i < 0 || i >= n) return;
      at = i;
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.hidden = false;
      hot.setAttribute('cx', x(i)); hot.setAttribute('cy', y(cur.values[i])); hot.hidden = false;
      tip.textContent = '';
      const h = document.createElement('p'); h.className = 'ch-tip__h'; h.textContent = opts.labels[i] + (opts.prevLabels ? '' : ''); tip.appendChild(h);
      opts.series.forEach((s, k) => {
        const row = document.createElement('p'); row.className = 'ch-tip__row';
        const key = document.createElement('i'); key.className = 'ch-key ch-key--' + (s.cls || 'cur'); row.appendChild(key);
        const b = document.createElement('b'); b.textContent = fmt(s.values[i] || 0); row.appendChild(b);
        const sp = document.createElement('span'); sp.textContent = ' ' + s.name + (k && opts.prevLabels ? ` (${opts.prevLabels[i]})` : ''); row.appendChild(sp);
        tip.appendChild(row);
      });
      tip.hidden = false;
      const box = svg.getBoundingClientRect(), px = (x(i) / W) * box.width;
      tip.style.left = Math.min(Math.max(px, 70), box.width - 70) + 'px';
    }
    const hide = () => { cross.hidden = true; hot.hidden = true; tip.hidden = true; };
    function fromEvent(e) {
      const box = svg.getBoundingClientRect(), vx = ((e.clientX - box.left) / box.width) * W;
      return Math.round(((vx - L) / (W - L - R)) * (n - 1));
    }
    hit.addEventListener('pointermove', (e) => show(Math.min(n - 1, Math.max(0, fromEvent(e)))));
    hit.addEventListener('pointerleave', hide);
    hit.addEventListener('blur', hide);
    hit.addEventListener('focus', () => show(at < 0 ? n - 1 : at));
    hit.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show(Math.min(n - 1, Math.max(0, (at < 0 ? n - 1 : at) + (e.key === 'ArrowRight' ? 1 : -1)))); }
      if (e.key === 'Escape') { hide(); }
    });
  }

  /** barras horizontais. items: [{ label, value, cls?, sub? }] */
  function bars(items, opts) {
    opts = opts || {};
    const max = Math.max(1, ...items.map((i) => i.value));
    const fmt = opts.format || ((v) => nf(v));
    return `<ul class="bars" role="list">${items.map((it) => `<li class="bars__row" title="${esc(it.label)}: ${esc(fmt(it.value))}">
      <span class="bars__label">${esc(it.label)}${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span>
      <span class="bars__track"><span class="bars__fill ${it.cls || ''}" style="width:${Math.max(it.value ? 2 : 0, (it.value / max) * 100).toFixed(1)}%"></span></span>
      <span class="bars__val">${esc(fmt(it.value))}</span></li>`).join('')}</ul>`;
  }

  /** funil. steps: [{ label, value }] */
  function funnel(steps) {
    const top = Math.max(1, steps[0] ? steps[0].value : 1);
    return `<ol class="funnel">${steps.map((s, i) => {
      const prev = i ? steps[i - 1].value : 0;
      const conv = i ? (prev ? s.value / prev : 0) : 1;
      return `<li class="funnel__step">
        <div class="funnel__top"><span class="funnel__label">${esc(s.label)}</span><b>${nf(s.value)}</b></div>
        <span class="funnel__track"><span class="funnel__fill" style="width:${Math.max(s.value ? 1.5 : 0, (s.value / top) * 100).toFixed(1)}%"></span></span>
        <span class="funnel__conv">${i ? `${nf(conv * 100, 1)}% da etapa anterior` : 'Início do funil'} · ${nf((s.value / top) * 100, 1)}% do total</span>
      </li>`;
    }).join('')}</ol>`;
  }

  /** mini sparkline para os cards de métrica */
  function spark(values) {
    const W = 120, H = 32, n = values.length, max = Math.max(1, ...values);
    if (n < 2) return '';
    const d = values.map((v, i) => `${i ? 'L' : 'M'}${((i * W) / (n - 1)).toFixed(1)} ${(H - 2 - (v / max) * (H - 4)).toFixed(1)}`).join('');
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`;
  }

  A.charts = { lineChart, bars, funnel, spark, niceMax };
})();
