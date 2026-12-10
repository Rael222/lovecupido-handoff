(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* dados do presente: window.LCStoriesData — js/stories/data.js (exemplo ゆい & はると) ou, com um config de cliente,
     js/gift/adapter.js (instalado pela casca antes deste arquivo). D.custom = presente de cliente: a casca (escrita
     para o exemplo) é reescrita com os dados dele; o exemplo continua exatamente como está no HTML. */
  const D = window.LCStoriesData || null;
  const CUSTOM = !!(D && D.custom);
  // instante real do dia 1 (fuso da cidade escolhida) no presente de cliente; no exemplo, o mesmo relógio local de sempre
  const START = (CUSTOM && (D.startInstant || (D.dayOne && D.dayOne.instant))) || new Date(2023, 2, 14, 21, 30);
  const TZ = CUSTOM && D.dayOne && D.dayOne.tzName && window.LCGiftDerive ? D.dayOne.tzName : null;
  const body = document.body;
  document.documentElement.classList.add('hub-js'); // revelações/carimbos só escondem o estado inicial com o JS vivo
  const nf = n => n.toLocaleString('ja-JP');
  const NAMES = CUSTOM ? `${D.couple.from} ＆ ${D.couple.to}` : 'ゆい ＆ はると';
  const YEAR = CUSTOM ? D.year : 2026;
  if (CUSTOM) personalizeShell(D);

  function personalizeShell(D) {
    const c = D.couple, from = c.from || '', to = c.to || '';
    const txt = (sel, v, all) => (all ? $$(sel) : [$(sel)]).forEach(e => { if (e) e.textContent = v; });
    const ph = role => (D.photos && (D.photos[role] || D.photos.casal)) || null;
    const img = (el, role, alt) => { const p = ph(role); if (!el || !p) return; el.src = p.src; if (p.focus) el.style.objectPosition = p.focus; if (alt) el.alt = p.alt || `${from}と${to}`; };
    const long = NAMES.length > 14, shortNames = long ? `${Array.from(from).slice(0, 6).join('')} ＆ ${Array.from(to).slice(0, 6).join('')}` : NAMES;   // capa e mini player têm pouco espaço
    const kj = (c.kanji && c.kanji.length ? c.kanji : [from[0], to[0]]).map(String);
    const ENR = D.enabled || {};
    // capítulos da retrospectiva (capas de capítulo ativas, como o player renumera): 9 no exemplo → 全九章
    const chapters = 1 + ['timeline', null, 'secrets', null, 'places', null, 'wheel', 'christmas'].filter(k => !k || ENR[k] !== false).length;
    const kn = n => (window.LCKit && LCKit.kanjiNum ? LCKit.kanjiNum(n) : D.fmt.kanji ? D.fmt.kanji(n) : String(n));
    const len = String(D.song.length || '3:00').split(':');
    const sinceDay = `${D.fmt.longWd ? D.fmt.longWd(D.start) : D.fmt.long(D.start)}`;
    document.title = `${to}へ、愛をこめて — ${from}より | Love Cupido`;
    txt('.topbar__t', `ぜんぶ、${to}へ`);
    $$('.pl__grid img').forEach((e, i) => img(e, ['casal', 'praia', 'show', 'selfie'][i]));
    // 印鑑 (結・陽 no exemplo): os dois caracteres de couple.kanji; 1 caractere por selo (2 caracteres ficam menores)
    $$('.seal-yh').forEach(s => { const is = $$('i', s); is.forEach((e, i) => { if (kj[i] != null) { e.textContent = kj[i]; e.classList.toggle('is-2', Array.from(kj[i]).length > 1); if (Array.from(kj[i]).length > 1) e.style.fontSize = '.62em'; } }); });
    $$('.tr__stamp i').forEach(e => { e.textContent = Array.from(kj[0])[0]; });
    txt('.pl__label b', shortNames);
    const tt = $$('.pl__title span'); if (tt[1]) { tt[1].textContent = ''; const em = document.createElement('em'); em.textContent = to; tt[1].appendChild(em); tt[1].appendChild(document.createTextNode('への')); }
    txt('.pl__sub', `${from}が選んだ音楽と、写真と、言葉。ふたりの物語を、ひとつのプレイリストに。`);
    $$('.pl__for img').forEach((e, i) => img(e, ['selfie', 'cafe'][i]));
    txt('.pl__for b', `${to}のために`);
    txt('.pl__meta', `${from}からの贈りもの · 1曲 · ${+len[0] || 0}分${String(+len[1] || 0).padStart(2, '0')}秒`);
    const tr = $$('.tracks .tr');
    if (tr[0]) { img($('img', tr[0]), 'casal'); const b = $('.tr__t b', tr[0]); b.lastChild.textContent = D.song.title; txt('.tr--song small', D.song.artist || 'ふたりの歌'); }
    if (tr[1]) img($('img', tr[1]), 'praia');
    if (tr[2]) { img($('img', tr[2]), 'cozinha'); $('b', tr[2]).textContent = `${from}からの手紙`; $('small', tr[2]).textContent = `${to}へ、心をこめて`; }
    if (tr[3]) $('small', tr[3]).textContent = D.club.name;
    $$('.tr__thumb--retro b').forEach(e => { e.textContent = String(D.year); });
    const rb = $('.retrocard h2 b'); if (rb) { rb.setAttribute('aria-label', String(D.year)); rb.innerHTML = String(D.year).split('').map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join(''); }
    if (tr[4]) { $('.tr__t b', tr[4]).textContent = `ふたりのふりかえり ${D.year}`; $('small', tr[4]).textContent = `全${kn(chapters)}章のストーリー`; }
    txt('.plfoot b', `${sinceDay}から`);
    const fp = $$('.plfoot p');
    if (fp[0]) fp[0].textContent = `全${$$('.tracks > li').length}トラック · ${D.dayOne.place}より`;
    if (fp[1]) fp[1].textContent = `℗ ${D.year} ${NAMES}`;
    img($('.mini__open img'), 'casal'); txt('.mini__open b', D.song.title); txt('.mini__open small', shortNames);
    txt('.np__top b', D.song.playlist);
    $$('.np__bg img').forEach((e, i) => img(e, ['casal', 'praia'][i]));
    $$('#npArt img').forEach((e, i) => img(e, ['casal', 'praia'][i], i === 0));
    txt('.np__head b', D.song.title); txt('.np__head small', D.song.artist || 'ふたりの歌');
    const sk = $('#seek'); if (sk && D.song.seconds) { sk.max = D.song.seconds; $('#tLeft').textContent = '-' + len.join(':'); }
    img($('.about__photo img'), 'selfie', true);
    const h3 = $('.about__body h3'); if (h3) { h3.textContent = ''; h3.append(from + ' '); const sm = document.createElement('small'); sm.textContent = '＆'; h3.append(sm, ' ' + to); }
    txt('.about__hd p', `${sinceDay}${D.dayOne.time ? D.dayOne.time : ''}から`);
    txt('.about__note', D.dayOne.detail ? `はじまりは${D.dayOne.venue || D.dayOne.place}。${D.dayOne.detail}` : `はじまりは${D.dayOne.venue || D.dayOne.place}。`);
    txt('#msg header h2', `${from}からの手紙`);
    txt('.clubcard__txt h2', D.club.name);
    const lan = `${D.club.name}・LOVE CUPIDO・`;
    $$('.lanyard i').forEach(e => { e.textContent = lan.repeat(e.parentNode.classList.contains('lanyard--big') ? 3 : 2); });
    $$('.idcard img').forEach(e => img(e, 'casal', true));
    $$('.idcard b').forEach(e => { e.textContent = NAMES; });
    $$('.idcard p span').forEach(s => {
      const i = $('i', s); if (!i) return; const k = i.textContent;
      const v = k === '入会日' ? D.club.since : k === '区分' ? D.club.category : k === '有効期限' ? D.club.validity : null;
      if (v != null) { s.textContent = ''; s.appendChild(i); s.appendChild(document.createTextNode(v)); }
    });
    txt('.idcard--big footer span', D.club.number);
    const rh = $$('.retrocard header > span'); if (rh[0]) rh[0].lastChild.textContent = NAMES; if (rh[1]) rh[1].textContent = `全${kn(chapters)}章`;
    img($('.retrocard__vinyl img'), 'casal');
    txt('#lyr header b', `${from}からの手紙`); txt('#lyr header small', `${from}から、${to}へ`); $('#lyr').setAttribute('aria-label', `${from}からの手紙`);
    txt('#club header b', D.club.name); $('#club').setAttribute('aria-label', D.club.name);
    if (ENR.club === false) {   // 会員証 desligado no editor: some a faixa e o cartão do clube
      $$('.tracks .tr[data-open-club]').forEach(b => { b.closest('li').hidden = true; });
      $$('.clubcard').forEach(e => { e.hidden = true; });
      if (fp[0]) fp[0].textContent = `全${$$('.tracks > li').filter(li => !li.hidden).length}トラック · ${D.dayOne.place}より`;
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
  // relógio de parede: no presente de cliente, o do fuso da cidade do dia 1 (LCGiftDerive.wallClock); no exemplo, o local
  const wall = (t) => {
    if (TZ) { const w = LCGiftDerive.wallClock(t, TZ); return { Y: w.y, M: w.m - 1, D: w.d, h: w.h, mi: w.mi, s: w.s }; }
    return { Y: t.getFullYear(), M: t.getMonth(), D: t.getDate(), h: t.getHours(), mi: t.getMinutes(), s: t.getSeconds() };
  };
  const W0 = wall(START);
  const diff = () => {
    const nw = wall(new Date());
    if (Date.now() < +START) return { y: 0, mo: 0, d: 0, h: 0, mi: 0, s: 0 };
    let y = nw.Y - W0.Y, mo = nw.M - W0.M, d = nw.D - W0.D;
    let h = nw.h - W0.h, mi = nw.mi - W0.mi, s = nw.s - W0.s;
    if (s < 0) { s += 60; mi--; } if (mi < 0) { mi += 60; h--; } if (h < 0) { h += 24; d--; }
    if (d < 0) { d += new Date(nw.Y, nw.M, 0).getDate(); mo--; } if (mo < 0) { mo += 12; y--; }
    return { y, mo, d, h, mi, s };
  };
  const pl = (n, unit) => `${nf(n)}${unit}`; // 助数詞: 3年 · 8か月 · 22日
  // presente de cliente que começou há pouco: sem "0年0か月"; dia 1 = 今日から
  const joinParts = (t) => { const p = [[t.y, '年'], [t.mo, 'か月'], [t.d, '日']].filter(x => x[0] > 0).map(x => pl(x[0], x[1])); return p.length ? p.join('') : '今日から'; };
  const days = () => Math.max(0, Math.floor((Date.now() - START) / 864e5));
  const cells = Object.fromEntries($$('[data-c]').map(e => [e.dataset.c, e]));
  const tickCounter = () => {
    const t = diff();
    for (const k in t) { const el = cells[k], v = String(t[k]); if (el && el.textContent !== v) { el.textContent = v; if (!reduce) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); } } }
    const together = CUSTOM ? joinParts(t) : `${pl(t.y, '年')}${pl(t.mo, 'か月')}${pl(t.d, '日')}`;
    $$('[data-together]').forEach(e => { e.textContent = together; });
    $$('[data-minutes]').forEach(e => { e.textContent = nf(Math.max(0, Math.floor((Date.now() - START) / 6e4))) + '分、いっしょに'; });
    return t;
  };
  const t0 = tickCounter(); setInterval(tickCounter, 1000);
  $$('[data-days]').forEach(e => { e.textContent = nf(days()) + '日'; });
  $$('[data-club-years]').forEach(e => { e.textContent = CUSTOM && !t0.y ? joinParts({ y: 0, mo: t0.mo, d: t0.mo ? 0 : t0.d }) : pl(t0.y, '年'); });
  const together0 = CUSTOM ? joinParts(t0) : `${pl(t0.y, '年')}${pl(t0.mo, 'か月')}${pl(t0.d, '日')}`;
  const band = `${NAMES}　❀　${together0}　❀　${nf(Math.max(0, Math.floor((Date.now() - START) / 6e4)))}分　❀　ふたりのふりかえり ${YEAR}　❀　`;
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
  seek.addEventListener('input', () => { seeking = true; paintSeek(+seek.value, 182); });
  seek.addEventListener('change', () => { MusicBox.seek(+seek.value); seeking = false; });
  const paintSeek = (el, total) => {
    seek.style.setProperty('--p', (el / total * 100) + '%');
    $('#tNow').textContent = MusicBox.fmt(el); $('#tLeft').textContent = '-' + MusicBox.fmt(total - el);
  };
  MusicBox.on(({ playing, elapsed, total }) => {
    body.classList.toggle('is-playing', playing);
    $$('[data-play]').forEach(b => b.setAttribute('aria-label', playing ? '一時停止' : '再生'));
    if (!seeking) { seek.value = elapsed; paintSeek(elapsed, total); }
    const p = (elapsed / total * 100) + '%';
    $('#miniBar').style.width = p; $('#lyrBar i').style.width = p;
    if (lyricsReady) syncLyrics(elapsed);
  });

  /* fotos do player */
  const PHOTOS = CUSTOM && D.photoList && D.photoList.length
    ? (D.photoList.length > 1 ? D.photoList : D.photoList.concat(D.photoList)).map(p => p.src)   // fotos do cliente, na ordem dele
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
    toast(shuffle ? '写真をシャッフルで表示' : '写真を順番に表示');
  }));
  const tog = (b, on, off) => b.addEventListener('click', () => { const v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); b.classList.toggle('is-on', v); toast(v ? on : off); });
  tog($('#repeatBtn'), 'リピート再生：オン', 'リピート再生：オフ');
  const likeBtn = $('#likeBtn');
  const burst = (host) => {
    if (reduce) return;
    const b = document.createElement('span'); b.className = 'burst';
    const C = ['#C9A24A', '#F1BCC6', '#FBF8F1', '#D9452B'];
    for (let k = 0; k < 10; k++) { const i = document.createElement('i'); i.style.setProperty('--a', (k * 36 + Math.random() * 14) + 'deg'); i.style.setProperty('--c', C[k % 4]); b.appendChild(i); }
    host.appendChild(b); setTimeout(() => b.remove(), 700);
  };
  likeBtn.addEventListener('click', () => {
    const v = likeBtn.getAttribute('aria-pressed') !== 'true'; likeBtn.setAttribute('aria-pressed', v);
    if (v) burst(likeBtn); toast(v ? 'お気に入りに追加しました' : 'お気に入りから外しました');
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
  tog($('#addBtn'), '贈りものを保存しました', '保存を取り消しました');
  const share = async () => {
    try { if (navigator.share) await navigator.share({ title: document.title, url: location.href }); else { await navigator.clipboard.writeText(location.href); toast('リンクをコピーしました'); } } catch (e) { /* cancelado */ }
  };
  $$('[data-share]').forEach(b => b.addEventListener('click', share));
  $('#dlBtn').addEventListener('click', share);
  [$('#moreBtn'), $('#npMore')].forEach(b => b.addEventListener('click', () => toast('Love Cupido で、心をこめてつくりました')));

  /* ---------- mensagem ---------- */
  // 手紙: d.letter.lines (画面32 と同じ文面)。贈りものの手紙は、最後の行が贈り主の名前でなければ署名を足す
  const MSG_DEMO = ['はるとへ。きれいな言葉は書けないけれど、', 'この気持ちだけは、ちゃんとわかってる。', 'あなたは、なんでもない毎日を', 'いちばん好きな毎日に変えてくれた。',
    'コーヒーも、笑い声も、', '何もしない日曜日も、ぜんぶありがとう。', 'わたしが見てないと思ってるときの', 'あなたのまなざしが、大好き。',
    '今日も、明日も、', 'これから先のどの日も、あなたを選ぶよ。', 'ありったけの愛をこめて', 'ゆい'];
  const MSG = CUSTOM ? (() => {
    const L = (D.letter.lines || []).slice(), from = D.couple.from || '';
    if (!L.length) L.push(`愛をこめて、${from}`);
    else if (from && !L[L.length - 1].replace(/[。.！!\s]+$/, '').endsWith(from)) L.push(from);
    return L;
  })() : (D && D.letter && D.letter.lines && D.letter.lines.length ? D.letter.lines : MSG_DEMO);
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
    if (!L) { toast('ふりかえりを準備しています…'); return; }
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

  /* ---------- motion v2 ---------- */
  // contadores do card "ふたりのこと" entram um a um (escada) quando o card aparece
  $$('.count > div').forEach((el, i) => { el.classList.add('stg'); el.style.setProperty('--i', 2 + i); });
  // carimbos 結・陽 e revelações (.rv) acontecem quando entram na tela — também dentro das folhas (root = viewport)
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add(e.target.classList.contains('seal-yh') ? 'is-pressed' : 'is-in'); seen.unobserve(e.target);
  }), { threshold: .35 });
  // .rv-ink nasce recortado (quase sem área visível): observador próprio com limiar 0
  const seenInk = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); seenInk.unobserve(e.target); } }), { threshold: 0 });
  $$('.seal-yh, .rv').forEach(el => {
    if (reduce) el.classList.add(el.classList.contains('seal-yh') ? 'is-pressed' : 'is-in');
    else (el.classList.contains('rv-ink') ? seenInk : seen).observe(el);
  });
  // laços ambientes (pétalas, 青海波, disco, crachá) param fora da tela e com a aba escondida
  const live = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-off', !e.isIntersecting)), { threshold: 0 });
  $$('.pl, .clubcard, .retrocard').forEach(el => live.observe(el));
  document.addEventListener('visibilitychange', () => body.classList.toggle('hub-hidden', document.hidden));
  // toque: uma gota de tinta se espalha a partir do dedo (faixas, botões, livro, mini player)
  if (!reduce) addEventListener('pointerdown', e => {
    const host = e.target.closest && e.target.closest('.tr, .pill, .plfoot__book, .mini__open');
    if (!host || e.button) return;
    const r = host.getBoundingClientRect(), ink = document.createElement('i');
    ink.className = 'hub-ink';
    ink.style.cssText = `--x:${e.clientX - r.left}px;--y:${e.clientY - r.top}px;--r:${Math.hypot(r.width, r.height) * 2}px`;
    host.appendChild(ink); setTimeout(() => ink.remove(), 760);
  }, { passive: true, capture: true });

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
  // js/stories/data.js の milestones と同じ (御朱印帳の印)
  const UNIT = { 30: 'か月', 365: '周年', 730: '周年', 1095: '周年', 1826: '周年', 3652: '周年' };
  const MARCOS = (D && D.milestones && D.milestones.length ? D.milestones : [{ days: 30, big: '1', label: 'はじめての1か月' }, { days: 100, big: '100', label: '100日' }, { days: 365, big: '1', label: '1周年' }, { days: 500, big: '500', label: '500日' }, { days: 730, big: '2', label: '2周年' }, { days: 1000, big: '千', label: '1000日' }, { days: 1095, big: '3', label: '3周年' }, { days: 1826, big: '5', label: '5周年' }, { days: 3652, big: '10', label: '10周年' }])
    .map(m => [m.days, m.big, UNIT[m.days] || '日', m.label]);
  const COLORS = ['#C8321E', '#C1272D', '#1D4E7E', '#B8892E', '#7E2635', '#1B2A4E']; // 印泥 · 紅 · 藍 · 金 · 蘇芳 · 紺
  const ul = $('#marcos'); let got = 0;
  MARCOS.forEach(([n, big, unit, label], i) => {
    const ok = d >= n; if (ok) got++;
    const li = document.createElement('li'); li.style.setProperty('--i', i);
    if (!ok) li.className = 'is-locked';
    li.innerHTML = `<span class="seal" style="--c:${COLORS[i % COLORS.length]};--r:${[-6, 4, -3, 7, -5, 3][i % 6]}deg">${ok ? `<b>${big}</b><i>${unit}</i>` : '<svg><use href="#i-lock"/></svg>'}</span><small>${label}</small>`;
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
