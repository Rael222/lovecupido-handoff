/* Love Cupido · página de retorno do pagamento (obrigado.html) — idêntica nos 4 idiomas.
   Lê o id do pedido de ?pedido=… (ou o último pedido pendente salvo pelo checkout em lc.pay.last).
   NUNCA marca o pedido como pago: no modo Kiwify quem confirma é o painel (manual ou evento colado). Só mostra o andamento. */
(function () {
  'use strict';
  const L = (() => { const l = String(document.documentElement.lang || 'pt').slice(0, 2).toLowerCase(); return ['pt', 'ko', 'ja', 'en'].includes(l) ? l : 'pt'; })();
  const T = {
    pt: { title: 'Obrigado!', kicker: 'Pedido', wait: 'Estamos aguardando a confirmação do pagamento. Assim que ele for confirmado, o link e o QR Code do presente chegam ao seu e-mail.', paid: 'Pagamento confirmado! O link e o QR Code do presente foram enviados para o seu e-mail.',
      steps: ['Pagamento confirmado pela Kiwify (pode levar alguns minutos).', 'Você recebe o link do presente e o QR Code no e-mail informado.', 'Entregue do jeito que quiser: mande o link ou imprima o QR Code.'], mail: 'E-mail do pedido', none: 'Não encontramos um pedido neste navegador. Se você acabou de pagar, o link chega por e-mail.', home: 'Voltar ao início', help: 'Dúvidas?' },
    ko: { title: '감사합니다!', kicker: '주문', wait: '결제 확인을 기다리고 있어요. 확인되면 선물 링크와 QR 코드를 이메일로 보내드려요.', paid: '결제가 확인됐어요! 선물 링크와 QR 코드를 이메일로 보내드렸어요.',
      steps: ['Kiwify에서 결제가 확인돼요 (몇 분 걸릴 수 있어요).', '입력하신 이메일로 선물 링크와 QR 코드를 받아요.', '링크를 메시지로 보내거나 QR 코드를 인쇄해서 전해주세요.'], mail: '주문 이메일', none: '이 브라우저에서 주문을 찾지 못했어요. 방금 결제하셨다면 링크가 이메일로 도착해요.', home: '처음으로', help: '문의:' },
    ja: { title: 'ありがとうございます！', kicker: 'ご注文', wait: 'お支払いの確認をお待ちしています。確認でき次第、ギフトのリンクとQRコードをメールでお送りします。', paid: 'お支払いを確認しました！ギフトのリンクとQRコードをメールでお送りしました。',
      steps: ['Kiwifyでお支払いが確認されます（数分かかる場合があります）。', 'ご入力のメールアドレスにギフトのリンクとQRコードが届きます。', 'リンクを送るか、QRコードを印刷してお渡しください。'], mail: 'ご注文のメール', none: 'このブラウザでは注文が見つかりませんでした。お支払い直後の場合は、リンクがメールで届きます。', home: 'トップへ戻る', help: 'お問い合わせ:' },
    en: { title: 'Thank you!', kicker: 'Order', wait: 'We are waiting for the payment confirmation. As soon as it is confirmed, the gift link and QR code arrive in your email.', paid: 'Payment confirmed! The gift link and QR code were sent to your email.',
      steps: ['Kiwify confirms the payment (it can take a few minutes).', 'You get the gift link and the QR code at the email you entered.', 'Deliver it your way: send the link or print the QR code.'], mail: 'Order email', none: 'We could not find an order in this browser. If you just paid, the link will arrive by email.', home: 'Back to start', help: 'Questions?' },
  }[L];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const read = (k) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  if (window.LCDB) { try { window.LCDB.notice(); } catch (e) { /* ignore */ } }
  const q = new URLSearchParams(location.search), last = read('lc.pay.last') || {};
  const id = (q.get('pedido') || q.get('order') || last.id || '').slice(0, 40);
  const order = id ? (read('lc.db.v1.orders') || []).find((o) => o.id === id) : null;
  const PL = window.LCGiftPlans;
  const paid = !!(order && order.status === 'pago');
  const email = (order && order.customer && order.customer.email) || last.email || '';
  const main = document.getElementById('main');
  main.innerHTML = `<section class="co-done">
    <p class="cr-kicker">${id ? `${esc(T.kicker)} ${esc(id)}` : ''}</p>
    <h1 class="cr-title" tabindex="-1">${esc(T.title)}</h1>
    <p class="cr-lead">${esc(id ? (paid ? T.paid : T.wait) : T.none)}</p>
    ${email ? `<p class="cr-help">${esc(T.mail)}: <b>${esc(email)}</b></p>` : ''}
    <ol class="co-howto">${T.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
    ${PL && PL.contactHtml && PL.contactHtml() ? `<p class="cr-help co-note">${PL.contactHtml()}</p>` : ''}
    <p><a class="btn btn--primary" href="index.html">${esc(T.home)}</a></p>
  </section>`;
  const h1 = main.querySelector('h1'); if (h1) h1.focus({ preventScroll: true });
})();
