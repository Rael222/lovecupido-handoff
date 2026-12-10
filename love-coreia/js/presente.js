(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* 선물 데이터: window.LCStoriesData (예시 = js/stories/data.js의 하린 & 도윤, 구매자 선물 = js/gift/adapter.js가 설치, custom: true).
     예시일 때(!CUSTOM)는 이 페이지에 손으로 쓴 내용 그대로, 구매자 선물이면 personalizeShell(D)이 전부 D로 다시 쓴다. */
  const D = window.LCStoriesData || null;
  const CUSTOM = !!(D && D.custom);
  // START = 실제 순간 (분 계산용), START_WALL = 그 도시의 벽시계 (날짜·요일·몇 일째 표시용). 예시는 둘 다 기존 값 그대로
  const START = CUSTOM ? (D.startInstant || D.start) : new Date(2023, 2, 14, 21, 30);
  const START_WALL = CUSTOM ? D.start : START;
  const G = window.LCGiftDerive, TZ = CUSTOM && D.dayOne && D.dayOne.tz;
  const nowWall = () => {   // 지금, 그 도시의 벽시계 (예시는 기존처럼 이 기기의 시계)
    if (!CUSTOM || !G || !TZ) return new Date();
    const w = G.wallClock(new Date(), TZ); return new Date(w.y, w.m - 1, w.d, w.h, w.mi, w.s);
  };
  const body = document.body;
  const nf = n => n.toLocaleString('ko-KR');
  // 한국식 날짜: 사귄 날이 1일 (N일 = 시작일 + N-1일), 요일·오전/오후는 한국어
  const DAY = 864e5, pad = n => String(n).padStart(2, '0');
  const WD = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  const midnight = dt => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const dayNo = (dt = nowWall()) => Math.max(1, Math.round((midnight(dt) - midnight(START_WALL)) / DAY) + 1);
  const ampm = dt => { const h = dt.getHours(), m = dt.getMinutes(); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${m ? ' ' + m + '분' : ''}`; };
  const longD = dt => `${dt.getFullYear()}년 ${dt.getMonth() + 1}월 ${dt.getDate()}일`;
  const shortD = dt => `${String(dt.getFullYear()).slice(2)}.${pad(dt.getMonth() + 1)}.${pad(dt.getDate())}`;
  const markDate = m => m.years ? new Date(START_WALL.getFullYear() + m.years, START_WALL.getMonth(), START_WALL.getDate(), 12)
    : new Date(START_WALL.getFullYear(), START_WALL.getMonth(), START_WALL.getDate() + m.days - 1, 12);
  // 조사: kit.js(LCKit.kr.josa)는 이 파일 다음에 로드되므로 작은 로컬 판 (받침 = (code-0xAC00)%28 > 0, 한글이 아니면 받침 없음으로)
  const josa = (word, pair) => {
    const w = String(word), c = w.charCodeAt(w.length - 1), has = c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 > 0, p = pair.split('/');
    return w + (has ? p[0] : p[1]);
  };
  const subj = n => josa(n, '이가/가');   // 하린이가 / 지우가
  // 꺼진 챕터 (js/stories/player.js의 CH_OF와 같은 표): 화면 수와 장 수를 셀 때
  const CH_OF = { s01: 'quiz', s10: 'timeline', s11: 'timeline', s14: 'secrets', s15: 'secrets', s18: 'places', s19: 'places',
    s22: 'wheel', s23: 'wheel', s24: 'christmas', s25: 'christmas', s29: 'club', s31: 'board', s33: 'credits' };
  const ENR = (CUSTOM && D.enabled) || {};
  const isOn = id => { const c = CH_OF[id]; return !c || ENR[c] !== false; };
  const STORY_N = Array.from({ length: 36 }, (_, i) => 's' + pad(i)).filter(isOn).length;
  const CHAPTER_N = ['s10', 's12', 's14', 's16', 's18', 's20', 's22', 's24'].filter(isOn).length;
  // 구매자 선물: 0인 단위는 빼고 ("1년 3개월 5일", 첫날은 "오늘부터 1일") — d.n.together와 같은 규칙
  const joinParts = t => [[t.y, '년'], [t.mo, '개월'], [t.d, '일']].filter(x => x[0] > 0).map(x => nf(x[0]) + x[1]).join(' ') || '오늘부터 1일';

  if (CUSTOM) personalizeShell(D);

  function personalizeShell(D) {
    const c = D.couple, from = c.from || '', to = c.to || '', names = c.names || `${from} & ${to}`;
    const first = n => String(n).trim().split(/\s+/)[0];
    const long = names.length > 22, shortNames = long ? `${first(from)} & ${first(to)}` : names;   // 커버·미니 플레이어는 자리가 좁다
    const txt = (sel, v, all) => (all ? $$(sel) : [$(sel)]).forEach(e => { if (e) e.textContent = v; });
    const ph = role => (D.photos && (D.photos[role] || D.photos.casal)) || null;
    const setImg = (el, p, alt) => { if (!el || !p) return; el.src = p.src; el.style.objectPosition = p.focus || ''; if (alt != null) el.alt = alt === true ? (p.alt || `${josa(from, '과/와')} ${to}`) : alt; };
    // 구매자 사진은 올린 순서대로 돌려 쓴다 (n번째 자리 = n번째 사진, 모자라면 처음부터; 1장이면 모두 같은 사진)
    const PL = (D.photoList && D.photoList.length) ? D.photoList : [ph('casal')];
    const pAt = i => PL[i % PL.length];
    const img = (el, i, alt) => setImg(el, pAt(i), alt);
    const club = D.club || {}, song = D.song || {}, year = String(D.year || new Date().getFullYear());
    const clubOn = ENR.club !== false;
    const fromTo = `${subj(from)} ${to}에게`;
    const len = song.none ? ['3', '02'] : String(song.length || '3:00').split(':');   // 노래가 없으면 오르골 (3:02)
    const lenKo = `${+len[0] || 0}분${+len[1] ? ' ' + (+len[1]) + '초' : ''}`;

    document.title = `${to}에게, 사랑을 담아 — ${subj(from)} | Love Cupido`;
    const md = $('meta[name="description"]');
    if (md) md.setAttribute('content', `${fromTo} 보내는 선물. 우리의 노래와 사진, 특별한 메시지, ${clubOn ? club.name + ' 회원증, ' : ''}그리고 ${year} 연말결산.`);

    // 머리 (커버, 제목, 부제)
    $$('.pl__grid img').forEach((e, i) => img(e, i));
    txt('.pl__label b', long ? `${first(from)} + ${first(to)}` : `${from} + ${to}`);
    const tt = $$('.pl__title span'); if (tt[2]) tt[2].textContent = `${c.callB || josa(to, '아/야')}.`;
    txt('.pl__sub', `${subj(from)} 고른 노래와 사진, 그리고 우리 이야기를 담은 말들.`);
    $$('.pl__for img').forEach((e, i) => img(e, i + 1));
    txt('.pl__for b', `${to}만을 위한 플레이리스트`);
    txt('.pl__meta', `${from}의 선물 · 1곡 · ${lenKo}`);

    // 트랙 목록
    const tr = $$('.tracks .tr');
    const artist = song.none || !song.artist ? (song.none ? '오르골 · Love Cupido' : 'Love Cupido') : song.artist;
    if (tr[0]) { img($('img', tr[0]), 0); const b = $('.tr__t b', tr[0]); b.lastChild.textContent = song.title; txt('.tr--song small', artist); }
    if (tr[1]) img($('img', tr[1]), 1);
    if (tr[2]) { img($('img', tr[2]), 2); $('small', tr[2]).textContent = fromTo; }
    if (tr[3]) $('small', tr[3]).textContent = club.name;
    $$('.tr__thumb--retro b, .retrocard h2 b').forEach(e => { e.textContent = year; });
    if (tr[4]) { $('.tr__t b', tr[4]).textContent = `${year} 연말결산`; $('small', tr[4]).textContent = `스토리 ${STORY_N}편 · ${CHAPTER_N}개의 챕터`; }
    const fp = $$('.plfoot p'); if (fp[1]) fp[1].textContent = `℗ ${year} ${names}`;

    // 미니 플레이어, 지금 재생 중
    img($('.mini__open img'), 0); txt('.mini__open b', song.title); txt('.mini__open small', shortNames);
    txt('.np__top b', song.playlist || '매일 너를 고를게');
    $$('.np__bg img').forEach((e, i) => setImg(e, pAt(i)));
    $$('#npArt img').forEach((e, i) => setImg(e, pAt(i), i === 0 ? true : ''));
    txt('.np__head b', song.title); txt('.np__head small', artist);
    if (!song.none) $('#tLeft').textContent = '-' + len.join(':');

    // 우리 이야기
    img($('.about__photo img'), 1, true);
    const h3 = $('.about__body h3');
    if (h3) { const amp = document.createElement('i'); amp.textContent = '&'; h3.replaceChildren(from + ' ', amp, ' ' + to); }
    const o = D.dayOne || {}, where = [];
    if (o.venue && o.venue !== o.city && o.venue !== o.place) where.push(o.venue);
    if (o.place) where.push(o.place);
    txt('.about__first', `${where.join(', ')}${where.length ? '. ' : ''}${o.detail || o.line || ''}`.trim());

    // 클럽 (카드 + 시트)
    const cn = String(club.name || ''), sp = cn.lastIndexOf(' ');
    const ch2 = $('.clubcard__txt h2');
    if (ch2) { if (sp > 0) ch2.replaceChildren(cn.slice(0, sp), document.createElement('br'), cn.slice(sp + 1)); else ch2.textContent = cn; }
    const lan = `${cn} · ${club.validity || '평생'} 회원 · `;
    $$('.lanyard i').forEach(e => { e.textContent = lan + lan; });
    $$('.idcard img').forEach(e => img(e, 0, true));
    $$('.idcard b').forEach(e => { e.textContent = long ? shortNames : names; });
    $$('.idcard p span').forEach(s => {
      const i = $('i', s); if (!i) return; const k = i.textContent;
      const v = k === '가입일' ? club.since : k === '등급' ? club.category : k === '유효기간' ? club.validity : null;
      if (v != null) s.replaceChildren(i, String(v));
    });
    txt('.idcard--big header small', `${cn} 회원증`);
    txt('.idcard--big footer span', club.number);
    txt('#club header b', cn); $('#club').setAttribute('aria-label', cn);

    // 연말결산 카드, 편지 시트
    const rh = $$('.retrocard header span');
    if (rh[0]) rh[0].lastChild.textContent = ' ' + names;
    if (rh[1]) rh[1].textContent = `스토리 ${STORY_N}편`;
    img($('.retrocard__vinyl img'), 0);
    txt('#lyr header small', fromTo);

    if (!clubOn) {   // 에디터에서 회원증을 껐으면: 트랙의 클럽 줄과 클럽 카드가 사라지고 곡 수도 줄어든다
      $$('.tracks .tr[data-open-club]').forEach(b => { b.closest('li').hidden = true; });
      $$('.clubcard').forEach(e => { e.hidden = true; });
      const cs = $('#club'); cs.hidden = true; cs.style.display = 'none';   // 클럽 시트도 (열 버튼이 더는 없다)
    }
    const songs = $$('.tracks > li').filter(li => !li.hidden).length;
    const dd = $('.plfoot [data-dday]');
    if (dd && dd.previousSibling) dd.previousSibling.textContent = `${songs}곡 · `;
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
  window.LC = { START, toast, nf, dayNo, markDate };

  /* ---------- tempo juntos ---------- */
  const diff = () => {
    const now = nowWall(), S = START_WALL;
    let y = now.getFullYear() - S.getFullYear(), mo = now.getMonth() - S.getMonth(), d = now.getDate() - S.getDate();
    let h = now.getHours() - S.getHours(), mi = now.getMinutes() - S.getMinutes(), s = now.getSeconds() - S.getSeconds();
    if (s < 0) { s += 60; mi--; } if (mi < 0) { mi += 60; h--; } if (h < 0) { h += 24; d--; }
    if (d < 0) { d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); mo--; } if (mo < 0) { mo += 12; y--; }
    return { y, mo, d, h, mi, s };
  };
  const days = () => dayNo(); // 함께한 날 = 오늘이 몇 일째인지 (1일부터)
  const cells = Object.fromEntries($$('[data-c]').map(e => [e.dataset.c, e]));
  let rolling = false; // 카드가 처음 보일 때 숫자가 0부터 굴러 올라가는 동안은 매초 갱신을 쉰다
  const tickCounter = () => {
    const t = diff();
    if (!rolling) for (const k in t) { const el = cells[k], v = String(t[k]); if (el && el.textContent !== v) { el.textContent = v; if (!reduce) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); } } }
    const together = CUSTOM ? joinParts(t) : `${t.y}년 ${t.mo}개월 ${t.d}일`;
    $$('[data-together]').forEach(e => { if (e.textContent !== together) e.textContent = together; });
    $$('[data-minutes]').forEach(e => { e.textContent = '함께한 ' + nf(Math.floor((Date.now() - START) / 6e4)) + '분'; });
    return t;
  };
  const t0 = tickCounter(); setInterval(tickCounter, 1000);
  // 구매자 선물이 1년이 안 됐으면 "0년" 칸을 빼고, 한 달도 안 됐으면 "0개월" 칸도 뺀다 (남은 칸에 맞춰 격자를 다시 짠다)
  if (CUSTOM && !t0.y) {
    const box = $('.count'), noMo = !t0.mo;
    if (cells.y) cells.y.parentNode.hidden = true;
    if (noMo && cells.mo) cells.mo.parentNode.hidden = true;
    if (box) box.classList.add(noMo ? 'count--4' : 'count--5');
  }
  $$('[data-days]').forEach(e => { e.textContent = nf(days()); });
  $$('[data-dday-n]').forEach(e => { e.textContent = nf(days()); });
  $$('[data-dday]').forEach(e => { e.textContent = 'D+' + days(); });
  $$('[data-since]').forEach(e => { e.textContent = longD(START_WALL) + '부터'; });
  const sinceTime = CUSTOM ? (D.dayOne && D.dayOne.time) || '' : ampm(START);
  $$('[data-since-full]').forEach(e => { e.textContent = `${longD(START_WALL)} ${WD[START_WALL.getDay()]}${sinceTime ? ' ' + sinceTime : ''}, 오늘부터 1일`; });
  $$('[data-club-years]').forEach(e => { e.textContent = !CUSTOM || t0.y ? t0.y + '년' : t0.mo ? t0.mo + '개월' : nf(days()) + '일'; });
  const band = CUSTOM
    ? `${D.couple.names} ✦ ${joinParts(t0)} ✦ D+${days()} ✦ ${nf(Math.floor((Date.now() - START) / 6e4))}분 ✦ ${D.year} 연말결산 ✦ `
    : `하린 & 도윤 ✦ ${t0.y}년 ${t0.mo}개월 ${t0.d}일 ✦ D+${days()} ✦ ${nf(Math.floor((Date.now() - START) / 6e4))}분 ✦ 2026 연말결산 ✦ `;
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
    $$('[data-play]').forEach(b => b.setAttribute('aria-label', playing ? '일시정지' : '노래 재생'));
    // (구매자가 올린 노래는 길이가 제각각: 슬라이더 끝을 실제 길이에 맞춘다)
    if (CUSTOM && total && Math.round(total) !== +seek.max) seek.max = Math.round(total);
    if (!seeking) { seek.value = elapsed; paintSeek(elapsed, total); }
    const p = (elapsed / total * 100) + '%';
    $('#miniBar').style.width = p; $('#lyrBar i').style.width = p;
    if (lyricsReady) syncLyrics(elapsed);
  });

  /* fotos do player */
  // 구매자 선물: 올린 사진들 (순서대로, 1장이면 같은 사진 두 번 — 캐러셀은 2장 이상이 필요), 각 사진의 초점(object-position)도 함께
  const GIFT_PH = CUSTOM && D.photoList && D.photoList.length ? (D.photoList.length > 1 ? D.photoList : D.photoList.concat(D.photoList)) : null;
  const PHOTOS = GIFT_PH ? GIFT_PH.map(p => p.src) : ['casal', 'praia', 'cafe', 'show', 'cozinha', 'sofa', 'viagem', 'festa'].map(n => `../assets/img/${n}.jpg`);
  const FOCUS = GIFT_PH ? GIFT_PH.map(p => p.focus || '') : [];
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
    if (GIFT_PH) next.style.objectPosition = nextBg.style.objectPosition = FOCUS[pi];
    $$('[data-art]').forEach(im => { im.src = PHOTOS[pi]; if (GIFT_PH) im.style.objectPosition = FOCUS[pi]; });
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
    toast(shuffle ? '사진을 랜덤으로 보여줄게요' : '사진을 순서대로 보여줄게요');
  }));
  const tog = (b, on, off) => b.addEventListener('click', () => { const v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); b.classList.toggle('is-on', v); toast(v ? on : off); });
  tog($('#repeatBtn'), '노래를 반복해서 들려줄게요', '반복 재생을 껐어요');
  const likeBtn = $('#likeBtn');
  const burst = (host) => {
    if (reduce) return;
    const b = document.createElement('span'); b.className = 'burst';
    const C = ['#F2BE3C', '#F08CAB', '#F5EDDD', '#C8283A'];
    for (let k = 0; k < 10; k++) { const i = document.createElement('i'); i.style.setProperty('--a', (k * 36 + Math.random() * 14) + 'deg'); i.style.setProperty('--c', C[k % 4]); b.appendChild(i); }
    host.appendChild(b); setTimeout(() => b.remove(), 700);
  };
  likeBtn.addEventListener('click', () => {
    const v = likeBtn.getAttribute('aria-pressed') !== 'true'; likeBtn.setAttribute('aria-pressed', v);
    if (v) burst(likeBtn); toast(v ? '좋아요한 곡에 담았어요' : '좋아요를 취소했어요');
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
  tog($('#addBtn'), '선물을 보관함에 담았어요', '보관함에서 뺐어요');
  const share = async () => {
    try { if (navigator.share) await navigator.share({ title: document.title, url: location.href }); else { await navigator.clipboard.writeText(location.href); toast('링크를 복사했어요'); } } catch (e) { /* cancelado */ }
  };
  $$('[data-share]').forEach(b => b.addEventListener('click', share));
  $('#dlBtn').addEventListener('click', share);
  [$('#moreBtn'), $('#npMore')].forEach(b => b.addEventListener('click', () => toast('Love Cupido에서 정성껏 만들었어요')));

  /* ---------- mensagem ---------- */
  // js/stories/data.js의 d.letter.lines와 같은 편지 (data.js는 이 파일 다음에 로드된다)
  const MSG_DEMO = ['도윤아, 나 글 예쁘게 못 쓰는 거 알지?', '그래도 내 마음은 정확히 알아.', '너는 내 평범한 하루들을', '제일 좋아하는 하루들로 바꿔줬어.', '같이 마신 커피, 같이 웃은 밤,', '아무것도 안 한 일요일까지 다 고마워.', '내가 안 보는 줄 알고', '날 바라보는 네 눈빛을 사랑해.', '오늘도, 내일도,', '앞으로의 모든 날에도 너를 고를게.', '내 모든 마음을 담아,', '하린이가.'];
  // 구매자 선물: 편지(D.letter.lines, 어댑터가 짧은 줄로 나눔) + 맺음말(D.letter.sign, 직접 썼을 때) + 보낸 사람 서명.
  // 편지가 이미 "민준이가." 같은 서명으로 끝나면 그 줄을 맨 끝 서명으로 쓴다
  const MSG = CUSTOM ? (() => {
    const L = (D.letter && D.letter.lines || []).slice(), from = D.couple.from || '';
    const sigRe = new RegExp('^\\s*' + from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(이가|가|이)?[.!~\\s]*$');
    const sig = from && L.length && sigRe.test(L[L.length - 1]) ? L.pop() : (from ? subj(from) + '.' : '');
    if (D.letter && D.letter.signed && D.letter.sign) L.push(D.letter.sign);
    if (sig) L.push(sig);
    return L.length ? L : ['사랑을 담아.'];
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
    if (!L) { toast('연말결산을 불러오는 중이에요…'); return; }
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
  $$('[data-open-retro]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); if (!(window.LCStories && LCStories.state().open)) retroBurst(b, e); openRetro(b); }));
  const retroFromHash = () => { if (location.hash === '#retrospectiva') { retroByHash = true; openRetro(); } };
  addEventListener('hashchange', retroFromHash);
  if (location.hash === '#retrospectiva') {
    // o player é carregado depois deste script: espera o documento terminar e a página pintar
    const go = () => setTimeout(retroFromHash, 300);
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', go, { once: true }); else go();
  }
  LC.openRetro = openRetro;

  // cards aparecem conforme a rolagem
  // (só com o player aberto: fechado ele fica fora da tela e os cards "apareceriam" sem ninguém ver a entrada)
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && np.classList.contains('is-open')) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { root: npScroll, threshold: .12 });
  $$('.card').forEach(c => io.observe(c));
  np.addEventListener('sheet:open', () => requestAnimationFrame(() => $$('.card:not(.is-in)').forEach(c => { io.unobserve(c); io.observe(c); })));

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
  // 기념일 도장: 한국식 (100일 단위는 1일부터 세고, 주년은 같은 날짜 N년 뒤). 다다른 날은 날짜, 남은 날은 D-N
  const today = midnight(nowWall());
  /* 구매자 선물: 관계 길이에 맞춘 기념일 목록(D.anniversaries → d.n.dayMarks와 같은 날짜)에서 9개: 다가오는 기념일 최대 3개 +
     그 앞의 가장 최근에 다다른 것들 (막 시작한 커플은 다가오는 것으로 채운다). 예시는 손으로 고른 9개 그대로 */
  const pickMarks = () => {
    const all = (D.anniversaries || []).map(m => ({ m, t: +midnight(markDate(m)) })).sort((a, b) => a.t - b.t);
    const done = all.filter(x => x.t <= +today), up = all.filter(x => x.t > +today);
    const nUp = Math.min(up.length, Math.max(3, 9 - done.length));
    return done.slice(Math.max(0, done.length - (9 - nUp))).concat(up.slice(0, nUp)).map(x => x.m);
  };
  const MARCOS = CUSTOM && D.anniversaries && D.anniversaries.length ? pickMarks()
    : [{ days: 100 }, { days: 200 }, { years: 1 }, { days: 500 }, { years: 2 }, { days: 1000 }, { years: 3 }, { days: 1500 }, { years: 5 }];
  const COLORS = ['#C8283A', '#3E8E7E', '#7D1F3C', '#7D1F3C', '#C8283A', '#3E8E7E', '#3E8E7E', '#7D1F3C', '#C8283A']; // 인주 다홍 · 비취 · 자주 (쪽빛 시트 위라 청색은 뺀다)
  const ul = $('#marcos'); let got = 0;
  MARCOS.forEach((m, i) => {
    const date = markDate(m), ok = midnight(date) <= today; if (ok) got++;
    const big = m.years || m.days, label = m.years ? `${m.years}주년` : `${m.days}일`;
    const left = Math.round((midnight(date) - today) / DAY);
    const li = document.createElement('li'); li.style.setProperty('--i', i);
    if (!ok) li.className = 'is-locked';
    li.innerHTML = `<span class="seal${m.years ? ' seal--yr' : ''}" style="--c:${COLORS[i]};--r:${[-7, 5, -3, 8, -5, 4][i % 6]}deg">${ok ? `<b>${big}</b>${m.years ? '<i>주년</i>' : ''}` : '<svg><use href="#i-lock"/></svg>'}</span><small>${label}</small><em>${ok ? shortD(date) : 'D-' + nf(left)}</em>`;
    ul.appendChild(li);
  });
  // (구매자 선물: 보이는 9개가 아니라 지금까지 다다른 기념일 전부)
  if (CUSTOM && D.anniversaries) got = D.anniversaries.filter(m => midnight(markDate(m)) <= today).length;
  $$('[data-club-n]').forEach(e => { e.textContent = got; });
  // cabeçalho do clube: transparente no topo, fundo opaco assim que o conteúdo passa por baixo do título
  const clubScroll = $('#club .club__scroll');
  clubScroll.addEventListener('scroll', () => clubScroll.classList.toggle('is-scrolled', clubScroll.scrollTop > 8), { passive: true });
  const idc = $('#idcard'), hero = idc.closest('.club__hero');
  const tilt = (x, y) => { const r = hero.getBoundingClientRect(); const px = (x - r.left) / r.width - .5, py = (y - r.top) / r.height - .5; idc.style.setProperty('--ry', (px * 22) + 'deg'); idc.style.setProperty('--rx', (-py * 16) + 'deg'); idc.style.setProperty('--sx', (100 - (px + .5) * 100) + '%'); };
  hero.addEventListener('pointermove', e => tilt(e.clientX, e.clientY));
  hero.addEventListener('pointerleave', () => { idc.style.setProperty('--ry', '0deg'); idc.style.setProperty('--rx', '0deg'); idc.style.setProperty('--sx', '120%'); });

  /* ---------- MOTION PASS ----------
     입장 안무는 CSS, 여기서는: 숫자 굴리기, 스크롤 등장(IO), 잉크 물결 + 통통 튀는 탭, 연말결산을 열 때 색동 리본 터짐,
     탭이 숨겨지면 반복 애니메이션 정지 (stories가 열려 있을 때는 html.lcs-lock으로 CSS가 멈춘다). */
  const easeOut = x => 1 - Math.pow(1 - x, 3);
  const roll = (el, to, dur, delay, fmt = nf, done) => {
    if (reduce) { el.textContent = fmt(to); done && done(); return; }
    el.textContent = fmt(0);
    setTimeout(() => {
      const t0 = performance.now();
      const step = now => { const k = Math.min(1, (now - t0) / dur); el.textContent = fmt(Math.round(to * easeOut(k))); if (k < 1) requestAnimationFrame(step); else done && done(); };
      requestAnimationFrame(step);
    }, delay);
  };
  // 머리의 "함께한 지 1,364일"이 0부터 굴러 올라가고 마지막에 톡
  const dn = $('.pl__together');
  $$('[data-dday-n]').forEach(e => roll(e, days(), 1500, 750, nf, () => { if (!reduce && dn) { dn.classList.add('is-pop'); setTimeout(() => dn.classList.remove('is-pop'), 700); } }));
  // 우리 이야기 카드: 처음 보일 때 년·개월·일·시간·분·초가 차례로 굴러간다
  const aboutCard = $('#about');
  const aboutIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || !np.classList.contains('is-open')) return; aboutIO.disconnect();
    if (reduce) return;
    const t = diff(); rolling = true; let left = 0;
    Object.keys(t).forEach((k, i) => { const el = cells[k]; if (!el) return; left++; roll(el, t[k], 900, 300 + i * 70, String, () => { if (--left === 0) { rolling = false; tickCounter(); } }); });
  }), { root: npScroll, threshold: .35 });
  aboutIO.observe(aboutCard);
  np.addEventListener('sheet:open', () => requestAnimationFrame(() => { aboutIO.unobserve(aboutCard); aboutIO.observe(aboutCard); }));

  // 스크롤 등장: 트랙 줄과 발문은 화면에 들어올 때 차례로. 첫 화면에 보이는 줄은 머리 안무가 끝날 즈음(.74s)부터
  const t00 = performance.now();
  $$('.plfoot>b,.plfoot>p,.plfoot__book,.plfoot__make').forEach(e => e.classList.add('hb-rv'));
  const rvIO = new IntersectionObserver(es => {
    const vis = es.filter(e => e.isIntersecting); const base = Math.max(0, 740 - (performance.now() - t00));
    vis.forEach((e, n) => { e.target.style.setProperty('--rd', ((base + n * 70) / 1000).toFixed(2) + 's'); e.target.classList.add('is-in'); rvIO.unobserve(e.target); });
  }, { rootMargin: '0px 0px -6% 0px', threshold: .15 });
  $$('.tracks li,.hb-rv').forEach(e => rvIO.observe(e));

  // 손끝 반응: 잉크 물결 (둥근 버튼은 가운데서 번진다)
  const RIP = '.tr,.pill,.ib,.mini__btn,.mini__open,.tabs>*,.plfoot__book,.msg__exp';
  addEventListener('pointerdown', e => {
    if (reduce || e.button) return;
    if (!e.target.closest || e.target.closest('.lcs')) return; const host = e.target.closest(RIP); if (!host || host.matches('span.ib')) return;
    const r = host.getBoundingClientRect(), round = host.matches('.ib,.mini__btn');
    const s = Math.max(r.width, r.height) * 2.2, rp = document.createElement('span');
    rp.className = 'hb-ripple' + (round ? ' hb-ripple--round' : '');
    if (!round) Object.assign(rp.style, { width: s + 'px', height: s + 'px', left: (e.clientX - r.left - s / 2) + 'px', top: (e.clientY - r.top - s / 2) + 'px' });
    host.appendChild(rp);
    const a = rp.animate([{ transform: 'scale(0)', opacity: .22 }, { transform: 'scale(1)', opacity: .14, offset: .6 }, { transform: 'scale(1.05)', opacity: 0 }], { duration: round ? 520 : 640, easing: 'cubic-bezier(.2,.7,.3,1)' });
    a.onfinish = a.oncancel = () => rp.remove();
  }, { passive: true });
  // 통통: 재생 버튼·좋아요·썸네일은 누르면 스프링처럼 튄다 (scale 개별 속성, CSS의 transform과 겹치지 않는다)
  const BOUNCE = '.playbtn,.np__play,.lyr__play,.np__like,.mini__btn,.tr>img,.tr__thumb';
  const bounce = el => { if (!reduce && el && el.animate) el.animate([{ scale: '1' }, { scale: '.86' }, { scale: '1.1' }, { scale: '.97' }, { scale: '1' }], { duration: 520, easing: 'ease-out' }); };
  addEventListener('click', e => { if (!e.target.closest || e.target.closest('.lcs')) return; const el = e.target.closest('.tr'); bounce(el ? $('img,.tr__thumb', el) : e.target.closest && e.target.closest(BOUNCE)); }, true);

  // 연말결산을 여는 순간: 버튼에서 색동 리본과 꽃잎이 터진다 (24조각, transform/opacity만)
  function retroBurst(btn, ev) {
    if (reduce || !btn) return;
    const r = btn.getBoundingClientRect();
    const x = ev && ev.clientX ? ev.clientX : r.left + r.width / 2, y = ev && ev.clientY ? ev.clientY : r.top + r.height / 2;
    const box = document.createElement('div'); box.className = 'hb-burst'; box.style.transform = `translate(${x}px,${y}px)`;
    const C = ['#C8283A', '#F2BE3C', '#3E8E7E', '#23439A', '#F08CAB', '#F5EDDD', '#7D1F3C'];
    let n = 0;
    for (let i = 0; i < 24; i++) {
      const p = document.createElement('i'); if (i % 3 === 0) p.className = 'pt';
      p.style.background = C[i % C.length]; box.appendChild(p);
      const a = (i / 24) * Math.PI * 2 + Math.random() * .4, d = 70 + Math.random() * 90, rot = (Math.random() * 2 - 1) * 540;
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d - 30;
      n++;
      p.animate([{ transform: 'translate(0,0) rotate(0) scale(.4)', opacity: 1 }, { transform: `translate(${dx * .8}px,${dy * .8}px) rotate(${rot * .6}deg) scale(1)`, opacity: 1, offset: .45 },
        { transform: `translate(${dx}px,${dy + 60}px) rotate(${rot}deg) scale(.7)`, opacity: 0 }], { duration: 900 + Math.random() * 300, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'forwards' })
        .onfinish = () => { if (--n === 0) box.remove(); };
    }
    document.body.appendChild(box);
  }

  // 탭이 숨겨지면 반복 애니메이션도 쉰다
  const vis = () => document.documentElement.classList.toggle('hb-hidden', document.hidden);
  document.addEventListener('visibilitychange', vis); vis();
})();
