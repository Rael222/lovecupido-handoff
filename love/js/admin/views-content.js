/* Love Cupido · painel admin · Conteúdo e ajustes
   Marca, suporte, textos do checkout, faixa de manutenção, promoção, cotações, moeda de exibição, sessão — e "Verificar integração".
   Textos por idioma: pt = campos de nível superior em LCDB.settings; ko/ja/en = settings.i18n.<idioma> (js/gift/db.js). Todos valem na próxima
   abertura da página pública daquele idioma (plans.js / LCDB.notice() leem o localStorage na carga). */
(function () {
  'use strict';
  const A = window.LCAdmin, DB = window.LCDB, U = A.ui;
  const { esc, $, $$, icon } = U;
  const TABS = [['pt', 'Português (pt-BR)'], ['ko', '한국어 · Coreano'], ['ja', '日本語 · Japonês'], ['en', 'English · Inglês']];
  const PH = {
    pt: { guarantee: 'Garantia de 7 dias: não gostou, devolvemos o valor.', checkoutNote: 'Ex.: Dúvidas? Fale com a gente pelo WhatsApp.', successNote: 'Ex.: Guarde este link: é por ele que você edita o presente.', wa: '(11) 90000-0000', mail: 'contato@seudominio.com.br' },
    ko: { guarantee: '예: 7일 이내 마음에 들지 않으면 환불해 드려요.', checkoutNote: '예: 궁금한 점은 카카오톡/이메일로 문의해 주세요.', successNote: '예: 이 링크를 꼭 보관하세요. 선물을 수정할 때 필요해요.', wa: '+82 10-0000-0000', mail: 'hello@example.kr' },
    ja: { guarantee: '例：7日間の返金保証。', checkoutNote: '例：ご不明な点はメールでお問い合わせください。', successNote: '例：このリンクは大切に保管してください。', wa: '+81 90-0000-0000', mail: 'hello@example.jp' },
    en: { guarantee: 'E.g. 7-day money-back guarantee.', checkoutNote: 'E.g. Questions? Email us any time.', successNote: 'E.g. Keep this link: you need it to edit the gift.', wa: '+1 555 000 0000', mail: 'hello@example.com' },
  };
  const val = (s, loc, k) => loc === 'pt' ? (s[k] || '') : (((s.i18n || {})[loc] || {})[k] || '');

  /* ---------------- Verificar integração: abre cada página pública num iframe (mesma origem) e lê o que ela realmente aplicou */
  function frameLoad(src) {
    return new Promise((resolve) => {
      const f = document.createElement('iframe');
      f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
      f.style.cssText = 'position:fixed;left:-9999px;top:0;width:1280px;height:900px;border:0;visibility:hidden';
      let done = false;
      const fin = (ok) => { if (done) return; done = true; resolve({ ok, win: ok ? f.contentWindow : null, frame: f }); };
      f.onload = () => setTimeout(() => fin(true), 900);
      f.onerror = () => fin(false);
      setTimeout(() => fin(false), 9000);
      f.src = src + (src.includes('?') ? '&' : '?') + 'lcdiag=1';
      document.body.appendChild(f);
    });
  }
  const chip = (st, text, extra) => `<li class="diag__i diag__i--${st}"><span class="diag__ic" aria-hidden="true">${st === 'ok' ? '✔' : st === 'bad' ? '✖' : '⚠'}</span><span><b>${esc(text)}</b>${extra ? `<small class="muted block">${esc(extra)}</small>` : ''}</span></li>`;

  async function diagnose(host) {
    host.innerHTML = '<p class="muted" role="status">Abrindo cada página pública para conferir… (leva alguns segundos)</p>';
    await A.loadLocales();
    const S = await DB.settings.get(), PLV = await DB.plans.get(), coupons = await DB.coupons.list();
    let diagLog = []; try { diagLog = JSON.parse(localStorage.getItem('lc.pay.diag') || '[]'); } catch (e) { /* ignore */ }
    const out = [];
    for (const [code, label] of TABS) {
      const L = A.LOC[code], cur = L.cur, items = [];
      const dflt = A.locales[code];
      const land = await frameLoad(L.prefix + 'index.html');
      const co = await frameLoad(L.prefix + 'checkout.html');
      if (!land.ok || !dflt) items.push(chip('bad', 'Não foi possível abrir a landing ou ler o plans.js deste idioma', 'Abra o painel por http(s) a partir do site montado (build_site.py).'));
      else {
        const w = land.win, PL = w.LCGiftPlans;
        // 1) preços: o que a landing carregou == padrão + sobrescrita do admin para esta moeda
        const ovc = (await DB.plans.get(cur)) || { items: {} };
        let bad = [], n = 0;
        PL.allPlans.forEach((p) => {
          const d = dflt.defaults.find((x) => x.id === p.id) || {}, o = (ovc.items || {})[p.id] || {};
          ['retro', 'livro', 'both'].forEach((k) => { n++; const exp = o.price && o.price[k] != null ? o.price[k] : (d.price || {})[k]; if (+p.price[k] !== +exp) bad.push(`${p.id}/${k}: página ${p.price[k]} ≠ esperado ${exp}`); });
        });
        items.push(bad.length ? chip('bad', 'Preços da landing não batem com o painel', bad.slice(0, 3).join(' · ')) : chip('ok', `Preços lidos do plans.js (${cur}): ${n} valores conferem com o painel`));
        const txt = w.document.body.textContent || '';
        const feat = PL.plans.find((p) => p.featured) || PL.plans[0];
        const shown = feat && ['retro', 'livro', 'both'].some((k) => txt.includes(PL.num(feat.price[k])));
        items.push(shown ? chip('ok', `A landing mostra preços do plano "${feat.name}" (${PL.fmt(feat.price.retro)} / ${PL.fmt(feat.price.livro)} / ${PL.fmt(feat.price.both)})`) : chip('warn', 'Não achei o preço do plano em destaque no texto da landing', 'A landing pode formatar o preço de outro jeito; confira visualmente.'));
        // 2) banner
        const wantBanner = !!(S.maintenance && S.maintenance.on);
        const hasBanner = !!w.document.getElementById('lc-notice'), hasBanner2 = co.ok && !!co.win.document.getElementById('lc-notice');
        if (wantBanner) items.push(hasBanner && hasBanner2 ? chip('ok', 'Faixa de manutenção visível na landing e no checkout', (w.document.getElementById('lc-notice') || {}).textContent) : chip('bad', 'Faixa de manutenção ligada, mas não apareceu', `landing: ${hasBanner ? 'sim' : 'não'} · checkout: ${hasBanner2 ? 'sim' : 'não'}`));
        else items.push(!hasBanner && !hasBanner2 ? chip('ok', 'Faixa de manutenção desligada e ausente nas páginas') : chip('bad', 'Faixa aparece mesmo desligada'));
        // 3) contato de suporte
        const want = !!((code !== 'pt' && (val(S, code, 'supportWhatsApp') || val(S, code, 'supportEmail'))) || S.supportWhatsApp || S.supportEmail);
        const has = !!w.document.querySelector('.footer__support .lc-contact a, #askForm .lc-contact a');
        items.push(!want ? chip('warn', 'Sem contato de suporte configurado para este idioma', 'Preencha WhatsApp e/ou e-mail em Conteúdo e ajustes.') : has ? chip('ok', 'Contato de suporte presente no rodapé/FAQ da landing') : chip('bad', 'Contato configurado, mas não aparece na landing'));
        // 4) marca
        const brand = S.brandName || 'Love Cupido';
        if (brand !== 'Love Cupido') { const lg = w.document.querySelector('.footer__legal'); items.push(lg && lg.textContent.includes(brand) ? chip('ok', `Marca "${brand}" aplicada no rodapé`) : chip('bad', 'Marca personalizada não aplicada no rodapé')); }
        // 5) cupons
        const active = coupons.filter((c) => c.active && !(c.expiresAt && c.expiresAt < U.dayISO()));
        const okC = [], noCur = [];
        active.forEach((c) => { const r = PL.validateCoupon(c.code, {}); (r.ok ? okC : noCur).push(c.code); });
        items.push(noCur.length ? chip('warn', `Cupons válidos: ${okC.length} · sem valor em ${cur}: ${noCur.join(', ')}`, 'Cupons de valor fixo precisam do valor desta moeda (Cupons → editar).') : chip('ok', `Cupons válidos nesta loja: ${okC.length ? okC.join(', ') : 'nenhum ativo'}`));
        // 6) promoção coreana
        if (code === 'ko') items.push(chip(PL.promo && PL.promo.active ? 'ok' : 'warn', PL.promo && PL.promo.active ? `Promoção de lançamento ativa até ${PL.promo.endsAt || 'sem data'} (preço riscado)` : 'Promoção de lançamento desligada/encerrada: sem preço riscado'));
      }
      // 7) Kiwify
      const P = S.payments, mode = P.mode[code], miss = [];
      ['retro', 'livro', 'both'].forEach((pr) => ['24h', 'sempre', 'completo'].forEach((pl) => { if (!P.links[`${pr}|${pl}|${code}`]) miss.push(`${pr}/${pl}`); }));
      if (mode === 'kiwify') items.push(miss.length ? chip('bad', `Kiwify ligado, mas ${miss.length} de 9 links estão vazios (esses usam a demonstração)`, miss.join(', ')) : chip('ok', 'Kiwify ligado e os 9 links (produto × plano) estão preenchidos'));
      else items.push(chip(miss.length === 9 ? 'warn' : 'ok', miss.length === 9 ? 'Modo demonstração (padrão): nenhum link da Kiwify configurado' : `Modo demonstração; ${9 - miss.length} link(s) da Kiwify já salvos`));
      const fb = diagLog.filter((d) => d.locale === code).slice(-3);
      if (fb.length) items.push(chip('warn', `Já houve ${diagLog.filter((d) => d.locale === code).length} fallback(s) para a demonstração por link vazio`, fb.map((d) => `${d.product}/${d.plan} em ${U.fmtDateTime(d.at)}`).join(' · ')));
      // 8) checkout carrega os mesmos preços
      if (co.ok && co.win.LCGiftPlans) items.push(chip(co.win.LCGiftPlans.currency === cur ? 'ok' : 'bad', `Checkout usa a moeda ${co.win.LCGiftPlans.currency}`));
      [land, co].forEach((x) => { if (x.frame) x.frame.remove(); });
      out.push(`<section class="card diag__loc"><header class="card__head"><h3>${esc(label)} <small class="muted">${cur}</small></h3><span><a class="link" href="${L.prefix}index.html" target="_blank" rel="noopener">Landing ${icon('external')}</a> · <a class="link" href="${L.prefix}checkout.html" target="_blank" rel="noopener">Checkout ${icon('external')}</a></span></header><ul class="diag">${items.join('')}</ul></section>`);
    }
    host.innerHTML = out.join('') + '<p class="field__help">Cada página é aberta numa moldura invisível (mesma origem, sem contar nas métricas) e o painel lê o que ela aplicou. ✔ ok · ⚠ atenção · ✖ problema.</p>';
  }

  A.views.content = {
    watch: ['settings'],
    async render(el, p, ctx) {
      const s = await DB.settings.get();
      const canW = ctx.can('settings');
      const ro = canW ? '' : 'readonly';
      const tab = TABS.some((t) => t[0] === p.params.get('tab')) ? p.params.get('tab') : 'pt';
      const prev = (loc, page) => `<a class="link" href="${A.LOC[loc].prefix}${page}" target="_blank" rel="noopener">Pré-visualizar no site ${icon('external')}</a>`;
      const panel = (loc) => {
        const ph = PH[loc], n = (k) => `${loc}__${k}`;
        return `<div class="form-grid" data-panel="${loc}" ${loc === tab ? '' : 'hidden'}>
          <label class="field"><span class="field__label">WhatsApp de suporte${loc === 'pt' ? '' : ' (opcional)'}</span><input class="input" name="${n('supportWhatsApp')}" value="${esc(val(s, loc, 'supportWhatsApp'))}" inputmode="tel" placeholder="${esc(ph.wa)}" maxlength="40" ${ro}><span class="field__help">${loc === 'pt' ? 'Vale como contato padrão de todas as lojas sem contato próprio. Com DDD (Brasil) ou com código do país.' : 'Vazio = usa o do pt-BR. Inclua o código do país.'}</span></label>
          <label class="field"><span class="field__label">E-mail de suporte${loc === 'pt' ? '' : ' (opcional)'}</span><input class="input" type="email" name="${n('supportEmail')}" value="${esc(val(s, loc, 'supportEmail'))}" placeholder="${esc(ph.mail)}" ${ro}><span class="field__help">Aparece no rodapé, no FAQ, no checkout e na tela de entrega.</span></label>
          <label class="field field--full"><span class="field__label">Garantia (checkout)</span><input class="input" name="${n('guarantee')}" value="${esc(val(s, loc, 'guarantee'))}" placeholder="${esc(ph.guarantee)}" maxlength="160" ${ro}><span class="field__help">Vazio = texto padrão do idioma.</span></label>
          <label class="field field--full"><span class="field__label">Nota abaixo do pagamento</span><textarea class="input" name="${n('checkoutNote')}" rows="2" maxlength="300" placeholder="${esc(ph.checkoutNote)}" ${ro}>${esc(val(s, loc, 'checkoutNote'))}</textarea></label>
          <label class="field field--full"><span class="field__label">Nota na tela de entrega</span><textarea class="input" name="${n('successNote')}" rows="2" maxlength="300" placeholder="${esc(ph.successNote)}" ${ro}>${esc(val(s, loc, 'successNote'))}</textarea></label>
          ${loc === 'pt' ? `<label class="field field--full"><span class="field__label">Texto da chave Pix (marcador) · só pt-BR</span><input class="input" name="pt__pixKeyText" value="${esc(s.pixKeyText)}" placeholder="Ex.: chave aleatória exibida após integrar o provedor" maxlength="120" ${ro}><span class="field__help">Só um texto mostrado junto do Pix de demonstração. Não cobra nada: o Pix real virá do provedor.</span></label>` : ''}
          <label class="field field--full"><span class="field__label">Texto da faixa de manutenção</span><input class="input" name="${n('maintenanceText')}" value="${esc(loc === 'pt' ? s.maintenance.text : val(s, loc, 'maintenanceText'))}" maxlength="200" placeholder="${loc === 'pt' ? '' : 'Vazio = texto padrão do idioma'}" ${ro}></label>
          <p class="field--full">${prev(loc, 'index.html')} · ${prev(loc, 'checkout.html')}</p></div>`;
      };
      const r = s.rates || {};
      el.innerHTML = `
        <div class="page-head"><div><h1 class="page-title">Conteúdo e ajustes</h1><p class="page-sub">Textos e contatos usados nas 4 lojas e no painel. Valem na próxima vez que a página pública daquele idioma for aberta.</p></div></div>
        <form class="settings" data-form novalidate>
          <section class="card"><header class="card__head"><h2>Marca</h2>${prev('pt', 'index.html')}</header><div class="form-grid">
            <label class="field"><span class="field__label">Nome da marca</span><input class="input" name="brandName" value="${esc(s.brandName)}" maxlength="60" ${ro}><span class="field__help">Aparece no rodapé das landings, no título das páginas, no painel e nas mensagens de envio.</span></label>
          </div></section>
          <section class="card"><header class="card__head"><h2>Textos, contato e manutenção por idioma</h2></header>
            <div class="seg" role="tablist" aria-label="Idioma dos textos">${TABS.map(([c, l]) => `<button type="button" role="tab" aria-selected="${c === tab}" aria-checked="${c === tab}" data-tab="${c}">${esc(l)}</button>`).join('')}</div>
            <label class="switch field--full" style="margin-top:12px"><input type="checkbox" name="maintOn" ${s.maintenance.on ? 'checked' : ''} ${canW ? '' : 'disabled'}><span class="switch__ui" aria-hidden="true"></span><span>Mostrar a faixa de manutenção nas landings, no editor, na prévia e no checkout (liga/desliga vale para todos os idiomas)</span></label>
            ${TABS.map(([c]) => panel(c)).join('')}
            <p class="field__help">Cada loja usa só os textos do próprio idioma: nada em português aparece na loja coreana, japonesa ou inglesa. Faixa sem texto próprio usa o padrão traduzido do idioma.</p>
          </section>
          <section class="card"><header class="card__head"><h2>Moeda de exibição e cotações</h2></header><div class="form-grid">
            <label class="field"><span class="field__label">Moeda padrão do Dashboard</span><select class="input" name="defaultCurrency" ${canW ? '' : 'disabled'}><option value="ALL">Todas (totais separados por moeda)</option>${A.CURS.map((c) => `<option value="${c}"${s.defaultCurrency === c ? ' selected' : ''}>${c}</option>`).join('')}</select><span class="field__help">Só muda o que o painel mostra ao abrir. O preço de cada loja é sempre na moeda dela.</span></label>
            <div class="field field--full"><span class="field__label">Cotações (opcional) · quantos R$ vale 1 unidade</span>
              <div class="form-grid">${['USD', 'KRW', 'JPY'].map((c) => `<label class="field"><span class="field__label">1 ${c} = R$</span><input class="input" type="number" name="rate_${c}" value="${r[c] || ''}" min="0" step="0.0001" placeholder="${{ USD: '5.50', KRW: '0.0040', JPY: '0.037' }[c]}" ${ro}></label>`).join('')}</div>
              <span class="field__help">Digitadas por você; não há integração com câmbio. Usadas <b>apenas</b> para a linha "≈ equivalente em BRL (estimativa)" quando há pedidos em mais de uma moeda. Nenhum total é convertido sem este rótulo.</span></div>
          </div></section>
          <section class="card"><header class="card__head"><h2>Promoção de lançamento (loja coreana)</h2>${prev('ko', 'index.html#plans')}</header><div class="form-grid">
            <label class="switch field--full"><input type="checkbox" name="promoOn" ${s.promo.on ? 'checked' : ''} ${canW ? '' : 'disabled'}><span class="switch__ui" aria-hidden="true"></span><span>Mostrar o preço riscado "de" (regra de lançamento coreana)</span></label>
            <label class="field"><span class="field__label">Termina em</span><input class="input" type="date" name="promoEnds" value="${esc(s.promo.endsAt)}" ${ro}><span class="field__help">Depois desta data (ou com a chave desligada) a landing e o checkout coreanos deixam de mostrar o preço riscado e a nota de lançamento.</span></label>
          </div></section>
          <section class="card"><header class="card__head"><h2>Sessão do painel</h2></header><div class="form-grid">
            <label class="field"><span class="field__label">Encerrar sessão após (min sem uso)</span><input class="input" type="number" name="sessionMinutes" value="${s.sessionMinutes}" min="5" max="720" ${ro}></label>
            <label class="field"><span class="field__label">Bloquear a tela após (min sem uso)</span><input class="input" type="number" name="lockMinutes" value="${s.lockMinutes}" min="1" max="720" ${ro}></label>
            <p class="callout callout--info field--full">${icon('info')}<span>${esc(DB.auth.note)}</span></p>
          </div></section>
          ${canW ? `<div class="savebar savebar--sticky"><span data-dirty hidden>${icon('info')} Alterações não salvas</span><button type="reset" class="btn btn--ghost">Descartar</button><button type="submit" class="btn btn--primary">${icon('check')} Salvar ajustes</button></div>` : ''}
        </form>
        <section class="card" aria-labelledby="h-diag"><header class="card__head"><h2 id="h-diag">Verificar integração</h2><button type="button" class="btn btn--ghost btn--sm" data-diag>${icon('refresh')} Rodar verificação</button></header>
          <p class="field__help">Confere, em cada loja, se a landing leu os preços do painel, se a faixa de manutenção aparece, se há contato de suporte, se os cupons valem na moeda, e se os links da Kiwify estão configurados. Salve os ajustes antes.</p>
          <div data-diag-out></div></section>`;
      const f = $('[data-form]', el);
      $$('[data-tab]', el).forEach((b) => b.addEventListener('click', () => {
        $$('[data-tab]', el).forEach((x) => { x.setAttribute('aria-selected', String(x === b)); x.setAttribute('aria-checked', String(x === b)); });
        ctx.setQuery({ tab: b.dataset.tab });
        $$('[data-panel]', el).forEach((pn) => { pn.hidden = pn.dataset.panel !== b.dataset.tab; });
      }));
      $('[data-diag]', el).addEventListener('click', async (e) => { const b = e.currentTarget; b.disabled = true; try { await diagnose($('[data-diag-out]', el)); } catch (er) { U.err(er); } b.disabled = false; });
      if (!canW) return;
      f.addEventListener('input', () => { $('[data-dirty]', el).hidden = false; });
      f.addEventListener('reset', () => setTimeout(() => { $('[data-dirty]', el).hidden = true; }, 0));
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const v = U.formData(f), i18n = {};
        ['ko', 'ja', 'en'].forEach((l) => { i18n[l] = {}; ['supportWhatsApp', 'supportEmail', 'guarantee', 'checkoutNote', 'successNote', 'maintenanceText'].forEach((k) => { i18n[l][k] = v[`${l}__${k}`] || ''; }); });
        const rates = {}; ['USD', 'KRW', 'JPY'].forEach((c) => { if (+v['rate_' + c] > 0) rates[c] = +v['rate_' + c]; });
        try {
          await DB.settings.save({
            brandName: v.brandName, supportWhatsApp: v.pt__supportWhatsApp, supportEmail: v.pt__supportEmail, pixKeyText: v.pt__pixKeyText,
            guarantee: v.pt__guarantee, checkoutNote: v.pt__checkoutNote, successNote: v.pt__successNote, i18n,
            maintenance: { on: f.maintOn.checked, text: v.pt__maintenanceText }, defaultCurrency: v.defaultCurrency, rates,
            promo: { on: f.promoOn.checked, endsAt: v.promoEnds || '' }, sessionMinutes: +v.sessionMinutes, lockMinutes: +v.lockMinutes,
          });
          $('[data-dirty]', el).hidden = true;
          U.toast('Ajustes salvos.');
        } catch (er) { U.err(er); }
      });
    },
  };
})();
