/* Love Cupido · presente/rascunho.html · abre o presente DE VERDADE com o rascunho do cliente — edição japonesa
   Busca a página real (bia-e-leo.html), deixa window.__lcGiftPreview = { cfg, opts } e reescreve o documento:
   a casca do presente carrega config.js + derive.js + adapter.js e instala o rascunho (LCGiftAdapter.install),
   e js/presente.js reescreve nomes, datas, fotos, carta e clube a partir do `d` instalado.
   Parâmetros: ?p=retro|livro  &d=<id do rascunho>  (o config vem do sessionStorage ou do localStorage)
   O livro japonês ainda lê js/book/data.js (exemplo): com ?p=livro ele abre como está. */
(async function () {
  'use strict';
  const S = window.LCGiftStore, A = window.LCGiftAdapter;
  const q = new URLSearchParams(location.search);
  const kind = q.get('p') === 'livro' ? 'livro' : 'retro';
  const ROOT = new URL('../', location.href).href;
  const fail = (msg, title) => {
    document.body.innerHTML = `<main style="font:16px/1.8 'Zen Kaku Gothic New',system-ui,sans-serif;max-width:440px;margin:18vh auto;padding:24px;text-align:center;color:#171412;line-break:strict">
      <h1 style="font:700 22px/1.5 'Shippori Mincho B1',serif">${title || '下書きが見つかりませんでした'}</h1><p>${msg}</p><p><a href="../criar.html" style="color:#C1272D;font-weight:700">エディターにもどる</a></p></main>`;
  };
  const got = S && S.readPreview(q.get('d'));
  if (!got) { fail('プレビューは、贈りものをつくったのと同じブラウザで、エディターからひらいてください。'); return; }
  const linkSt = S.linkStatus ? S.linkStatus(got.id) : 'active';   // painel admin: link desativado/expirado
  if (linkSt !== 'active' && !q.has('adm')) {
    fail(linkSt === 'expired' ? 'このリンクの公開期間は終了しました。' : 'このリンクは無効になっています。', 'この贈りものは、いまは見られません');
    return;
  }
  let cfg;
  try { cfg = await S.hydrate(got.config, ROOT); } catch (e) { cfg = got.config; }
  const opts = { root: ROOT };
  try { A.install(cfg, opts); } catch (e) { console.error('[rascunho] adaptador', e); }
  window.__lcGiftPreview = { cfg, opts };

  let html;
  try { html = await (await fetch(kind === 'livro' ? 'livro-bia-e-leo.html' : 'bia-e-leo.html', { cache: 'no-store' })).text(); }
  catch (e) { fail('いまは贈りものをひらけませんでした。もう一度お試しください。', 'ひらけませんでした'); return; }

  const from = String((cfg.couple && cfg.couple.from) || '').replace(/[<&>"]/g, '');
  html = html.replace('</body>', `<div style="position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483647;pointer-events:none;
    font:700 11px/1 'Zen Kaku Gothic New',system-ui,sans-serif;letter-spacing:.14em;padding:7px 12px;border-radius:99px;background:rgba(23,20,18,.8);color:#F3ECDF;
    box-shadow:0 4px 14px rgba(0,0,0,.25);white-space:nowrap;max-width:calc(100vw - 120px);overflow:hidden;text-overflow:ellipsis">プレビュー · ${from ? from + 'の' : ''}下書き</div></body>`);
  document.open(); document.write(html); document.close();
})();
