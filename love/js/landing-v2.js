/* Restringe o uso desta página quando ela é replicada com o script original. */
(function () {
  const hosted = 'https://educated-seashell-nightingale-47.hostingersite.com';
  const officialOrigin = hosted;
  const copy = {
    'pt-BR': ['Endereço não oficial da Love Cupido', 'Para proteger seus dados, continue no site oficial.', 'Abrir Love Cupido', '/'],
    ko: ['Love Cupido 공식 주소가 아닙니다', '개인정보 보호를 위해 공식 사이트를 이용하세요.', 'Love Cupido 공식 사이트 열기', '/ko/'],
    ja: ['Love Cupidoの公式アドレスではありません', '個人情報を守るため、公式サイトをご利用ください。', 'Love Cupido 公式サイトを開く', '/ja/'],
    en: ['This is not an official Love Cupido address', 'Use the official website to protect your information.', 'Open Love Cupido', '/en/']
  };

  const host = location.hostname;
  const localPreview = location.protocol === 'file:' || /^(?:(?:.+\.)?localhost|127\.0\.0\.1|\[::1\])$/.test(host);
  const canonical = new URL(officialOrigin);
  const sameHost = officialOrigin !== hosted && location.protocol === canonical.protocol && location.port === canonical.port
    && host.replace(/^www\./, '') === canonical.hostname.replace(/^www\./, '');
  const official = localPreview || location.origin === hosted || sameHost;

  let framed = false;
  try { framed = window.top !== window.self && window.top.location.origin !== location.origin; }
  catch (e) { framed = true; }
  if (framed) { document.documentElement.style.display = 'none'; return; }

  if (official) return;

  const page = document.documentElement;
  page.setAttribute('data-unofficial', '1');
  page.style.visibility = 'hidden';
  document.addEventListener('DOMContentLoaded', function () {
    const [heading, detail, action, path] = copy[page.lang] || copy['pt-BR'];
    const notice = document.createElement('dialog');
    notice.setAttribute('aria-labelledby', 'lc-official-notice');
    notice.style.cssText = 'width:min(32rem,calc(100% - 2rem));padding:1.5rem;border:1px solid #ddd;border-radius:1rem;' +
      'background:#fff;color:#111;font:1rem/1.5 system-ui,sans-serif;box-sizing:border-box';
    const title = document.createElement('h1');
    title.id = 'lc-official-notice';
    title.style.cssText = 'color:inherit;font:700 1.35rem/1.25 system-ui,sans-serif;margin:0';
    title.textContent = heading;
    const message = document.createElement('p');
    message.textContent = detail;
    const link = document.createElement('a');
    link.href = new URL(path, officialOrigin).href;
    link.referrerPolicy = 'no-referrer';
    link.style.cssText = 'color:#a21538;text-decoration:underline;font-weight:700';
    link.textContent = action;
    notice.append(title, message, link);
    document.body.append(notice);
    if (typeof notice.showModal === 'function') {
      notice.addEventListener('cancel', (event) => event.preventDefault());
      notice.showModal();
    } else {
      document.body.replaceChildren(notice);
      notice.setAttribute('open', '');
    }
    page.style.removeProperty('visibility');
  }, { once: true });
})();

/* real-screen cycles (hero) */
document.addEventListener('DOMContentLoaded', function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.real-cycle').forEach(function (el) {
    var imgs = el.querySelectorAll('img'), i = 0;
    if (imgs.length < 2) return;
    setInterval(function () {
      if (document.hidden) return;
      imgs[i].classList.remove('is-on');
      i = (i + 1) % imgs.length;
      imgs[i].classList.add('is-on');
    }, parseInt(el.getAttribute('data-cycle'), 10) || 2800);
  });
});
