/* Love Cupido · painel admin · Pagamentos / Kiwify (somente o dono)
   Configura, por idioma, se o checkout público é a DEMONSTRAÇÃO (padrão) ou redireciona para o checkout hospedado da Kiwify, e guarda os links
   (produto × plano × idioma). NÃO chama nenhuma API da Kiwify. NÃO guarda segredos: token de webhook, client secret e chaves de API ficam em
   variáveis de ambiente de um servidor (ver KIWIFY.md). O "webhook" aqui é um evento colado à mão. */
(function () {
  'use strict';
  const A = window.LCAdmin, DB = window.LCDB, U = A.ui;
  const { esc, $, $$, icon } = U;
  const PRODS = [['retro', 'Retrospectiva'], ['livro', 'Livro'], ['both', 'Retro + Livro']];
  const PLANS = [['24h', '24 horas'], ['sempre', 'Para sempre'], ['completo', 'Completo']];
  const LOCS = [['pt', 'Português · BRL'], ['ko', 'Coreano · KRW'], ['ja', 'Japonês · JPY'], ['en', 'Inglês · USD']];
  const key = (pr, pl, lo) => `${pr}|${pl}|${lo}`;

  /* ---- modelos de evento (TEMPLATE: confira os nomes dos campos na documentação/painel da sua conta Kiwify antes de depender deles) */
  const SAMPLE = {
    approved: { webhook_event_type: 'order_approved', order_id: 'a1b2c3d4-0000-4000-8000-000000000001', order_ref: 'AB12CD34', order_status: 'paid', payment_method: 'credit_card', store_id: 'STORE_ID_EXEMPLO',
      created_at: '2026-12-08 10:15', approved_date: '2026-12-08 10:16', Product: { product_id: 'PRODUCT_ID_EXEMPLO', product_name: 'Love Cupido · Retrospectiva' },
      Customer: { full_name: 'Maria Exemplo', email: 'maria@example.com', mobile: '+5511900000000' }, Commissions: { charge_amount: '2990', currency: 'BRL' },
      TrackingParameters: { src: 'LC-ABC123', sck: 'pt-retro-sempre', utm_source: null } },
    refunded: { webhook_event_type: 'order_refunded', order_id: 'a1b2c3d4-0000-4000-8000-000000000001', order_status: 'refunded', refunded_at: '2026-12-10 09:00', Customer: { email: 'maria@example.com' }, TrackingParameters: { src: 'LC-ABC123' } },
    chargeback: { webhook_event_type: 'chargeback', order_id: 'a1b2c3d4-0000-4000-8000-000000000001', order_status: 'chargedback', Customer: { email: 'maria@example.com' }, TrackingParameters: { src: 'LC-ABC123' } },
  };
  const STATUS_OF = { order_approved: 'pago', paid: 'pago', approved: 'pago', order_refunded: 'reembolsado', refunded: 'reembolsado', chargeback: 'cancelado', chargedback: 'cancelado', order_refused: 'cancelado', order_rejected: 'cancelado', refused: 'cancelado' };

  /** payload colado → { ev, summary } (ev vai para LCDB.orders.applyEvent) ou lança erro com mensagem clara */
  function parseEvent(text, P) {
    let j; try { j = JSON.parse(text); } catch (e) { throw new Error('Isso não é um JSON válido: ' + e.message); }
    if (!j || typeof j !== 'object' || Array.isArray(j)) throw new Error('O evento precisa ser um objeto JSON.');
    const evType = String(j.webhook_event_type || j.event || j.order_status || '').toLowerCase();
    const status = STATUS_OF[evType] || STATUS_OF[String(j.order_status || '').toLowerCase()] || null;
    const cust = j.Customer || j.customer || {}, tr = j.TrackingParameters || j.tracking || {}, prod = j.Product || j.product || {}, com = j.Commissions || {};
    const extRef = String(j.order_id || j.order_ref || '').slice(0, 120);
    const email = String(cust.email || '').trim().toLowerCase();
    if (!extRef && !tr.src && !email) throw new Error('Faltam order_id, TrackingParameters.src e Customer.email: não há como achar o pedido.');
    // idioma/produto/plano vindos do nosso sck "idioma-produto-plano"
    const m = /^(pt|ko|ja|en)-(retro|livro|both)-(24h|sempre|completo)$/.exec(String(tr.sck || ''));
    let product = m ? m[2] : null;
    const byId = Object.entries((P.ids && P.ids.products) || {}).find(([, v]) => v && v === prod.product_id);
    if (byId) product = byId[0];
    const cur = A.CURS.includes((com.currency || '').toUpperCase()) ? com.currency.toUpperCase() : (m ? A.LOC[m[1]].cur : 'BRL');
    const loc = m ? m[1] : A.LOC_OF[cur];
    const raw = +(com.charge_amount != null ? com.charge_amount : j.amount);
    const amount = isFinite(raw) && raw > 0 ? (A.ZERO[cur] ? Math.round(raw) : Math.round(raw) / 100) : 0;
    const when = (v) => { const d = new Date(String(v || '').replace(' ', 'T')); return isNaN(d) ? '' : d.toISOString(); };
    const L = A.locales[loc], plan = m ? m[3] : '';
    const pl = L && L.defaults ? L.defaults.find((x) => x.id === plan) : null;
    const ev = { eventType: evType, status, extRef, matchId: /^LC-[A-Z0-9]+$/i.test(tr.src || '') ? String(tr.src).toUpperCase() : '', email, product, at: when(j.approved_date || j.updated_at) };
    ev.create = { id: ev.matchId || ('KW-' + (extRef || Date.now().toString(36)).slice(0, 12).toUpperCase()), createdAt: when(j.created_at) || undefined, status: status || 'pendente',
      customer: { name: cust.full_name || cust.first_name || '', email }, product: product || 'both', productName: (L && L.products && L.products[product || 'both'] || {}).name || prod.product_name || '', plan, planName: pl ? pl.name : plan,
      totals: { base: amount, old: 0, discount: 0, total: amount, installments: +j.installments || 1, charged: amount }, locale: loc, currency: cur, extRef, provider: 'kiwify', method: String(j.payment_method || '').includes('pix') ? 'pix' : 'card', methodLabel: 'Kiwify' + (j.payment_method ? ' · ' + j.payment_method : ''), source: 'webhook', demo: false };
    return { ev, amount, cur, loc };
  }

  A.views.payments = {
    watch: ['settings'],
    async render(el, p, ctx) {
      if (!ctx.can('payments')) { el.innerHTML = `<div class="page-head"><div><h1 class="page-title">Pagamentos / Kiwify</h1></div></div>${U.empty('Só o dono acessa esta seção', 'Pagamentos mexem no destino do dinheiro dos clientes, por isso a configuração é restrita ao papel Dono.')}`; return; }
      const P = JSON.parse(JSON.stringify((await DB.settings.get()).payments));
      const tab = LOCS.some((l) => l[0] === p.params.get('tab')) ? p.params.get('tab') : 'pt';
      const nLinks = (lo) => PRODS.reduce((a, [pr]) => a + PLANS.filter(([pl]) => P.links[key(pr, pl, lo)]).length, 0);
      const base = (lo) => { const b = (P.successUrl || '').trim(); const rel = A.LOC[lo].prefix + 'obrigado.html'; try { return new URL(rel, b || new URL('./', location.href)).href; } catch (e) { return rel; } };
      el.innerHTML = `
        <div class="page-head"><div><h1 class="page-title">Pagamentos / Kiwify</h1><p class="page-sub">Modo de pagamento de cada loja e links do checkout hospedado da Kiwify. O padrão é a <b>demonstração</b>: nada é cobrado.</p></div></div>
        <div class="callout callout--warn" role="note">${icon('alert')}<div><b>Segredos não entram aqui.</b> Token de webhook, client secret e chaves de API da Kiwify <u>nunca</u> são guardados neste painel nem no navegador (localStorage é legível por qualquer script da página). Eles pertencem a variáveis de ambiente de um servidor. Este painel guarda só links públicos e identificadores não secretos, e não faz nenhuma chamada à Kiwify: o cliente apenas navega até o link quando clica em pagar.</div></div>
        <div class="callout callout--info" role="note">${icon('info')}<div>A Kiwify é uma plataforma brasileira. Vender em KRW, JPY ou USD por ela depende da sua conta (moedas, meios de pagamento, países atendidos): <b>confirme na Kiwify</b> antes de ligar o modo Kiwify nas lojas ko/ja/en. Aqui só se configuram links.</div></div>
        <form data-form novalidate>
          <section class="card"><header class="card__head"><h2>Modo por loja</h2></header><div class="table-wrap"><table class="table table--plain"><thead><tr><th scope="col">Loja</th><th scope="col">Provedor do checkout</th><th scope="col">Links preenchidos</th></tr></thead><tbody>
            ${LOCS.map(([lo, l]) => `<tr><th scope="row">${l}</th><td><div class="seg seg--sm" role="radiogroup" aria-label="Provedor ${l}"><label><input type="radio" name="mode_${lo}" value="demo" ${P.mode[lo] !== 'kiwify' ? 'checked' : ''}><span>Demonstração</span></label><label><input type="radio" name="mode_${lo}" value="kiwify" ${P.mode[lo] === 'kiwify' ? 'checked' : ''}><span>Kiwify</span></label></div></td><td data-count="${lo}">${nLinks(lo)} de 9</td></tr>`).join('')}
          </tbody></table></div>
          <p class="field__help">No modo Kiwify, o botão de pagar cria o pedido como <b>pendente</b> e leva o cliente ao link do produto × plano da loja. Se o link daquela combinação estiver vazio, o checkout cai na demonstração (sem avisar o cliente) e o aviso aparece em Conteúdo e ajustes → Verificar integração.</p></section>
          <section class="card"><header class="card__head"><h2>Links do checkout da Kiwify</h2></header>
            <div class="seg" role="tablist" aria-label="Loja">${LOCS.map(([lo, l]) => `<button type="button" role="tab" aria-selected="${lo === tab}" aria-checked="${lo === tab}" data-tab="${lo}">${l}</button>`).join('')}</div>
            ${LOCS.map(([lo, l]) => `<div data-panel="${lo}" ${lo === tab ? '' : 'hidden'}><div class="table-wrap"><table class="table table--plain pay-table"><caption class="sr-only">Links ${l}</caption><thead><tr><th scope="col">Produto</th>${PLANS.map(([, n]) => `<th scope="col">${n}</th>`).join('')}</tr></thead><tbody>
              ${PRODS.map(([pr, pn]) => `<tr><th scope="row">${pn}</th>${PLANS.map(([pl, ln]) => { const k = key(pr, pl, lo); return `<td><input class="input input--sm mono" data-link="${k}" value="${esc(P.links[k] || '')}" placeholder="https://pay.kiwify.com.br/…" aria-label="Link ${pn} ${ln} ${l}" inputmode="url" autocomplete="off" spellcheck="false"><small class="pay-msg" data-msg="${k}"></small><button type="button" class="btn btn--text btn--sm" data-test="${k}">Testar link</button></td>`; }).join('')}</tr>`).join('')}
            </tbody></table></div></div>`).join('')}
            <p class="field__help">Só links <b>https</b> em <code>pay.kiwify.com.br</code>, <code>kiwify.app</code> ou <code>kiwify.com.br</code> (ou no seu domínio liberado abaixo). "Testar link" abre o endereço numa nova aba <b>somente quando você clica</b>. Crie um produto/oferta por moeda na Kiwify e cole o link de cada oferta aqui (veja KIWIFY.md).</p>
            <label class="field field--full"><span class="field__label">Domínios próprios permitidos (opcional, separados por vírgula)</span><input class="input mono" name="allowHosts" value="${esc((P.allowHosts || []).join(', '))}" placeholder="pagar.seudominio.com.br"><span class="field__help">Só se a Kiwify serve seus checkouts num domínio personalizado.</span></label></section>
          <section class="card"><header class="card__head"><h2>Pré-preenchimento e rastreio</h2></header>
            <div class="callout callout--warn">${icon('alert')}<div>Os nomes de parâmetro abaixo são <b>suposições</b> (melhor esforço). Confirme na documentação ou no painel da Kiwify quais parâmetros o link de checkout aceita (nome, e-mail, telefone, <code>src</code>/<code>sck</code>, UTMs) e ajuste. Parâmetro vazio = não enviar.</div></div>
            <div class="form-grid">
              <label class="field"><span class="field__label">Nome do cliente</span><input class="input mono" name="p_name" value="${esc(P.params.name)}" maxlength="40"></label>
              <label class="field"><span class="field__label">E-mail</span><input class="input mono" name="p_email" value="${esc(P.params.email)}" maxlength="40"></label>
              <label class="field"><span class="field__label">Telefone</span><input class="input mono" name="p_phone" value="${esc(P.params.phone)}" maxlength="40" placeholder="(não enviado)"></label>
              <label class="field"><span class="field__label">Id do nosso pedido</span><input class="input mono" name="p_ref" value="${esc(P.params.ref)}" maxlength="40"><span class="field__help">Volta no evento como TrackingParameters; usado para achar o pedido.</span></label>
              <label class="field"><span class="field__label">Rótulo idioma-produto-plano</span><input class="input mono" name="p_ref2" value="${esc(P.params.ref2)}" maxlength="40"><span class="field__help">Ex.: <code>ko-retro-sempre</code></span></label>
              <label class="switch"><input type="checkbox" name="prefill" ${P.prefill ? 'checked' : ''}><span class="switch__ui" aria-hidden="true"></span><span>Pré-preencher nome e e-mail</span></label>
              <label class="switch"><input type="checkbox" name="utm" ${P.utm ? 'checked' : ''}><span class="switch__ui" aria-hidden="true"></span><span>Repassar UTMs da visita</span></label>
            </div></section>
          <section class="card"><header class="card__head"><h2>Retorno após o pagamento (obrigado)</h2></header>
            <label class="field field--full"><span class="field__label">Endereço público do site (para montar os links)</span><input class="input mono" name="successUrl" value="${esc(P.successUrl)}" placeholder="https://lovecupido.com.br/" inputmode="url"><span class="field__help">Vazio = usa o endereço atual do painel (serve só para testes).</span></label>
            <ul class="statlist" data-thanks>${LOCS.map(([lo, l]) => `<li><span>${l}</span><span class="mono break">${esc(base(lo))}</span></li>`).join('')}</ul>
            <p class="field__help"><b>Cole cada endereço também na Kiwify</b> (configurações do produto/oferta → redirecionamento após a compra). A página <code>obrigado.html</code> mostra o andamento e <b>não marca o pedido como pago</b>: quem confirma é você (manual ou evento colado).</p></section>
          <section class="card"><header class="card__head"><h2>Identificadores (não secretos)</h2></header><div class="form-grid">
            <label class="field"><span class="field__label">Id da loja (store_id)</span><input class="input mono" name="storeId" value="${esc(P.ids.store)}" maxlength="80"></label>
            ${PRODS.map(([pr, pn]) => `<label class="field"><span class="field__label">product_id · ${pn}</span><input class="input mono" name="pid_${pr}" value="${esc((P.ids.products || {})[pr] || '')}" maxlength="80"><span class="field__help">Ajuda a identificar o produto num evento colado.</span></label>`).join('')}
            <p class="callout callout--warn field--full">${icon('alert')}<span>Não cole aqui token, secret, chave de API nem senha: o campo recusa caracteres além de letras, números e <code>- _ : .</code>, mas a regra é sua. Segredos ficam num servidor.</span></p></div></section>
          <div class="savebar savebar--sticky"><span data-dirty hidden>${icon('info')} Alterações não salvas</span><button type="reset" class="btn btn--ghost">Descartar</button><button type="submit" class="btn btn--primary">${icon('check')} Salvar pagamentos</button></div>
        </form>
        <section class="card" aria-labelledby="h-wh"><header class="card__head"><h2 id="h-wh">Webhook: importar evento colado</h2></header>
          <div class="callout callout--info">${icon('info')}<div><b>Sem servidor não há webhook automático.</b> Uma página estática não consegue receber chamadas da Kiwify. Enquanto não houver backend, copie o evento (ou o dado da venda) e cole aqui: o painel acha o pedido por id do pedido (TrackingParameters.src), referência externa ou e-mail + produto, e atualiza o status (pago, reembolsado ou cancelado) — ou cria o pedido se ele não existir. Tudo fica na auditoria.</div></div>
          <label class="field field--full"><span class="field__label">JSON do evento</span><textarea class="input mono" rows="9" data-wh placeholder='{ "webhook_event_type": "order_approved", … }' spellcheck="false"></textarea></label>
          <div class="btn-row"><button type="button" class="btn btn--primary" data-wh-go>${icon('upload')} Importar evento</button><button type="button" class="btn btn--ghost" data-sample="approved">Modelo: aprovado</button><button type="button" class="btn btn--ghost" data-sample="refunded">Modelo: reembolsado</button><button type="button" class="btn btn--ghost" data-sample="chargeback">Modelo: chargeback</button></div>
          <p class="field__help">Os modelos são <b>TEMPLATES</b> montados a partir do formato conhecido dos webhooks da Kiwify (valores em centavos como texto, <code>order_status</code>, <code>Customer</code>, <code>Product</code>, <code>TrackingParameters</code>). Confira os nomes exatos dos campos e eventos na documentação da sua conta.</p>
          <details class="more"><summary>Contrato do endpoint que um backend futuro deve implementar</summary><div class="doc">
            <pre class="mono small">POST /api/webhooks/kiwify?signature=&lt;hmac&gt;
Content-Type: application/json

1. Ler o corpo BRUTO (antes de parsear).
2. Calcular HMAC-SHA1 do corpo bruto com o token do webhook (variável de ambiente KIWIFY_WEBHOOK_TOKEN, nunca no front)
   e comparar em tempo constante com o parâmetro "signature" da URL. Diferente → 401, sem processar. (Confirme o algoritmo na doc da Kiwify.)
3. Idempotência: guardar order_id + webhook_event_type já processados; repetido → 200 sem efeito.
4. Mapear: order_approved → status "pago" (marcar paidAt, validade do plano 24h, enviar o link do presente por e-mail ao Customer.email)
           order_refunded → "reembolsado" · chargeback / order_refused → "cancelado" · pix_created/billet_created → manter "pendente".
5. Achar o pedido: TrackingParameters.src (= id do nosso pedido LC-…), senão order_id já salvo (extRef), senão e-mail + produto; se não existir, criar.
6. Moeda/valor: Commissions.currency + charge_amount (menor unidade; KRW/JPY já são inteiros).
7. Responder 200 rápido (&lt; 5 s); trabalho pesado em fila. Registrar tudo em auditoria. Nunca logar o token.</pre>
            <p class="small muted">Formato do banco: ver js/gift/db.js (orders: locale, currency, provider, extRef). O painel atual implementa o mesmo mapeamento no navegador, com o evento colado.</p></div></details></section>`;

      const f = $('[data-form]', el), dirty = () => { $('[data-dirty]', el).hidden = false; };
      const hostsNow = () => f.allowHosts.value.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
      const checkLink = (inp) => {
        const k = inp.dataset.link, msg = $(`[data-msg="${k}"]`, el), v = inp.value.trim();
        const [pr, pl, lo] = k.split('|'); void pr; void pl;
        let st = '';
        if (!v) st = P.mode[lo] === 'kiwify' || f['mode_' + lo].value === 'kiwify' ? 'link vazio: usará a demonstração' : '';
        else { const r = window.LCPay.validateUrl(v, hostsNow()); st = r.ok ? '' : r.error; }
        msg.textContent = st; msg.className = 'pay-msg' + (st ? (v ? ' is-bad' : ' is-warn') : '');
        inp.classList.toggle('is-invalid', !!(v && st));
        $(`[data-test="${k}"]`, el).disabled = !v || !!st;
      };
      const refresh = () => { $$('[data-link]', el).forEach(checkLink); LOCS.forEach(([lo]) => { $(`[data-count="${lo}"]`, el).textContent = `${$$(`[data-link$="|${lo}"]`, el).filter((i) => i.value.trim()).length} de 9`; }); };
      refresh();
      f.addEventListener('input', () => { dirty(); refresh(); const sb = f.successUrl.value; P.successUrl = sb; $('[data-thanks]', el).innerHTML = LOCS.map(([lo, l]) => `<li><span>${l}</span><span class="mono break">${esc(base(lo))}</span></li>`).join(''); });
      f.addEventListener('reset', () => setTimeout(() => { $('[data-dirty]', el).hidden = true; refresh(); }, 0));
      $$('[data-tab]', el).forEach((b) => b.addEventListener('click', () => {
        $$('[data-tab]', el).forEach((x) => { x.setAttribute('aria-selected', String(x === b)); x.setAttribute('aria-checked', String(x === b)); });
        $$('[data-panel]', el).forEach((pn) => { pn.hidden = pn.dataset.panel !== b.dataset.tab; });
      }));
      $$('[data-test]', el).forEach((b) => b.addEventListener('click', () => {   // só no clique do administrador
        const inp = $(`[data-link="${b.dataset.test}"]`, el), r = window.LCPay.validateUrl(inp.value, hostsNow());
        if (r.ok) window.open(r.url, '_blank', 'noopener,noreferrer');
      }));
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const links = {}; $$('[data-link]', el).forEach((i) => { if (i.value.trim()) links[i.dataset.link] = i.value.trim(); });
        const mode = {}; LOCS.forEach(([lo]) => { mode[lo] = f['mode_' + lo].value; });
        const pids = {}; PRODS.forEach(([pr]) => { if (f['pid_' + pr].value.trim()) pids[pr] = f['pid_' + pr].value.trim(); });
        try {
          await DB.payments.save({ mode, links, allowHosts: hostsNow(), params: { name: f.p_name.value, email: f.p_email.value, phone: f.p_phone.value, ref: f.p_ref.value, ref2: f.p_ref2.value },
            prefill: f.prefill.checked, utm: f.utm.checked, successUrl: f.successUrl.value, ids: { store: f.storeId.value, products: pids } });
          $('[data-dirty]', el).hidden = true;
          const warn = LOCS.filter(([lo]) => mode[lo] === 'kiwify' && $$(`[data-link$="|${lo}"]`, el).some((i) => !i.value.trim())).map((l) => l[1]);
          U.toast(warn.length ? `Salvo. Atenção: links vazios em ${warn.join(', ')} (essas combinações usam a demonstração).` : 'Configuração de pagamentos salva.', warn.length ? 'info' : undefined);
        } catch (er) { U.err(er); }
      });
      const wh = $('[data-wh]', el);
      $$('[data-sample]', el).forEach((b) => b.addEventListener('click', () => { wh.value = JSON.stringify(SAMPLE[b.dataset.sample], null, 2); }));
      $('[data-wh-go]', el).addEventListener('click', async () => {
        try {
          await A.loadLocales();
          const { ev, amount, cur } = parseEvent(wh.value, P);
          if (!ev.status) throw new Error(`Evento "${ev.eventType || '?'}" não muda o status de um pedido (só aprovado, reembolsado, chargeback e recusado mudam). Nada foi importado.`);
          const orders = await DB.orders.list();
          const hit = (ev.matchId && orders.find((o) => o.id === ev.matchId)) || (ev.extRef && orders.find((o) => o.extRef === ev.extRef)) || orders.filter((o) => o.provider === 'kiwify' && o.customer.email === ev.email && (!ev.product || o.product === ev.product)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] || null;
          const msg = hit ? `Pedido ${hit.id} (${U.STATUS[hit.status][0]}) será marcado como ${U.STATUS[ev.status][0]}.` : `Nenhum pedido corresponde. Será CRIADO um pedido ${U.STATUS[ev.status][0].toLowerCase()} de ${U.money(amount, cur)} para ${ev.email || 'cliente sem e-mail'}.`;
          if (!(await U.confirm({ title: 'Importar este evento?', message: msg + ' Isto só muda dados deste painel; nenhum dinheiro é movimentado.', confirmText: 'Importar' }))) return;
          const r = await DB.orders.applyEvent(ev);
          U.toast(r.created ? `Pedido ${r.order.id} criado (${r.order.status}).` : `Pedido ${r.order.id}: ${r.prev} → ${r.order.status}.`);
        } catch (er) { U.err(er); }
      });
    },
  };
})();
