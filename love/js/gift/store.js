/* Love Cupido · gift builder · rascunhos e mídia
   - Rascunhos (JSON do gift config + passo atual) no localStorage, salvos automaticamente.
   - Fotos (redimensionadas no navegador para no máximo 1600 px, WebP ou JPEG) e áudio no IndexedDB.
   - Vários rascunhos, retomar de onde parou, exportar/importar um arquivo .json (com as fotos embutidas).
   - Entrega do rascunho para a prévia: sessionStorage + ?d=<id>.
   Nada aqui vai para a rede. window.LCGiftStore. */
(function () {
  'use strict';
  const C = window.LCGiftConfig;
  const NS = 'lc.gift.v1.';
  const K_INDEX = NS + 'index', K_CUR = NS + 'current', K_PREVIEW = NS + 'preview';
  const MAX_SIDE = 1600;
  const AUDIO_MAX = 15 * 1024 * 1024;

  const listeners = { saved: [], error: [] };
  const emit = (ev, data) => (listeners[ev] || []).forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } });
  const on = (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); };

  /* ------------------------------------------------------------------ localStorage */
  const ls = {
    get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set(k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) {
        emit('error', { kind: 'quota', message: 'Não deu para salvar neste navegador (memória cheia ou modo privado).' });
        return false;
      }
    },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };
  const index = () => ls.get(K_INDEX) || [];
  const draftName = (cfg) => {
    const a = (cfg.couple && cfg.couple.from || '').trim(), b = (cfg.couple && cfg.couple.to || '').trim();
    return a && b ? `${a} & ${b}` : a || b ? (a || b) : 'Presente sem nome';
  };
  function summary(d) {
    return {
      id: d.id, name: draftName(d.config), product: d.config.product, step: d.step || 'names',
      photos: (d.config.photos || []).length, cover: d.config.photos && d.config.photos[0] ? d.config.photos[0] : null,
      createdAt: d.createdAt, updatedAt: d.updatedAt, demo: !!(d.config.meta && d.config.meta.demo),
    };
  }
  function list() { return index().slice().sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')); }
  function get(id) {
    const d = ls.get(NS + 'draft.' + id);
    if (!d) return null;
    d.config = C.migrate(d.config);
    return d;
  }
  function writeIndex(d) {
    const idx = index().filter((x) => x.id !== d.id);
    idx.push(summary(d));
    ls.set(K_INDEX, idx);
  }
  function save(d) {
    d.updatedAt = new Date().toISOString();
    if (d.config && d.config.meta) d.config.meta.updatedAt = d.updatedAt;
    const okDraft = ls.set(NS + 'draft.' + d.id, d);
    if (okDraft) { writeIndex(d); emit('saved', d); }
    return okDraft;
  }
  const timers = {};
  /** salva depois de uma pausa curta (digitação) */
  function saveSoon(d, ms) {
    clearTimeout(timers[d.id]);
    timers[d.id] = setTimeout(() => save(d), ms == null ? 350 : ms);
  }
  function flush(d) { clearTimeout(timers[d.id]); return save(d); }
  function create(config, step) {
    const now = new Date().toISOString();
    const d = { id: C.uid('d'), config: C.migrate(config || C.blank('both')), step: step || 'names', createdAt: now, updatedAt: now };
    save(d); setCurrent(d.id);
    return d;
  }
  function remove(id) {
    ls.del(NS + 'draft.' + id);
    ls.set(K_INDEX, index().filter((x) => x.id !== id));
    if (ls.get(K_CUR) === id) ls.del(K_CUR);
    return deleteMediaOf(id);
  }
  const current = () => { const id = ls.get(K_CUR); return id ? get(id) : null; };
  const setCurrent = (id) => ls.set(K_CUR, id);

  /* ------------------------------------------------------------------ IndexedDB (fotos e áudio) */
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) { reject(new Error('IndexedDB indisponível')); return; }
      const rq = indexedDB.open('lc-gift', 1);
      rq.onupgradeneeded = () => {
        const s = rq.result.createObjectStore('media', { keyPath: 'id' });
        s.createIndex('draftId', 'draftId', { unique: false });
      };
      rq.onsuccess = () => resolve(rq.result);
      rq.onerror = () => reject(rq.error);
    });
    return dbp;
  }
  async function tx(mode, fn) {
    const d = await db();
    return new Promise((resolve, reject) => {
      const t = d.transaction('media', mode);
      const store = t.objectStore('media');
      let out;
      Promise.resolve(fn(store)).then((v) => { out = v; });
      t.oncomplete = () => resolve(out);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error('abortado'));
    });
  }
  const req = (r) => new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
  async function putMedia(rec) { await tx('readwrite', (s) => { s.put(rec); }); return rec; }
  async function getMedia(id) { const d = await db(); return req(d.transaction('media').objectStore('media').get(id)); }
  async function deleteMedia(id) { revoke(id); await tx('readwrite', (s) => { s.delete(id); }); }
  async function deleteMediaOf(draftId) {
    try {
      const d = await db();
      const keys = await req(d.transaction('media').objectStore('media').index('draftId').getAllKeys(draftId));
      await tx('readwrite', (s) => { keys.forEach((k) => { revoke(k); s.delete(k); }); });
    } catch (e) { /* sem IndexedDB: nada a apagar */ }
  }

  /* ------------------------------------------------------------------ redimensionar no navegador */
  function decode(file) {
    if ('createImageBitmap' in window) {
      return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => decodeImg(file));
    }
    return decodeImg(file);
  }
  function decodeImg(file) {
    return new Promise((resolve, reject) => {
      const u = URL.createObjectURL(file), im = new Image();
      im.onload = () => { resolve(im); setTimeout(() => URL.revokeObjectURL(u), 1000); };
      im.onerror = () => { URL.revokeObjectURL(u); reject(new Error('Não consegui abrir esta imagem. Tente JPG, PNG ou WebP.')); };
      im.src = u;
    });
  }
  const canvasBlob = (cv, type, q) => new Promise((resolve) => cv.toBlob(resolve, type, q));
  /** → { blob, type, w, h } com o lado maior ≤ maxSide (WebP; JPEG se o navegador não gerar WebP) */
  async function resizeImage(file, maxSide) {
    const max = maxSide || MAX_SIDE;
    const bmp = await decode(file);
    const w0 = bmp.width || bmp.naturalWidth, h0 = bmp.height || bmp.naturalHeight;
    if (!w0 || !h0) throw new Error('Imagem vazia.');
    const k = Math.min(1, max / Math.max(w0, h0));
    const w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, 0, 0, w, h);
    if (bmp.close) bmp.close();
    let blob = await canvasBlob(cv, 'image/webp', 0.86);
    if (!blob || blob.type !== 'image/webp') blob = await canvasBlob(cv, 'image/jpeg', 0.88);
    if (!blob) throw new Error('Não consegui processar esta imagem.');
    return { blob, type: blob.type, w, h };
  }
  const RATIOS = [['1:1', 1], ['4:5', 0.8], ['3:4', 0.75], ['2:3', 0.667], ['9:16', 0.5625], ['5:4', 1.25], ['4:3', 1.333], ['3:2', 1.5], ['16:9', 1.778]];
  const aspectOf = (w, h) => { const r = w / h; return RATIOS.reduce((a, b) => Math.abs(b[1] - r) < Math.abs(a[1] - r) ? b : a)[0]; };

  /** Guarda uma foto do cliente → registro para cfg.photos */
  async function addPhoto(draftId, file) {
    if (!/^image\//.test(file.type) && !/\.(jpe?g|png|webp|gif|avif|heic|heif)$/i.test(file.name)) throw new Error(`${file.name}: não é uma imagem.`);
    const r = await resizeImage(file);
    const id = C.uid('ph');
    await putMedia({ id, draftId, kind: 'photo', blob: r.blob, type: r.type, w: r.w, h: r.h, name: file.name, size: r.blob.size, createdAt: Date.now() });
    return { id, store: 'idb', w: r.w, h: r.h, aspect: aspectOf(r.w, r.h), focus: { x: 50, y: 45 }, caption: '', date: '', place: '', alt: '' };
  }
  /** Guarda o áudio opcional da música (sem conversão) → { id, store, name, type, size, seconds } */
  async function addAudio(draftId, file) {
    if (!/^audio\//.test(file.type)) throw new Error('Escolha um arquivo de áudio (MP3, M4A, OGG…).');
    if (file.size > AUDIO_MAX) throw new Error('O áudio pode ter no máximo 15 MB.');
    const seconds = await new Promise((resolve) => {
      const u = URL.createObjectURL(file), a = new Audio();
      a.preload = 'metadata';
      a.onloadedmetadata = () => { resolve(isFinite(a.duration) ? Math.round(a.duration) : 0); URL.revokeObjectURL(u); };
      a.onerror = () => { resolve(0); URL.revokeObjectURL(u); };
      a.src = u;
    });
    const id = C.uid('au');
    await putMedia({ id, draftId, kind: 'audio', blob: file, type: file.type, name: file.name, size: file.size, createdAt: Date.now() });
    return { id, store: 'idb', name: file.name, type: file.type, size: file.size, seconds };
  }

  // object URLs em cache (uma por mídia)
  const urls = {};
  function revoke(id) { if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; } }
  async function mediaURL(id) {
    if (urls[id]) return urls[id];
    const rec = await getMedia(id).catch(() => null);
    if (!rec || !rec.blob) return '';
    urls[id] = URL.createObjectURL(rec.blob);
    return urls[id];
  }
  /** URL exibível de uma foto/áudio do config (site ou IndexedDB). root = raiz do site. */
  async function resolveURL(item, root) {
    if (!item) return '';
    if (item.store === 'idb' || (!item.src && item.id)) return mediaURL(item.id);
    if (/^(https?:|blob:|data:)/.test(item.src || '')) return item.src;
    return (root || '') + String(item.src || '').replace(/^\//, '');
  }
  /** Cópia do config com .url preenchido em todas as fotos e no áudio (para o adaptador). */
  async function hydrate(cfg, root) {
    const c = C.clone(cfg);
    await Promise.all((c.photos || []).map(async (p) => { p.url = await resolveURL(p, root); }));
    if (c.song && c.song.audio) c.song.audio.url = await resolveURL(c.song.audio, root);
    return c;
  }

  /* ------------------------------------------------------------------ exportar / importar */
  const blobToDataURL = (b) => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(b); });
  const dataURLToBlob = async (u) => (await fetch(u)).blob();
  async function exportDraft(id) {
    const d = get(id);
    if (!d) throw new Error('Rascunho não encontrado.');
    const media = {};
    const ids = (d.config.photos || []).filter((p) => p.store === 'idb').map((p) => p.id);
    if (d.config.song && d.config.song.audio && d.config.song.audio.store === 'idb') ids.push(d.config.song.audio.id);
    for (const mid of ids) { const rec = await getMedia(mid).catch(() => null); if (rec && rec.blob) media[mid] = await blobToDataURL(rec.blob); }
    const payload = { kind: 'lovecupido-gift', schema: C.SCHEMA_VERSION, exportedAt: new Date().toISOString(), step: d.step, config: d.config, media };
    return new Blob([JSON.stringify(payload)], { type: 'application/json' });
  }
  async function importDraft(text) {
    let data;
    try { data = JSON.parse(text); } catch (e) { throw new Error('Arquivo inválido: não é um JSON.'); }
    const cfg = data && data.kind === 'lovecupido-gift' ? data.config : (data && data.schema && data.couple ? data : null);
    if (!cfg) throw new Error('Este arquivo não é um presente da Love Cupido.');
    const d = create(C.migrate(cfg), data.step || 'names');
    const media = data.media || {};
    const remap = {};
    for (const oldId of Object.keys(media)) {
      const blob = await dataURLToBlob(media[oldId]);
      const nid = C.uid(oldId.startsWith('au') ? 'au' : 'ph');
      await putMedia({ id: nid, draftId: d.id, kind: oldId.startsWith('au') ? 'audio' : 'photo', blob, type: blob.type, size: blob.size, createdAt: Date.now() });
      remap[oldId] = nid;
    }
    const re = (id) => remap[id] || id;
    d.config.photos.forEach((p) => { if (remap[p.id]) p.id = re(p.id); });
    if (d.config.song && d.config.song.audio && remap[d.config.song.audio.id]) d.config.song.audio.id = re(d.config.song.audio.id);
    Object.values(d.config.chapters || {}).forEach((chp) => (chp.items || []).forEach((it) => { if (it.photo) it.photo = re(it.photo); }));
    save(d);
    return d;
  }

  /* ------------------------------------------------------------------ prévia */
  function handoff(d) {
    try { sessionStorage.setItem(K_PREVIEW, JSON.stringify({ id: d.id, config: d.config, at: Date.now() })); } catch (e) { /* o ?d= resolve */ }
  }
  /** Config para a prévia: sessionStorage (mais recente) ou rascunho ?d=<id>, ou o atual. */
  function readPreview(id) {
    let s = null;
    try { s = JSON.parse(sessionStorage.getItem(K_PREVIEW) || 'null'); } catch (e) { s = null; }
    if (s && (!id || s.id === id)) return { id: s.id, config: C.migrate(s.config) };
    const d = id ? get(id) : current();
    return d ? { id: d.id, config: d.config } : null;
  }

  /* ------------------------------------------------------------------ pedidos (checkout em modo demonstração) */
  // Nunca guarda dados de cartão: só plano, valores, método e e-mail.
  const K_ORDERS = NS + 'orders';
  function saveOrder(o) { const all = ls.get(K_ORDERS) || []; all.push(o); ls.set(K_ORDERS, all); return o; }
  const orders = () => ls.get(K_ORDERS) || [];

  /* ------------------------------------------------------------------ estado do link (painel admin) */
  // Espelho de LCDB.gifts.statusOf (js/gift/db.js), lido direto porque as páginas do presente não carregam db.js.
  function linkStatus(id) {
    const g = (ls.get('lc.db.v1.gifts') || {})[id];
    if (!g) return 'active';
    if (g.status === 'disabled') return 'disabled';
    if (g.expiresAt && Date.parse(g.expiresAt) < Date.now()) return 'expired';
    return 'active';
  }

  window.LCGiftStore = {
    on, list, get, save, saveSoon, flush, create, remove, current, setCurrent, draftName,
    resizeImage, addPhoto, addAudio, deleteMedia, mediaURL, resolveURL, hydrate, aspectOf,
    exportDraft, importDraft, handoff, readPreview, saveOrder, orders, linkStatus,
    MAX_SIDE,
  };
})();
