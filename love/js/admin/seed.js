/* Love Cupido · painel admin · gerador de dados de DEMONSTRAÇÃO
   Pedidos fictícios dos últimos 90 dias nas 4 lojas (pt/BRL, ko/KRW, ja/JPY, en/USD; todos com demo: true e selo DEMO), mais
   contadores de funil coerentes, por idioma. Nomes e e-mails inventados (domínio example.com, reservado para exemplos). */
(function () {
  'use strict';
  const A = window.LCAdmin;
  const NAMES = {
    pt: { first: [['Ana'], ['Beatriz'], ['Camila'], ['Daniela'], ['Eduarda'], ['Fernanda'], ['Gabriela'], ['Helena'], ['Isabela'], ['Júlia'], ['Larissa'], ['Mariana'], ['Paula'], ['Rafaela'], ['Sofia'], ['André'], ['Bruno'], ['Caio'], ['Diego'], ['Eduardo'], ['Felipe'], ['Gustavo'], ['Henrique'], ['João'], ['Lucas'], ['Mateus'], ['Pedro'], ['Rafael'], ['Thiago']],
      last: [['Almeida'], ['Barbosa'], ['Cardoso'], ['Costa'], ['Dias'], ['Gomes'], ['Lima'], ['Martins'], ['Melo'], ['Nunes'], ['Oliveira'], ['Pereira'], ['Ribeiro'], ['Rocha'], ['Santos'], ['Silva'], ['Souza']], order: 'fl' },
    ko: { first: [['민서', 'minseo'], ['서연', 'seoyeon'], ['지우', 'jiwoo'], ['하윤', 'hayoon'], ['도윤', 'doyoon'], ['시우', 'siwoo'], ['예준', 'yejun'], ['지호', 'jiho'], ['수아', 'sua'], ['하은', 'haeun']], last: [['김', 'kim'], ['이', 'lee'], ['박', 'park'], ['최', 'choi'], ['정', 'jung'], ['강', 'kang']], order: 'lf' },
    ja: { first: [['ユイ', 'yui'], ['ハルト', 'haruto'], ['ミオ', 'mio'], ['ソウタ', 'sota'], ['サクラ', 'sakura'], ['レン', 'ren'], ['アオイ', 'aoi'], ['ヒナ', 'hina'], ['ユウト', 'yuto'], ['ミク', 'miku']], last: [['佐藤', 'sato'], ['鈴木', 'suzuki'], ['高橋', 'takahashi'], ['田中', 'tanaka'], ['伊藤', 'ito'], ['渡辺', 'watanabe']], order: 'lf' },
    en: { first: [['Emma'], ['Liam'], ['Olivia'], ['Noah'], ['Ava'], ['Ethan'], ['Mia'], ['Lucas'], ['Chloe'], ['Jack'], ['Grace'], ['Henry']], last: [['Smith'], ['Johnson'], ['Brown'], ['Taylor'], ['Miller'], ['Davis'], ['Clark'], ['Walker']], order: 'fl' },
  };
  const METHOD = {
    pt: { pix: 'Pix', card: (n) => `Cartão${n > 1 ? ` ${n}x` : ''}` }, ko: { pix: '간편결제', card: () => '카드' },
    ja: { pix: 'PayPay（QRコード払い）', card: () => 'クレジットカード（一括払い）' }, en: { pix: 'Apple Pay / Google Pay (demo)', card: () => 'Card' },
  };
  const FIXED = { CUPIDO5: { BRL: 5, KRW: 1000, JPY: 100, USD: 1 } };
  const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function build(PL0) {
    const r = rng(Date.now() & 0xffffffff);
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const weighted = (pairs) => { let x = r() * pairs.reduce((a, p) => a + p[1], 0); for (const p of pairs) { x -= p[1]; if (x <= 0) return p[0]; } return pairs[0][0]; };
    const LOCS = ['pt', 'ko', 'ja', 'en'];
    const PLOC = {}; LOCS.forEach((l) => { PLOC[l] = (A.locales && A.locales[l]) || (l === 'pt' ? PL0 : null); });
    const avail = LOCS.filter((l) => PLOC[l]);
    const people = {};
    avail.forEach((l) => {
      const N = NAMES[l]; people[l] = [];
      for (let i = 0; i < 45; i++) {
        const f = pick(N.first), la = pick(N.last);
        people[l].push({ name: N.order === 'lf' ? `${la[0]}${l === 'ja' ? ' ' : ''}${f[0]}` : `${f[0]} ${la[0]}`, first: f[0], email: `${fold(f[1] || f[0])}.${fold(la[1] || la[0])}${Math.floor(r() * 90 + 10)}@example.com` });
      }
    });
    const orders = [], stats = {}, statsLoc = {};
    const today = new Date(); today.setHours(12, 0, 0, 0);
    const used = new Set();
    for (let back = 89; back >= 0; back--) {
      const d = new Date(today); d.setDate(d.getDate() - back);
      const dow = d.getDay(), key = A.ui.dayISO(d);
      stats[key] = { view_index: 0, view_criar: 0, view_previa: 0, view_checkout: 0, checkout_started: 0, paid: 0 };
      statsLoc[key] = {};
      avail.forEach((loc) => {
        const share = { pt: 1, ko: 0.45, ja: 0.35, en: 0.5 }[loc];
        let lambda = (2.2 + (89 - back) * 0.045 + (dow === 0 || dow === 6 ? 1.4 : 0) + (back < 14 ? 2.5 : 0)) * share;
        if (d.getMonth() === 10 && d.getDate() >= 25 && d.getDate() <= 30) lambda += 3 * share;   // Black Friday
        const n = Math.max(0, Math.round(lambda + (r() - 0.5) * lambda * 0.8));
        const PL = PLOC[loc], CUR = PL.currency, ZERO = !!A.ZERO[CUR];
        const plans = PL.allPlans || PL.plans;
        const planById = (id) => plans.find((p) => p.id === id) || plans[0];
        let paid = 0;
        for (let k = 0; k < n; k++) {
          const who = r() < 0.12 ? pick(people[loc].slice(0, 12)) : pick(people[loc]);   // alguns clientes recorrentes
          const product = weighted([['retro', 42], ['livro', 30], ['both', 28]]);
          const plan = planById(weighted([['sempre', 55], ['24h', 25], ['completo', 20]]));
          const base = plan.price[product], old = (plan.old && plan.old[product]) || 0;
          let coupon = null, disc = 0;
          if (r() < 0.18) {
            const c = weighted([['AMOR10', 6], ['CUPIDO5', 3], ['NATAL15', d.getMonth() === 11 ? 6 : 0], ['BLACK20', d.getMonth() === 10 && d.getDate() >= 24 ? 8 : 0]]);
            const def = { AMOR10: ['pct', 10], CUPIDO5: ['fixed', FIXED.CUPIDO5[CUR]], NATAL15: ['pct', 15], BLACK20: ['pct', 20] }[c];
            disc = def[0] === 'pct' ? (ZERO ? Math.round(base * def[1] / 100) : Math.round(base * def[1]) / 100) : Math.min(base - (ZERO ? 1 : 0.01), def[1]);
            coupon = { code: c, type: def[0], value: def[1], discount: disc };
          }
          const total = ZERO ? Math.round(base - disc) : Math.round((base - disc) * 100) / 100;
          const method = loc === 'pt' ? (r() < 0.66 ? 'pix' : 'card') : (r() < 0.6 ? 'pix' : 'card');
          const inst = method === 'card' && loc === 'pt' ? weighted([[1, 5], [2, 3], [3, 2], [4, 2]]) : 1;
          const created = new Date(d); created.setHours(Math.floor(8 + r() * 15), Math.floor(r() * 60), Math.floor(r() * 60));
          if (created > new Date()) created.setTime(Date.now() - Math.floor(r() * 3600e3));
          const status = weighted([['pago', 88], ['cancelado', 4], ['reembolsado', 3], ['pendente', back < 2 ? 12 : 2]]);
          let id; do { id = 'LC-' + Math.floor(r() * 2176782336).toString(36).toUpperCase().padStart(6, '0'); } while (used.has(id)); used.add(id);
          const to = pick(NAMES[loc].first)[0];
          const slug = `${fold(who.first).replace(/[^a-z0-9]+/g, '') || 'amor'}-e-${fold(to).replace(/[^a-z0-9]+/g, '') || 'amor'}`;
          const kiwify = loc === 'pt' && r() < 0.1;
          const paidAt = status === 'pendente' ? null : new Date(created.getTime() + (method === 'pix' ? 90e3 : 20e3)).toISOString();
          const by = { id: 'checkout', name: 'Checkout' };
          const timeline = [{ at: created.toISOString(), by, type: 'created', text: kiwify ? 'Pedido criado, enviado ao checkout da Kiwify' : method === 'pix' ? 'Pedido criado, pagamento iniciado' : 'Pedido criado' }];
          if (paidAt) timeline.push({ at: paidAt, by: kiwify ? { id: 'system', name: 'Demonstração' } : by, type: 'status', text: 'Status: pendente → pago' });
          if (status === 'cancelado' || status === 'reembolsado') timeline.push({ at: new Date(Date.parse(paidAt) + 864e5 * (1 + Math.floor(r() * 4))).toISOString(), by: { id: 'system', name: 'Demonstração' }, type: 'status', text: `Status: pago → ${status}` });
          if (status === 'pago' || status === 'reembolsado') paid++;
          orders.push({
            id, createdAt: created.toISOString(), paidAt, status, customer: { name: who.name, email: who.email }, product, productName: PL.products[product].name,
            plan: plan.id, planName: plan.name, coupon, totals: { base, old, discount: disc, total, installments: inst, charged: total },
            locale: loc, currency: CUR, provider: kiwify ? 'kiwify' : 'demo', extRef: kiwify ? 'KW' + id.slice(3) : '',
            method, methodLabel: method === 'pix' ? METHOD[loc].pix : METHOD[loc].card(inst),
            gift: { draftId: 'demo_' + id.slice(3).toLowerCase(), slug, link: PL.giftBase + slug, from: who.first, to },
            draftRef: { id: 'demo_' + id.slice(3).toLowerCase(), name: `${who.first} & ${to}`, photos: 3 + Math.floor(r() * 18), updatedAt: created.toISOString() },
            notes: r() < 0.05 ? [{ at: created.toISOString(), by: { id: 'system', name: 'Demonstração' }, text: 'Cliente pediu para conferir o nome na capa.' }] : [], timeline,
          });
        }
        const started = Math.round(paid * (1.6 + r() * 0.5) + (n - paid));
        const vCheckout = Math.round(started * (1.25 + r() * 0.3));
        const vPrevia = Math.round(vCheckout * (1.4 + r() * 0.4));
        const vCriar = Math.round(vPrevia * (1.9 + r() * 0.5));
        const vIndex = Math.round(vCriar * (2.4 + r() * 0.8));
        const row = { view_index: vIndex, view_criar: vCriar, view_previa: vPrevia, view_checkout: vCheckout, checkout_started: started, paid };
        statsLoc[key][loc] = row;
        Object.keys(row).forEach((e) => { stats[key][e] += row[e]; });
      });
    }
    return { orders, stats, statsLoc };
  }

  A.seed = { build };
})();
