# Love Cupido × Kiwify (checkout hospedado, configurável no painel)

> **Resumo honesto.** Esta integração só liga **links**: o painel guarda, por idioma, o endereço do checkout da Kiwify de cada produto × plano, e o botão de pagar do site leva o cliente até lá. Não existe servidor: não há webhook automático, não há consulta à API da Kiwify, não há confirmação de pagamento sozinha. O **modo Demonstração continua sendo o padrão** (nada é cobrado). A Kiwify é uma plataforma **voltada ao Brasil**: vender em **KRW, JPY ou USD** por ela depende da sua conta (moedas, meios de pagamento, países atendidos). **Confirme isso na Kiwify antes de ligar o modo Kiwify nas lojas ko/ja/en.** Este material não promete que isso seja possível.

## 1. O que foi implementado

| Parte | Onde | Observação |
|---|---|---|
| Seção "Pagamentos / Kiwify" (só o papel **Dono**) | `admin.html#/payments`, `js/admin/views-payments.js` | modo por idioma, matriz de links, domínios próprios, parâmetros, endereços de retorno, ids não secretos, webhook colado |
| Dados | `lc.db.v1.settings` → `payments` (via `LCDB.payments.get/save`, `js/gift/db.js`) | só dados públicos; sem segredos |
| Redirecionamento no checkout | `js/gift/pay.js` (igual nos 4 idiomas) + gancho em cada `js/gift/checkout.js` | cria o pedido **pendente** e navega ao link |
| Página de retorno | `obrigado.html` + `js/gift/obrigado.js` em `/`, `/ko/`, `/ja/`, `/en/` | mostra o andamento; **nunca** marca como pago |
| Pedido no painel | Pedidos → detalhe | provedor, referência externa, **Marcar como pago (manual)**, envio do link no idioma do cliente |
| Evento colado ("webhook" manual) | Pagamentos / Kiwify → "Importar evento" | pago / reembolsado / cancelado; acha por id, ref. externa ou e-mail + produto; cria se não existir |
| Diagnóstico | Conteúdo e ajustes → **Verificar integração** | ✔/⚠/✖ por loja, inclusive links da Kiwify vazios e fallbacks ocorridos |

Limites de segurança (por projeto): nenhuma chamada de rede à Kiwify é feita pelo site ou pelo painel (só o cliente navega até o link, num clique dele); o link só é aceito se for **https** em `pay.kiwify.com.br`, `kiwify.app`, `kiwify.com.br` (ou num domínio próprio que o dono libere); segredos nunca são guardados (ver seção 6).

## 2. Como criar produtos e ofertas na Kiwify (passo a passo)

1. Na sua conta Kiwify, crie **um produto por tipo de presente** (Retrospectiva, Livro, Retrospectiva + Livro) ou um produto com ofertas diferentes; o importante é ter **um link de checkout para cada combinação produto × plano** (3 × 3 = 9) **por moeda/loja** que você quiser vender.
2. Para cada plano (24 horas / Para sempre / Completo) crie uma **oferta** com o preço **igual ao preço da loja** (Painel → Planos e preços, moeda daquele idioma). Preço diferente entre o site e a Kiwify = o cliente vê um valor no site e paga outro.
3. **Moedas:** a loja brasileira vende em BRL. Para ko/ja/en, veja na Kiwify se a sua conta aceita cobrar em KRW/JPY/USD e quais meios de pagamento existem para compradores de fora do Brasil. Se não houver, **deixe essa loja em "Demonstração"** (ou use outro provedor no futuro).
4. Copie o **link do checkout** de cada oferta (formato típico `https://pay.kiwify.com.br/xxxxxxx`).
5. No painel: **Pagamentos / Kiwify → Links do checkout**, escolha a loja (aba), cole o link na célula do produto × plano. A célula avisa "link vazio" ou o motivo se o endereço for recusado. "Testar link" abre o endereço numa nova aba **somente quando você clica**.
6. Em **Retorno após o pagamento**, informe o endereço público do site e **cole os endereços de `obrigado.html` mostrados ali na Kiwify** (configuração de redirecionamento pós-compra do produto/oferta). Exemplos: `https://seusite.com.br/obrigado.html`, `https://seusite.com.br/ko/obrigado.html`, `…/ja/…`, `…/en/…`.
7. Em **Modo por loja**, mude a loja para **Kiwify** e salve. Faça uma compra de teste (na Kiwify existe modo de teste/ofertas de baixo valor; confirme na sua conta) antes de divulgar.
8. Abra **Conteúdo e ajustes → Verificar integração**: deve mostrar ✔ para "Kiwify ligado e os 9 links preenchidos".

Se o link de uma combinação estiver **vazio**, o checkout daquela combinação usa a **demonstração** (o cliente não vê aviso; o painel registra o fallback em "Verificar integração").

## 3. O que acontece quando o cliente clica em pagar (modo Kiwify)

1. O cliente revisa o pedido e informa o e-mail.
2. O site grava o pedido como **pendente** (`provider: "kiwify"`, `locale`, `currency`, snapshot do rascunho em `draftRef`).
3. O navegador vai para `link-da-oferta?name=…&email=…&src=LC-XXXXXX&sck=ko-retro-sempre` (+ UTMs da visita, se ligado). `src` = id do nosso pedido; `sck` = `idioma-produto-plano`.
4. Depois de pagar, a Kiwify redireciona para `obrigado.html` (se configurado). A página diz que o link do presente chega **depois da confirmação**.
5. Alguém **confirma o pagamento no painel**: *Marcar como pago (manual)* (depois de ver a venda na Kiwify) ou colando o evento em *Importar evento*. O link do presente e o QR Code ficam no detalhe do pedido (copiar, QR, "Enviar link" por e-mail/WhatsApp no idioma do cliente).

