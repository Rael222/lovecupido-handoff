/* Love Cupido · presente/rascunho.html · 구매자의 초안으로 진짜 선물 페이지를 연다 (한국어판)
   선물 페이지(presente/bia-e-leo.html)는 derive.js + stories/data.js + config.js + adapter.js를 읽고,
   window.__lcGiftPreview = { cfg, opts }가 있으면 그 설정으로 LCGiftAdapter.install을 실행한다.
   이 로더는 초안을 찾아(sessionStorage/localStorage) 사진을 IndexedDB에서 blob: URL로 풀고,
   선물 페이지 HTML을 가져와 문서를 통째로 바꾼다. 매개변수: ?p=retro &d=<초안 id> */
(async function () {
  'use strict';
  const S = window.LCGiftStore;
  const q = new URLSearchParams(location.search);
  const ROOT = new URL('../', location.href).href;
  const fail = (title, msg) => {
    document.body.innerHTML = `<main lang="ko" style="font:16px/1.6 'Noto Sans KR',system-ui;max-width:440px;margin:18vh auto;padding:24px;text-align:center;color:#2A0E18;background:#FFF8F0;border-radius:18px;word-break:keep-all">
      <h1 style="font-size:22px">${title}</h1><p>${msg}</p><p><a href="../criar.html" style="color:#E11D48;font-weight:700">에디터로 돌아가기</a></p></main>`;
  };
  const got = S.readPreview(q.get('d'));
  if (!got) { fail('초안을 찾지 못했어요', '선물을 만든 같은 브라우저에서, 에디터의 미리보기 버튼으로 열어 주세요.'); return; }
  const linkSt = S.linkStatus ? S.linkStatus(got.id) : 'active';
  if (linkSt !== 'active' && !q.has('adm')) {
    fail('지금은 볼 수 없는 선물이에요', linkSt === 'expired' ? '이 링크의 기간이 끝났어요.' : '이 링크는 비활성화되었어요.');
    return;
  }
  let cfg;
  try { cfg = await S.hydrate(got.config, ROOT); } catch (e) { cfg = got.config; }
  window.__lcGiftPreview = { cfg, opts: { root: ROOT } };

  let html;
  try { html = await (await fetch('bia-e-leo.html', { cache: 'no-store' })).text(); }
  catch (e) { fail('선물을 열 수 없어요', '잠시 후 다시 시도해 주세요.'); return; }

  const from = String((cfg.couple && cfg.couple.from) || '').replace(/[<&]/g, '');
  html = html.replace('</body>', `<div style="position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483647;pointer-events:none;
    font:700 11px/1 'Noto Sans KR',system-ui,sans-serif;letter-spacing:.04em;padding:7px 12px;border-radius:99px;background:rgba(28,14,22,.78);color:#FFD1DA;
    box-shadow:0 4px 14px rgba(0,0,0,.25);white-space:nowrap;max-width:calc(100vw - 120px);overflow:hidden;text-overflow:ellipsis">미리보기 · ${from ? from + '의 ' : ''}초안</div></body>`);
  document.open(); document.write(html); document.close();
})();
