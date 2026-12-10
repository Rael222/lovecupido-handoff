/* Love Cupido · presente/rascunho.html · abre o presente DE VERDADE com o rascunho do cliente
   Antes da integração (fase seguinte), os presentes ainda carregam js/stories/data.js e js/book/data.js.
   Este carregador busca a página real (bia-e-leo.html ou livro-bia-e-leo.html), troca esses dois <script>
   por config.js + derive.js + adapter.js + LCGiftAdapter.install(rascunho) e reescreve o documento.
   Telas que já leem `d` mostram os dados do cliente; o que ainda está escrito à mão nos módulos
   continua do exemplo (lista em scratchpad/builder/wiring.md).
   Parâmetros: ?p=retro|livro  &d=<id do rascunho>  (o config vem do sessionStorage ou do localStorage) */
(async function () {
  'use strict';
  const S = window.LCGiftStore, A = window.LCGiftAdapter;
  const q = new URLSearchParams(location.search);
  const kind = q.get('p') === 'livro' ? 'livro' : 'retro';
  const ROOT = new URL('../', location.href).href;
  const fail = (msg) => {
    document.body.innerHTML = `<main style="font:16px/1.5 system-ui;max-width:440px;margin:18vh auto;padding:24px;text-align:center;color:#2A0E18">
      <h1 style="font-size:22px">Não achamos o rascunho</h1><p>${msg}</p><p><a href="../criar.html" style="color:#E11D48;font-weight:700">Voltar para o editor</a></p></main>`;
  };
  const got = S.readPreview(q.get('d'));
  if (!got) { fail('Abra a prévia pelo editor, no mesmo navegador em que o presente foi montado.'); return; }
  const linkSt = S.linkStatus ? S.linkStatus(got.id) : 'active';   // painel admin: link desativado/expirado
  if (linkSt !== 'active' && !q.has('adm')) {
    fail(linkSt === 'expired' ? 'O prazo deste link terminou.' : 'Este link foi desativado.');
    document.querySelector('h1').textContent = 'Este presente não está disponível';
    return;
  }
  let cfg;
  try { cfg = await S.hydrate(got.config, ROOT); } catch (e) { cfg = got.config; }
  const opts = { root: ROOT };
  const gifts = A.install(cfg, opts);
  window.__lcGiftPreview = { cfg, opts };

  let html;
  try { html = await (await fetch(kind === 'livro' ? 'livro-bia-e-leo.html' : 'bia-e-leo.html', { cache: 'no-store' })).text(); }
  catch (e) { fail('Não consegui abrir o presente agora. Tente de novo.'); return; }

  const BOOT = '<script src="../js/gift/config.js"></script><script src="../js/gift/derive.js"></script><script src="../js/gift/adapter.js"></script>'
    + '<script>LCGiftAdapter.install(window.__lcGiftPreview.cfg, window.__lcGiftPreview.opts);</script>';
  html = html.replace(/<script src="\.\.\/js\/stories\/data\.js"><\/script>/, BOOT).replace(/<script src="\.\.\/js\/book\/data\.js"><\/script>/, '');

  if (!(cfg.meta && cfg.meta.demo)) html = personalizeShell(html, cfg, gifts.stories);

  const from = (cfg.couple.from || '').replace(/[<&]/g, '');
  html = html.replace('</body>', `<div style="position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483647;pointer-events:none;
    font:700 11px/1 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;padding:7px 12px;border-radius:99px;background:rgba(28,14,22,.78);color:#FFD1DA;
    box-shadow:0 4px 14px rgba(0,0,0,.25);white-space:nowrap;max-width:calc(100vw - 120px);overflow:hidden;text-overflow:ellipsis">Prévia · rascunho${from ? ' de ' + from : ''}</div></body>`);
  document.open(); document.write(html); document.close();

  /* Textos e fotos escritos à mão no HTML das páginas (casca). Só para a prévia; a integração troca por dados. */
  function personalizeShell(src, c, St) {
    const cut = src.indexOf('<script src="../js/');
    let shell = cut > 0 ? src.slice(0, cut) : src;
    const rest = cut > 0 ? src.slice(cut) : '';
    const art = (p) => p === 'ele' ? 'o ' : p === 'ela' ? 'a ' : '';
    const de = (p) => p === 'ele' ? 'do ' : p === 'ela' ? 'da ' : 'de ';
    const to = c.couple.to, fr = c.couple.from, tp = c.couple.toPronoun, fp = c.couple.fromPronoun;
    const E = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    shell = shell
      .replace(/\b([Pp])ara o Léo\b/g, (m, P) => `${P}ara ${art(tp)}${E(to)}`)
      .replace(/\bdo Léo\b/g, de(tp) + E(to)).replace(/\bo Léo\b/g, art(tp) + E(to))
      .replace(/\bda Bia\b/g, de(fp) + E(fr)).replace(/\bpela Bia\b/g, (fp === 'ele' ? 'pelo ' : fp === 'ela' ? 'pela ' : 'por ') + E(fr)).replace(/\ba Bia\b/g, art(fp) + E(fr))
      .replace(/Léo/g, E(to)).replace(/Bia/g, E(fr))
      .replace(/Juntos desde \d{4}/g, 'Juntos desde ' + St.start.getFullYear())
      .replace(/14\.03\.23/g, St.club.since)
      .replace(/Caixinha de música · Love Cupido/g, E(St.song.artist || 'Love Cupido')).replace(/A nossa música/g, E(St.song.title || 'A nossa música'))
      .replace(/\.\.\/assets\/img\/(\w+)\.jpg/g, (m, role) => (St.photos[role] ? E(St.photos[role].src) : m));
    return shell + rest;
  }
})();