> **Parâmetros de pré-preenchimento:** `name`, `email`, `phone`, `src`, `sck` e `utm_*` são **suposições de melhor esforço**. Confirme na documentação/painel da Kiwify quais parâmetros o link de checkout aceita e ajuste os nomes em *Pré-preenchimento e rastreio* (todos editáveis; vazio = não enviar). Se a Kiwify ignorar `src`/`sck`, a correspondência do evento colado cai para **ref. externa** ou **e-mail + produto**.

## 4. Webhook: sem servidor não há automático

Uma página estática **não consegue receber** a chamada da Kiwify. Enquanto não existir backend:

- Abra a venda no painel da Kiwify, copie o JSON do evento (ou monte um igual ao modelo) e cole em **Pagamentos / Kiwify → Importar evento**. Há botões de **modelo** (aprovado, reembolsado, chargeback). Os modelos são **TEMPLATES** do formato conhecido (valores em centavos como texto; `order_status`; `Customer`; `Product`; `Commissions`; `TrackingParameters`): **confira os nomes na documentação da sua conta**.
- Mapeamento: `order_approved` → **pago** · `order_refunded` → **reembolsado** · `chargeback`, `order_refused` → **cancelado** · `pix_created`/`billet_created` não mudam nada.
- Como o pedido é achado: 1) `TrackingParameters.src` (id `LC-…`), 2) `order_id` já guardado como referência externa, 3) e-mail + produto (pedido Kiwify mais recente). Sem correspondência, um **pedido novo** é criado (locale/produto/plano vêm do `sck`; moeda/valor de `Commissions`).
- Antes de aplicar, o painel mostra o que vai acontecer e pede confirmação. Tudo vai para a **auditoria** e para a linha do tempo do pedido. Nenhum dinheiro é movimentado: são rótulos de status.

### Contrato do endpoint que um backend futuro deve implementar

```
POST /api/webhooks/kiwify?signature=<hmac>
Content-Type: application/json
```

1. Ler o **corpo bruto** antes de parsear.
2. Calcular o **HMAC-SHA1** do corpo bruto com o **token do webhook** (variável de ambiente, ex.: `KIWIFY_WEBHOOK_TOKEN`) e comparar, em tempo constante, com `signature` da URL. Diferente → `401` sem processar. *(Confirme o algoritmo e o parâmetro na documentação da Kiwify.)*
3. **Idempotência:** guardar `order_id` + `webhook_event_type`; repetido → `200` sem efeito.
4. Mapear status como na tabela acima; em `order_approved`: gravar `paidAt`, iniciar a validade do plano 24h, enviar o link do presente ao `Customer.email`.
5. Achar o pedido por `TrackingParameters.src` → `order_id` → e-mail + produto; criar se não existir.
6. Valor/moeda: `Commissions.currency` + `charge_amount` (menor unidade; KRW/JPY já são inteiros).
7. Responder `200` rápido; processar o resto em fila; registrar na auditoria; **nunca** logar o token.

O formato de dados do pedido está documentado no topo de `js/gift/db.js`.

## 5. Dados do pedido (convenções)

- `locale`: `pt|ko|ja|en` · `currency`: `BRL|KRW|JPY|USD` · valores na **unidade principal da moeda** (BRL/USD com centavos; KRW/JPY inteiros). Pedidos antigos sem esses campos valem `pt`/`BRL`.
- `provider`: `demo|kiwify` · `extRef`: referência externa (id do pedido na Kiwify) · `source`: `checkout|seed|webhook`.
- Planos: sobrescritas por moeda em `lc.db.v1.plans` (`BRL` no nível de cima, `byCurrency.KRW|JPY|USD`). Cupom fixo: `values:{BRL,KRW,JPY,USD}` (moeda ausente = não vale nela); mínimo por moeda em `minTotals`. Porcentagem vale em todas.
- Não há conversão cambial automática. Em Ajustes, as **cotações** (opcionais, digitadas por você) alimentam só a linha "≈ equivalente em BRL (estimativa)".

## 6. Segredos: o que **nunca** fica no navegador

- Token de webhook, *client secret*, chaves de API e senhas **não** são campos do painel e **não** vão para `localStorage`/IndexedDB (qualquer script da página pode ler o armazenamento). O painel só aceita ids (letras, números, `- _ : .`) e links públicos.
- O painel **não chama** a API da Kiwify (isso exigiria o segredo no navegador).
- Quando houver servidor: segredos em variáveis de ambiente/cofre do servidor; o front fala apenas com o seu backend.
- Autenticação do painel (PBKDF2 no navegador) é demonstração: quem tem acesso ao navegador tem os dados. Em produção, login e permissões precisam ficar no servidor.

## 7. Limites e pendências conhecidas

- Sem servidor: confirmação de pagamento **manual** (ou evento colado); sem reconciliação automática, sem e-mail automático de entrega.
- Nomes de parâmetros do link e formato exato dos eventos **não foram verificados contra a conta real da Kiwify** (sem rede nem credenciais neste ambiente): tratar como ponto de partida.
- Moedas/meios de pagamento para ko/ja/en na Kiwify: **a confirmar** com a Kiwify.
- Pedidos feitos em outro navegador não aparecem no painel (tudo é `localStorage` do navegador do dono); só um backend resolve isso.
- A tela de entrega (`delivered`) do modo demonstração continua existindo; no modo Kiwify o cliente não a vê (o pedido nasce pendente e sai para o provedor).
