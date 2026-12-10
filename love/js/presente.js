(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* dados do presente: window.LCStoriesData (js/gift/adapter.js, instalado pela casca antes deste arquivo).
     D.custom = presente de cliente: a casca (escrita para o exemplo Bia & Léo) é reescrita com os dados dele. */
  const D = window.LCStoriesData || null;
  const CUSTOM = !!(D && D.custom);
  const START = (D && (D.startInstant || D.start)) || new Date(2023, 2, 14, 21, 30);
  const body = document.body;
  const nf = n => n.toLocaleString('pt-BR');
  if (CUSTOM) personalizeShell(D);

  function personalizeShell(D) {
    const c = D.couple, from = c.from || '', to = c.to || '', tg = c.toG || { o: '', do: 'de ' }, fg = c.fromG || { o: '', do: 'de ' };
    const cap = s => s ? s[0].toLocaleUpperCase('pt-BR') + s.slice(1) : s;
    const txt = (sel, v, all) => (all ? $$(sel) : [$(sel)]).forEach(e => { if (e) e.textContent = v; });
    const ph = role => (D.photos && (D.photos[role] || D.photos.casal)) || null;
    const img = (el, role, alt) => { const p = ph(role); if (!el || !p) return; el.src = p.src; if (p.focus) el.style.objectPosition = p.focus; if (alt) el.alt = p.alt || `${from} e ${to}`; };
    const names = `${from} & ${to}`;
    const first = n => String(n).trim().split(/\s+/)[0];
    const long = names.length > 22, shortNames = long ? `${first(from)} & ${first(to)}` : names;   // capa e mini player têm pouco espaço
    const ENR = D.enabled || {};
    const chapters = 1 + ['timeline', null, 'secrets', null, 'places', null, 'wheel', 'christmas'].filter(k => !k || ENR[k] !== false).length;
    const len = String(D.song.length || '3:00').split(':');
    document.title = `Para ${tg.o}${to}, com amor — de ${from} | Love Cupido`;
    $$('.pl__grid img').forEach((e, i) => img(e, ['casal', 'praia', 'show', 'selfie'][i]));
    txt('.pl__label b', long ? `${first(from)} + ${first(to)}` : `${from} + ${to}`);
    const tt = $$('.pl__title span'); if (tt[2]) tt[2].textContent = `${to}.`;
    txt('.pl__sub', `A trilha, as fotos e as palavras que ${fg.o}${from} escolheu pra contar a história de vocês.`);
    $$('.pl__for img').forEach((e, i) => img(e, ['selfie', 'cafe'][i]));
    txt('.pl__for b', `Feito para ${tg.o}${to}`);
    txt('.pl__meta', `Um presente ${fg.do}${from} · 1 música · ${+len[0] || 0} min ${String(+len[1] || 0).padStart(2, '0')} s`);
    const tr = $$('.tracks .tr');
    if (tr[0]) { img($('img', tr[0]), 'casal'); const b = $('.tr__t b', tr[0]); b.lastChild.textContent = D.song.title; txt('.tr--song small', D.song.artist || 'A nossa música'); }
    if (tr[1]) img($('img', tr[1]), 'praia');
    if (tr[2]) { img($('img', tr[2]), 'cozinha'); $('small', tr[2]).textContent = `${cap(fg.do)}${from}`; }
    if (tr[3]) $('small', tr[3]).textContent = D.club.name;
    $$('.tr__thumb--retro b, .retrocard h2 b').forEach(e => { e.textContent = String(D.year); });
    if (tr[4]) { $('.tr__t b', tr[4]).textContent = `Retrospectiva ${D.year}`; $('small', tr[4]).textContent = `${chapters} capítulos`; }
    txt('.plfoot b', `Desde ${D.fmt.long(D.start)}`);
    const fp = $$('.plfoot p'); if (fp[1]) fp[1].textContent = `℗ ${D.year} ${names}`;
    img($('.mini__open img'), 'casal'); txt('.mini__open b', D.song.title); txt('.mini__open small', shortNames);
    txt('.np__top b', D.song.playlist);
    $$('.np__bg img').forEach((e, i) => img(e, ['casal', 'praia'][i]));
    $$('#npArt img').forEach((e, i) => img(e, ['casal', 'praia'][i], i === 0));
    txt('.np__head b', D.song.title); txt('.np__head small', D.song.artist || 'A nossa música');
    const sk = $('#seek'); if (sk && D.song.seconds) { sk.max = D.song.seconds; $('#tLeft').textContent = '-' + len.join(':'); }
    img($('.about__photo img'), 'selfie', true);
    txt('.about__body h3', `${from} e ${to}`); txt('.about__body > p', `Juntos desde ${D.start.getFullYear()}`);
    txt('.clubcard__txt h2', D.club.name);
    const lan = `${String(D.club.category || '').toLocaleUpperCase('pt-BR')} • LOVE CUPIDO • `;
    $$('.lanyard i').forEach(e => { e.textContent = lan.repeat(e.parentNode.classList.contains('lanyard--big') ? 3 : 2); });
    $$('.idcard img').forEach(e => img(e, 'casal', true));
    $$('.idcard b').forEach(e => { e.textContent = names; });
    $$('.idcard p span').forEach(s => {
      const i = $('i', s); if (!i) return; const k = i.textContent;
      const v = k === 'Sócios desde' ? D.club.since : k === 'Categoria' ? D.club.category : k === 'Validade' ? D.club.validity : null;
      if (v != null) { s.textContent = ''; s.appendChild(i); s.appendChild(document.createTextNode(v)); }
    });
    txt('.idcard--big footer span', D.club.number);
    const rh = $$('.retrocard header span'); if (rh[0]) rh[0].lastChild.textContent = ' ' + names; if (rh[1]) rh[1].textContent = `${chapters} capítulos`;
    img($('.retrocard__vinyl img'), 'casal');
    txt('#lyr header small', `${cap(fg.do)}${from} para ${tg.o}${to}`);
    txt('#club header b', D.club.name); $('#club').setAttribute('aria-label', D.club.name);
    if (ENR.club === false) {   // carteirinha desligada no editor: some a faixa e o cartão do clube
      $$('.tracks .tr[data-open-club]').forEach(b => { b.closest('li').hidden = true; });
      $$('.clubcard').forEach(e => { e.hidden = true; });
      if (fp[0]) fp[0].textContent = `${$$('.tracks > li').filter(li => !li.hidden).length} faixas`;
    }
  }

  /* aviso: acima do dock na página; com uma folha aberta o dock sai de cena e os 150px caíam em cima dos controles do player,
     então ele desce do topo, logo abaixo do cabeçalho da folha. Em telas baixas vale o mesmo na página: ali a fileira de
     ações fica colada no dock e o aviso cobriria os botões que acabaram de ser tocados. Como essa fileira muda de lugar
     com a altura da tela e com a rolagem (a 1366x768 ela cai exatamente na faixa de baixo; rolada, gruda no topo), a
     âncora preferida é MEDIDA contra ela na hora: se o aviso fosse cobri-la, vai para a outra ponta. A âncora é decidida
     ao mostrar e vale até o próximo aviso (fechar a folha no meio não faz o aviso pular de lugar). */
  const shortVp = matchMedia('(max-height:740px)');
  const toast = (msg) => {
    const t = $('#toast'), sheet = body.classList.contains('has-sheet'), row = $('.pl__actions');
    const was = t.classList.contains('toast--top');
    let top = sheet || shortVp.matches;
    t.textContent = msg; t.style.transition = 'none'; // medir e trocar de âncora sem animar
    if (!sheet && row) {
      const r = row.getBoundingClientRect();
      // offsetTop é a caixa de layout (ignora o translate/scale da entrada), relativa à janela por ser position:fixed
      const covers = v => { t.classList.toggle('toast--top', v); const y = t.offsetTop; return y < r.bottom + 8 && y + t.offsetHeight > r.top - 8; };
      if (covers(top)) top = !top;
    }
    t.classList.toggle('toast--top', top);
    if (top !== was) t.classList.remove('is-on'); // mudou de ponta: some sem animar e entra de novo no lugar certo
    void t.offsetWidth; t.style.transition = '';
    t.classList.add('is-on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('is-on'), 2400);
  };
  window.LC = { START, toast, nf };

  /* ---------- tempo juntos ---------- */
  const diff = () => {
    const now = new Date();
    let y = now.getFullYear() - START.getFullYear(), mo = now.getMonth() - START.getMonth(), d = now.getDate() - START.getDate();
    let h = now.getHours() - START.getHours(), mi = now.getMinutes() - START.getMinutes(), s = now.getSeconds() - START.getSeconds();
    if (s < 0) { s += 60; mi--; } if (mi < 0) { mi += 60; h--; } if (h < 0) { h += 24; d--; }
    if (d < 0) { d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); mo--; } if (mo < 0) { mo += 12; y--; }
    return { y, mo, d, h, mi, s };
  };
  const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  // presente de cliente com poucos dias/meses: sem "0 anos, 0 meses"
  const joinParts = (t, up) => {
    const P = up ? [['ANO', 'ANOS'], ['MÊS', 'MESES'], ['DIA', 'DIAS'], ' E ', 'HOJE'] : [['ano', 'anos'], ['mês', 'meses'], ['dia', 'dias'], ' e ', 'hoje'];
    const parts = [[t.y, P[0]], [t.mo, P[1]], [t.d, P[2]]].filter(x => x[0] > 0).map(x => pl(x[0], x[1][0], x[1][1]));
    return parts.length ? (parts.length > 1 ? parts.slice(0, -1).join(', ') + P[3] + parts[parts.length - 1] : parts[0]) : P[4];
  };
  const days = () => Math.floor((Date.now() - START) / 864e5);
  const cells = Object.fromEntries($$('[data-c]').map(e => [e.dataset.c, e]));
  const tickCounter = () => {
    const t = diff();
    for (const k in t) { const el = cells[k], v = String(t[k]); if (el && el.textContent !== v) { el.textContent = v; if (!reduce) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); } } }
    const together = CUSTOM ? joinParts(t) : `${pl(t.y, 'ano', 'anos')}, ${pl(t.mo, 'mês', 'meses')} e ${pl(t.d, 'dia', 'dias')}`;
    $$('[data-together]').forEach(e => { e.textContent = together; });
    $$('[data-minutes]').forEach(e => { e.textContent = nf(Math.floor((Date.now() - START) / 6e4)) + ' minutos juntos'; });
    return t;
  };
  const t0 = tickCounter(); setInterval(tickCounter, 1000);
  $$('[data-days]').forEach(e => { e.textContent = nf(days()); });
  $$('[data-club-years]').forEach(e => { e.textContent = CUSTOM && !t0.y ? joinParts({ y: 0, mo: t0.mo, d: t0.mo ? 0 : t0.d }) : pl(t0.y, 'ano', 'anos'); });
  const band = CUSTOM
    ? `${D.couple.names.toLocaleUpperCase('pt-BR')} ✦ ${joinParts(t0, true)} ✦ ${nf(Math.floor((Date.now() - START) / 6e4))} MINUTOS ✦ RETROSPECTIVA ${D.year} ✦ `
    : `BIA & LÉO ✦ ${pl(t0.y, 'ANO', 'ANOS')}, ${pl(t0.mo, 'MÊS', 'MESES')} E ${pl(t0.d, 'DIA', 'DIAS')} ✦ ${nf(Math.floor((Date.now() - START) / 6e4))} MINUTOS ✦ RETROSPECTIVA 2026 ✦ `;
  $$('[data-band]').forEach(e => { e.textContent = band; });

  /* ---------- música ---------- */
  /* o AudioContext nasce no APERTO (pointerdown) de um controle que vai tocar, um quadro depois (o :active já foi pintado) e
     enquanto o dedo ainda está na tela; com o mouse, já no hover (se a página já recebeu um gesto, senão o Chrome reclama).
     No clique sobra só o resume() e meia dúzia de osciladores. Antes ele nascia dentro do clique e segurava por 120 a 500ms
     o primeiro quadro da folha subindo e da capa voando. */
  const MUSIC = '[data-play],[data-open-np],[data-open-lyrics]';
  const warm = e => {
    if (!MusicBox.warm || !e.target.closest || !e.target.closest(MUSIC)) return;
    if (e.type === 'pointerover' && !(e.pointerType === 'mouse' && navigator.userActivation && navigator.userActivation.hasBeenActive)) return;
    removeEventListener('pointerdown', warm, true); removeEventListener('pointerover', warm, true);
    requestAnimationFrame(() => setTimeout(() => MusicBox.warm(), 0));
  };
  addEventListener('pointerdown', warm, true); addEventListener('pointerover', warm, true);
  $$('[data-play]').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); MusicBox.toggle(); }));
  const seek = $('#seek'); let seeking = false, lyricsReady = false;
  seek.addEventListener('input', () => { seeking = true; paintSeek(+seek.value, +seek.max || 182); });
  seek.addEventListener('change', () => { MusicBox.seek(+seek.value); seeking = false; });
  const paintSeek = (el, total) => {
    seek.style.setProperty('--p', (el / total * 100) + '%');
    $('#tNow').textContent = MusicBox.fmt(el); $('#tLeft').textContent = '-' + MusicBox.fmt(total - el);
  };
  MusicBox.on(({ playing, elapsed, total }) => {
    body.classList.toggle('is-playing', playing);
    $$('[data-play]').forEach(b => b.setAttribute('aria-label', playing ? 'Pausar a música' : 'Tocar a música'));
    if (!seeking) { seek.value = elapsed; paintSeek(elapsed, total); }
    const p = (elapsed / total * 100) + '%';
    $('#miniBar').style.width = p; $('#lyrBar i').style.width = p;
    if (lyricsReady) syncLyrics(elapsed);
  });

  /* fotos do player */
  const PHOTOS = CUSTOM && D.photoList && D.photoList.length
    ? (D.photoList.length > 1 ? D.photoList : D.photoList.concat(D.photoList)).map(p => p.src)
    : ['casal', 'praia', 'cafe', 'show', 'cozinha', 'sofa', 'viagem', 'festa'].map(n => `../assets/img/${n}.jpg`);
  /* troca de foto = carrossel: a nova ENTRA pelo lado (direita para "próxima", esquerda para "anterior") por cima da antiga,
     que fica OPACA por baixo, recua 28% e escurece um pouco. Antes as duas faziam fade de .9s ao mesmo tempo e no meio
     ficavam a ~50% sobre o fundo escuro: dupla exposição com queda de brilho. O fundo desfocado faz o mesmo (a nova acende por
     cima e só então a antiga sai). Só translate/opacity; a nova só anda depois de decodificada (nada de quadro vazio). */
  const npArtEl = $('#npArt'), artImgs = $$('#npArt img'), bgImgs = $$('.np__bg img'); let pi = 0, slot = 0, shuffle = true, swap = null, swapTok = 0, pend = false;
  const SLIDE = { duration: 520, easing: 'cubic-bezier(.32,.72,0,1)' };
  const settle = (prev, prevBg) => { // a antiga sai de cena sem transição (já está coberta) e volta ao ponto de partida do Ken Burns
    [prev, prevBg].forEach(im => { im.style.transition = 'none'; im.classList.remove('is-on'); im.style.zIndex = ''; });
    void prev.offsetWidth; prev.style.transition = prevBg.style.transition = '';
  };
  const setPhoto = (i, dir = 1, dx = 0) => {
    pi = (i + PHOTOS.length) % PHOTOS.length;
    if (swap) swap.finish(); // toque no meio da troca: a anterior vai direto ao fim e a nova parte dali
    if (!pend) slot ^= 1; // outra troca ainda decodificando: reaproveita a mesma imagem escondida (a visível nunca muda de src)
    const next = artImgs[slot], prev = artImgs[slot ^ 1], nextBg = bgImgs[slot], prevBg = bgImgs[slot ^ 1], tok = ++swapTok;
    next.src = nextBg.src = PHOTOS[pi]; pend = true;
    $$('[data-art]').forEach(im => { im.src = PHOTOS[pi]; });
    const go = () => {
      if (tok !== swapTok) return;
      pend = false;
      prev.style.zIndex = prevBg.style.zIndex = ''; // a que entra fica SEMPRE por cima (a da troca anterior ainda tinha z 1)
      next.style.zIndex = nextBg.style.zIndex = 1; next.classList.add('is-on'); nextBg.classList.add('is-on');
      if (reduce) { settle(prev, prevBg); return; }
      const an = [
        next.animate([{ translate: `calc(${dir * 100}% + ${dx}px) 0` }, { translate: '0 0' }], SLIDE),
        prev.animate([{ translate: `${dx}px 0`, opacity: 1 }, { translate: `${-dir * 28}% 0`, opacity: .5 }], SLIDE),
        nextBg.animate([{ opacity: 0 }, { opacity: .8 }], { duration: 600, easing: 'ease-out' })];
      let done = false;
      const end = () => { if (done) return; done = true; if (swap && swap.tok === tok) swap = null; an.forEach(a => a.cancel()); settle(prev, prevBg); };
      swap = { tok, finish: end }; an[0].onfinish = end;
    };
    next.decode ? next.decode().then(go, go) : go();
  };
  const stepPhoto = (dir, dx) => setPhoto(shuffle && dir > 0 ? (pi + 1 + Math.floor(Math.random() * (PHOTOS.length - 1))) % PHOTOS.length : pi + dir, dir, dx);
  $$('[data-photo]').forEach(b => b.addEventListener('click', () => stepPhoto(+b.dataset.photo)));
  // arrastar a foto para o lado também troca (a foto acompanha o dedo; soltou antes de 22% da largura ou devagar, ela volta)
  let drag = null;
  npArtEl.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, dx: 0, on: false }; });
  npArtEl.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; } // gesto vertical: é rolagem / puxar a folha
      if (Math.abs(dx) < 10) return;
      drag.on = true; drag.x += Math.sign(dx) * 10; if (swap) swap.finish();
      try { npArtEl.setPointerCapture(e.pointerId); } catch (_) { /* ponteiro já solto */ }
    }
    drag.dx = e.clientX - drag.x; drag.v = drag.dx / Math.max(1, performance.now() - drag.t);
    artImgs[slot].style.translate = `${drag.dx}px 0`;
  });
  const dragEnd = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; if (!d.on) return;
    npArtEl._moved = performance.now(); const cur = artImgs[slot]; cur.style.translate = '';
    const w = npArtEl.clientWidth, fling = e.type === 'pointerup' && (Math.abs(d.dx) > w * .22 || (Math.abs(d.dx) > 30 && Math.abs(d.v) > .45));
    if (fling) stepPhoto(d.dx < 0 ? 1 : -1, d.dx);
    else if (!reduce) cur.animate([{ translate: `${d.dx}px 0` }, { translate: '0 0' }], { duration: 380, easing: 'cubic-bezier(.32,.72,0,1)' });
  };
  npArtEl.addEventListener('pointerup', dragEnd); npArtEl.addEventListener('pointercancel', dragEnd);
  npArtEl.addEventListener('dragstart', e => e.preventDefault()); // com o mouse, o arrasto nativo da <img> roubava o gesto
  // (parado enquanto a retrospectiva cobre o player: ninguém vê a foto trocar por baixo dos stories)
  setInterval(() => { if (MusicBox.playing && !document.hidden && !drag && $('#np').classList.contains('is-open') && !(window.LCStories && LCStories.state().open)) stepPhoto(1); }, 7000);
  $$('[data-shuffle]').forEach(b => b.addEventListener('click', () => {
    shuffle = !shuffle; $$('[data-shuffle]').forEach(x => { x.classList.toggle('is-on', shuffle); x.setAttribute('aria-pressed', shuffle); });
    toast(shuffle ? 'Fotos em ordem aleatória' : 'Fotos em ordem');
  }));
  const tog = (b, on, off) => b.addEventListener('click', () => { const v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); b.classList.toggle('is-on', v); toast(v ? on : off); });
  tog($('#repeatBtn'), 'A música vai repetir', 'Repetição desligada');
  const likeBtn = $('#likeBtn');
  const burst = (host) => {
    if (reduce) return;
    const b = document.createElement('span'); b.className = 'burst';
    const C = ['#F5C04E', '#FF8FB1', '#fff', '#E11D48'];
    for (let k = 0; k < 10; k++) { const i = document.createElement('i'); i.style.setProperty('--a', (k * 36 + Math.random() * 14) + 'deg'); i.style.setProperty('--c', C[k % 4]); b.appendChild(i); }
    host.appendChild(b); setTimeout(() => b.remove(), 700);
  };
  likeBtn.addEventListener('click', () => {
    const v = likeBtn.getAttribute('aria-pressed') !== 'true'; likeBtn.setAttribute('aria-pressed', v);
    if (v) burst(likeBtn); toast(v ? 'Adicionada às suas curtidas' : 'Removida das curtidas');
  });
  let lastTap = 0; const pop = $('.np__pop');
  $('#npArt').addEventListener('pointerup', (e) => {
    const t = performance.now();
    if (t - (npArtEl._moved || -1e9) < 60) { lastTap = 0; return; } // foi um arrasto de troca de foto, não um toque
    if (t - lastTap < 320) {
      pop.classList.remove('is-on'); void pop.offsetWidth; pop.classList.add('is-on');
      if (likeBtn.getAttribute('aria-pressed') !== 'true') { likeBtn.setAttribute('aria-pressed', 'true'); burst(likeBtn); }
      lastTap = 0;
    } else lastTap = t;
  });
  tog($('#addBtn'), 'Presente guardado', 'Presente removido');
  const share = async () => {
    try { if (navigator.share) await navigator.share({ title: document.title, url: location.href }); else { await navigator.clipboard.writeText(location.href); toast('Link copiado'); } } catch (e) { /* cancelado */ }
  };
  $$('[data-share]').forEach(b => b.addEventListener('click', share));
  $('#dlBtn').addEventListener('click', share);
  [$('#moreBtn'), $('#npMore')].forEach(b => b.addEventListener('click', () => toast('Feito com carinho na Love Cupido')));

  /* ---------- mensagem ---------- */
  const MSG_DEMO = ['Léo, eu não sei escrever bonito,', 'mas sei exatamente o que sinto.', 'Você transformou os meus dias comuns', 'nos meus dias preferidos.', 'Obrigada por cada café, cada risada', 'e cada domingo sem fazer nada.', 'Eu amo o jeito que você me olha', 'quando acha que eu não estou vendo.', 'Eu escolho você hoje,', 'amanhã e em todos os outros dias.', 'Com todo o meu amor,', 'Bia.'];
  // a carta do presente (D.letter.lines, quebrada em linhas curtas pelo adaptador) com a assinatura de quem deu
  const MSG = CUSTOM ? (() => {
    const L = (D.letter.lines || []).slice();
    if (!L.length) L.push(`Com amor, ${D.couple.from}.`);
    else if (!L[L.length - 1].replace(/[.!\s]+$/, '').toLocaleLowerCase('pt-BR').endsWith(D.couple.from.toLocaleLowerCase('pt-BR'))) L.push(`${D.couple.from}.`);
    return L;
  })() : MSG_DEMO;
  const LINE = 5.2;
  document.documentElement.style.setProperty('--ld', LINE + 's');
  const prev = $('#msgPreview'), prevIn = document.createElement('div'); prev.appendChild(prevIn);
  const lyr = $('#lyrLines');
  MSG.forEach((t, i) => {
    const a = document.createElement('p'); a.innerHTML = '<span></span>'; a.firstChild.textContent = t; prevIn.appendChild(a);
    const b = document.createElement('p'); b.innerHTML = '<span></span>'; b.firstChild.textContent = t; b.addEventListener('click', () => MusicBox.seek(i * LINE + .1)); lyr.appendChild(b);
  });
  let curLine = -1;
  lyricsReady = true;
  function syncLyrics(el) {
    const i = Math.min(MSG.length - 1, Math.floor(el / LINE) % (MSG.length + 2));
    if (i === curLine) return; curLine = i;
    const into = Math.max(0, el - i * LINE);
    [prevIn, lyr].forEach(box => [...box.children].forEach((p, n) => {
      const on = n === i; p.classList.toggle('is-past', n < i);
      if (on) { p.classList.remove('is-on'); p.firstChild.style.animationDelay = (-into).toFixed(2) + 's'; void p.offsetWidth; p.classList.add('is-on'); } else p.classList.remove('is-on');
    }));
    const a = prevIn.children[Math.max(0, i - 1)]; prevIn.style.transform = `translateY(${-a.offsetTop}px)`;
    const b = lyr.children[i]; if ($('#lyr').classList.contains('is-open')) lyr.scrollTo({ top: b.offsetTop - lyr.clientHeight * .3, behavior: reduce ? 'auto' : 'smooth' });
  }

  syncLyrics(0);

  /* ---------- sheets ---------- */
  const stack = [];
  const openSheet = (el) => {
    if (stack.includes(el)) return;
    el._focus = document.activeElement; stack.push(el);
    $('#app').style.transformOrigin = `50% ${scrollY + innerHeight / 2}px`;
    el.classList.add('is-open'); el.setAttribute('aria-hidden', 'false'); body.style.overflow = 'hidden'; body.classList.add('has-sheet');
    el.dispatchEvent(new CustomEvent('sheet:open'));
    const f = $('[data-close-sheet]', el); f && setTimeout(() => f.focus({ preventScroll: true }), 80);
  };
  const closeSheet = (el = stack[stack.length - 1]) => {
    if (!el) return; stack.splice(stack.indexOf(el), 1);
    if (el === np) endFlight(); // fechou no meio do voo da capa: o clone não fica órfão na tela
    el.classList.remove('is-open'); el.setAttribute('aria-hidden', 'true');
    if (el === np && np.classList.contains('is-zoom')) modeT = setTimeout(() => { if (!stack.includes(np)) setMode(false); }, 340);
    if (!stack.length) { body.style.overflow = ''; body.classList.remove('has-sheet'); }
    el._focus && el._focus.focus({ preventScroll: true });
  };
  LC.openSheet = openSheet; LC.closeSheet = closeSheet; LC.stack = stack;
  $$('[data-close-sheet]').forEach(b => b.addEventListener('click', () => closeSheet(b.closest('.sheet'))));
  // com a retrospectiva aberta por cima, o Esc é dela (fecha só os stories; a folha de baixo continua aberta)
  const storiesOpen = () => !!(window.LCStories && LCStories.state().open);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !e.lcStories && !storiesOpen() && stack.length) closeSheet(); });

  const np = $('#np'), npScroll = $('#npScroll');
  /* miniatura -> arte do player (FLIP, só transform). O clone já nasce na caixa FINAL da arte e parte encolhido sobre a
     miniatura. A caixa final é a de layout, sem o scale(.94) do estado "pausado": antes media-se a arte ainda encolhida
     e o clone pousava 21px menor, com um salto na troca. */
  let flight = null;
  const endFlight = () => {
    if (!flight) return;
    const { c, art, an, src } = flight; flight = null;
    an.cancel(); c.remove(); art.style.visibility = ''; art.style.transition = ''; src.classList.remove('is-flying');
  };
  /* morph: da CAPA da playlist (mosaico de 4 fotos + rótulo) o clone leva o mosaico e o rótulo, e a foto atual do player
     acende por cima no meio do voo: a capa "vira" a arte, em vez de uma foto diferente surgir do nada no lugar dela */
  const fly = (src, morph) => {
    if (reduce || !src || flight || stack.includes(np)) return;
    const art = $('#npArt'), a = src.getBoundingClientRect(), sh = np.getBoundingClientRect(), r = art.getBoundingClientRect();
    const k = new DOMMatrixReadOnly(getComputedStyle(art).transform).a || 1;
    const w = r.width / k, h = r.height / k;
    if (!w || !h || !a.width) return;
    const left = r.left + (r.width - w) / 2, top = r.top - sh.top + (r.height - h) / 2;
    let c, o0 = 1, to = null;
    if (morph) {
      c = document.createElement('div'); c.className = 'flyer flyer--cover';
      [...src.children].forEach(n => c.appendChild(n.cloneNode(true)));
      const sm = $('.pl__label small', src); if (sm && getComputedStyle(sm).display === 'none') $('.pl__label small', c).remove();
      c.style.setProperty('--p', src.style.getPropertyValue('--p') || '0');
      o0 = +getComputedStyle(src).opacity;
      to = document.createElement('img'); to.className = 'flyer__to'; to.src = artImgs[slot].src; to.alt = ''; c.appendChild(to);
    } else { c = document.createElement('img'); c.className = 'flyer'; c.src = artImgs[slot].src; c.alt = ''; }
    Object.assign(c.style, { left: left + 'px', top: top + 'px', width: w + 'px', height: h + 'px' });
    body.appendChild(c);
    // a arte some durante o voo e já espera no tamanho final (sem a transição de escala do play); a origem "decola"
    // (opacidade 0, não visibility, para não tirar o foco do botão tocado)
    art.style.visibility = 'hidden'; art.style.transition = 'none'; src.classList.add('is-flying');
    const an = c.animate(
      [{ transform: `translate(${a.left - left}px,${a.top - top}px) scale(${a.width / w},${a.height / h})`, opacity: o0 }, { transform: 'none', opacity: 1 }],
      { duration: 560, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'both' });
    if (to) to.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 90, easing: 'ease-in-out', fill: 'both' });
    flight = { c, art, an, src };
    an.onfinish = () => {
      if (!flight || flight.c !== c) return;
      flight = null;
      // troca: a arte aparece por baixo e o clone (já sem sombra, para não dobrar a dela) apaga em 120ms
      art.style.visibility = ''; c.style.boxShadow = 'none'; src.classList.remove('is-flying');
      const out = c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'linear', fill: 'forwards' });
      out.onfinish = out.oncancel = () => c.remove();
      requestAnimationFrame(() => { art.style.transition = ''; });
    };
  };
  /* modo "zoom" (aberto pela capa): a folha não sobe, ela acende (.26s) enquanto a capa voa e vira a arte; fecha apagando
     (.3s), o par da abertura. Da faixa e do mini player continua a folha subindo com a miniatura voando. A troca de modo é
     feita sem transição, com a folha fechada e invisível. */
  let modeT = 0;
  const setMode = zoom => {
    clearTimeout(modeT);
    if (np.classList.contains('is-zoom') === zoom) return;
    np.style.transition = 'none'; np.classList.toggle('is-zoom', zoom); void np.offsetWidth; np.style.transition = '';
  };
  $$('[data-open-np]').forEach(b => b.addEventListener('click', () => {
    const to = b.dataset.openNp, cover = to === '';
    if (!stack.includes(np)) {
      if (to === 'top' || cover) npScroll.scrollTop = 0;
      setMode(cover && !reduce);
      if (to === 'top' || cover) fly(cover ? b : $('img', b), cover);
    }
    openSheet(np);
    if (!MusicBox.playing && (to === 'top' || to === '')) MusicBox.play();
    const target = to && to !== 'top' ? $('#' + to) : null;
    requestAnimationFrame(() => npScroll.scrollTo({ top: target ? target.offsetTop - 70 : 0, behavior: 'auto' }));
  }));
  $$('[data-open-lyrics]').forEach(b => b.addEventListener('click', () => { openSheet($('#lyr')); if (!MusicBox.playing) MusicBox.play(); curLine = -1; }));
  $$('[data-open-club]').forEach(b => b.addEventListener('click', () => openSheet($('#club'))));

  /* ---------- retrospectiva (stories: js/stories/player.js, carregado depois deste arquivo) ----------
     Todo [data-open-retro] e o endereço #retrospectiva abrem o player de stories por cima do presente. O player
     trava a rolagem e a devolve, devolve o foco ao botão que abriu e usa a MESMA caixinha de música da página: se ela
     já tocava, os stories a adotam (som ligado) e ela segue tocando depois de fechar; o botão de som dos stories
     pausa/retoma essa música (e os efeitos). Aberto pelo endereço, sem gesto ainda, a música espera o primeiro toque. */
  let retroByHash = false;
  const openRetro = (from) => {
    const L = window.LCStories;
    if (!L) { toast('A retrospectiva ainda está carregando…'); return; }
    if (L.state().open) return;
    L.open({
      from: from || $('.tr[data-open-retro]'),
      onClose: () => {
        // aberto pelo endereço: tira o #retrospectiva (recarregar não reabre; um novo link para ele volta a funcionar)
        if (retroByHash && location.hash === '#retrospectiva') history.replaceState(null, '', location.pathname + location.search);
        retroByHash = false;
      }
    });
  };
  $$('[data-open-retro]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); openRetro(b); }));
  const retroFromHash = () => { if (location.hash === '#retrospectiva') { retroByHash = true; openRetro(); } };
  addEventListener('hashchange', retroFromHash);
  if (location.hash === '#retrospectiva') {
    // o player é carregado depois deste script: espera o documento terminar e a página pintar
    const go = () => setTimeout(retroFromHash, 300);
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', go, { once: true }); else go();
  }
  LC.openRetro = openRetro;

  // cards aparecem conforme a rolagem
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { root: npScroll, threshold: .12 });
  $$('.card').forEach(c => io.observe(c));

  // arrastar pra baixo fecha o player
  let sy = null;
  np.addEventListener('touchstart', e => { sy = npScroll.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  np.addEventListener('touchmove', e => {
    if (sy === null) return;
    if (drag && drag.on) { sy = null; np.style.transition = ''; np.style.transform = ''; return; } // o dedo está trocando a foto
    const dy = e.touches[0].clientY - sy; if (dy > 0 && npScroll.scrollTop <= 0) { np.style.transition = 'none'; np.style.transform = `translateY(${dy}px)`; } }, { passive: true });
  np.addEventListener('touchend', e => { if (sy === null) return; const dy = e.changedTouches[0].clientY - sy; np.style.transition = ''; np.style.transform = ''; if (dy > 130) { np.classList.remove('is-zoom'); closeSheet(np); } sy = null; }); // puxada: desce dali, mesmo se abriu pela capa

  /* ---------- cabeçalho que encolhe com a rolagem ---------- */
  const cover = $('.pl__cover'), topbar = $('#topbar'), stick = $('#stick'), title = $('.pl__title');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY, cb = cover.offsetTop + cover.offsetHeight, k = v => Math.max(0, Math.min(1, v));
    const p = k(y / cb);
    // a capa encolhe, atrasa um pouco (parallax de 15%: o pé dela nunca alcança o título) e some; o rótulo some antes (--p)
    if (!reduce) { cover.style.scale = (1 - p * .2).toFixed(3); cover.style.translate = `0 ${(p * cb * .15).toFixed(1)}px`; }
    cover.style.opacity = k(1 - p * 1.25).toFixed(3);
    cover.style.setProperty('--p', p.toFixed(3));
    cover.style.pointerEvents = p > .6 ? 'none' : '';
    topbar.style.setProperty('--tb', k((y - cb * .55) / (cb * .4)).toFixed(3));
    // o título da barra só entra depois que o título grande saiu E a barra já está opaca (cb * .95): no celular deitado o
    // título grande nasce ao lado do botão de voltar, e a conta antiga já mostrava o da barra por cima dele com a página parada
    topbar.style.setProperty('--tt', k((y - Math.max(title.offsetTop + title.offsetHeight - 64, cb * .95)) / 40).toFixed(3));
    stick.classList.toggle('is-stuck', stick.getBoundingClientRect().top <= 66.5);
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll); onScroll();

  /* ---------- clube ---------- */
  const d = days();
  const MARCOS = [[30, '1º', 'Primeiro mês'], [100, '100', '100 dias'], [365, '1', 'Um ano'], [500, '500', '500 dias'], [730, '2', 'Dois anos'], [1000, '1K', 'Mil dias'], [1095, '3', 'Três anos'], [1826, '5', 'Cinco anos'], [3652, '10', 'Dez anos']];
  const COLORS = ['#F5C04E', '#FF8FB1', '#7BE0B5', '#FFF3E4', '#FF6B4A', '#B79CFF'];
  const ul = $('#marcos'); let got = 0;
  MARCOS.forEach(([n, big, label], i) => {
    const ok = d >= n; if (ok) got++;
    const li = document.createElement('li'); li.style.setProperty('--i', i);
    if (!ok) li.className = 'is-locked';
    li.innerHTML = `<span class="seal" style="--c:${COLORS[i % COLORS.length]};--r:${[-7, 5, -3, 8, -5, 4][i % 6]}deg">${ok ? big : '<svg><use href="#i-lock"/></svg>'}</span><small>${label}</small>`;
    ul.appendChild(li);
  });
  $$('[data-club-n]').forEach(e => { e.textContent = got; });
  // cabeçalho do clube: transparente no topo, fundo opaco assim que o conteúdo passa por baixo do título
  const clubScroll = $('#club .club__scroll');
  clubScroll.addEventListener('scroll', () => clubScroll.classList.toggle('is-scrolled', clubScroll.scrollTop > 8), { passive: true });
  const idc = $('#idcard'), hero = idc.closest('.club__hero');
  const tilt = (x, y) => { const r = hero.getBoundingClientRect(); const px = (x - r.left) / r.width - .5, py = (y - r.top) / r.height - .5; idc.style.setProperty('--ry', (px * 22) + 'deg'); idc.style.setProperty('--rx', (-py * 16) + 'deg'); idc.style.setProperty('--sx', (100 - (px + .5) * 100) + '%'); };
  hero.addEventListener('pointermove', e => tilt(e.clientX, e.clientY));
  hero.addEventListener('pointerleave', () => { idc.style.setProperty('--ry', '0deg'); idc.style.setProperty('--rx', '0deg'); idc.style.setProperty('--sx', '120%'); });
})();
