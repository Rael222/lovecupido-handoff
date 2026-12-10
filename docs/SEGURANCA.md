# Love Cupido · segurança e publicação

9 de dezembro de 2026 · Testes defensivos e não destrutivos

## Publicação em lovecupido.com

O site novo está no domínio principal, servido pelo proxy da Cloudflare com TLS Full (strict). Os quatro idiomas mantêm URLs próprias. A loja WooCommerce continua operando na instalação original, com a mesma área do cliente, pedidos e recuperação de senha. [Página inicial](https://lovecupido.com/) · [Área do cliente](https://lovecupido.com/minha-conta/) · [TLS Full (strict)](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/)

A entrada pela raiz considera o país do IP informado pelo proxy. Brasil abre em português, Coreia do Sul em coreano, Japão em japonês e os demais em inglês. A escolha no seletor de idioma prevalece nas próximas visitas. Os testes de Brasil, Coreia, Japão e Estados Unidos usaram códigos de país controlados na origem. Também foi verificada uma visita pública pelo ponto de presença da Cloudflare no Brasil. [Geolocalização por IP da Cloudflare](https://developers.cloudflare.com/network/ip-geolocation/)

## Painel do cliente e mascotes

A página autenticada do WooCommerce ganhou os atalhos disponíveis de pedidos, dados da conta e criação de presente. O botão principal abre o fluxo existente de criação e a ação secundária abre o editor novo em demonstração. Foram conferidas uma sessão autenticada e uma sessão anônima, os cabeçalhos sem armazenamento em cache e as rotas de login e recuperação. O link de conta está no cabeçalho e no menu móvel das quatro versões. O teste no Brave confirmou a abertura do menu, o link de conta, os mascotes, a aba do produto e o carregamento do editor em cada idioma.

Foram aplicadas duas poses do cupido da referência, produzidas com o Nano Banana 3 no Higgsfield, nas quatro páginas iniciais e no painel autenticado. A animação leve das landings respeita a preferência do navegador por movimento reduzido.

## Auditoria e correções em produção

| Controle | Estado | Evidência |
| --- | --- | --- |
| JetEngine | Corrigido e verificado | A versão 3.8.14.3 estava dentro da faixa do CVE-2026-97237. Atualizei pelo WordPress para 3.9.2, confirmei a versão ativa e reabri a área do cliente. Uma cópia de reversão do plugin está na raiz privada do domínio, fora de public_html. |
| Sessão e código no WordPress | Verificado | A área autenticada envia Cache-Control private, no-store. O editor de código de plugins recusou acesso mesmo com a sessão de administração. O formulário público de conta aceita submissões apenas para a própria origem. |
| Limite de login | Ativo no painel do Cloudflare | A regra conta POST por IP nas rotas de login WordPress e WooCommerce. O limite configurado é de oito solicitações em dez segundos e o bloqueio tem duração de dez segundos. A regra foi verificada no painel. |
| DNSSEC e TLS | Verificados | O registro DS do Cloudflare foi publicado no registrador Hostinger. O resolvedor validou as respostas de DS e de A. As respostas HTTPS do domínio vieram pelo proxy. |
| Cópia automatizada e IA | Verificado | O Cloudflare está configurado para bloquear coleta de treinamento e agentes. Requisições de teste identificadas como GPTBot, ClaudeBot e DeepSeekBot receberam 403. A busca permaneceu habilitada na política de IA. Uma regra adicional bloqueia o uso externo de scripts, estilos, capturas e mascotes no navegador. |
| Código e arquivos internos | Verificado | As páginas oficiais passaram pelos testes de CSP e integridade. O servidor bloqueou o caminho interno, os ZIPs de publicação, arquivos protegidos de backup e rotas executáveis sob uploads. |
| Dependências | Revisão dirigida | O npm audit do build retornou zero avisos conhecidos. WordPress 7.1.5, WooCommerce 11.3.1 e Stripe 11.1.1 estão acima ou no limite corrigido dos avisos verificados nesta rodada. JetFormBuilder 3.6.8.3, Rank Math SEO 1.0.280, WPCode Lite 2.4.0 e Mercado Pago 8.9.3 estão acima das faixas afetadas dos avisos conferidos. O Elementor Pro 4.2.3 permanece instalado. O WordPress indicou a versão 4.4.3, com atualização automática indisponível. |

[Advisory do JetEngine](https://patchstack.com/database/wordpress/plugin/jet-engine/vulnerability/wordpress-jetengine-plugin-3-8-14-3-cross-site-scripting-xss-vulnerability-2) · [WordPress 7.1.5](https://make.wordpress.org/hosting/?replies=none) · [WooCommerce no GitHub](https://github.com/woocommerce/woocommerce/security) · [Avisos do WooCommerce](https://patchstack.com/database/Wordpress/Plugin/woocommerce/vulnerabilities) · [Aviso do Stripe](https://patchstack.com/database/wordpress/plugin/woocommerce-gateway-stripe/vulnerability/wordpress-woocommerce-stripe-payment-gateway-plugin-11-1-0-customer-password-stored-in-plaintext-vulnerability)

A [documentação do Elementor Pro](https://elementor.com/pro/Changelog/) registra melhorias de segurança posteriores à versão instalada. Também foram consultados os avisos de [JetFormBuilder](https://patchstack.com/database/wordpress/plugin/jetformbuilder/vulnerabilities), [Rank Math](https://patchstack.com/database/wordpress/plugin/seo-by-rank-math/vulnerabilities), [WPCode](https://patchstack.com/database/wordpress/plugin/insert-headers-and-footers/vulnerabilities) e [Mercado Pago](https://wpscan.com/plugin/woocommerce-mercadopago/).

O backup manual completo aparecia em processamento na última consulta. O hPanel mostrava um backup automático de 9 de dezembro às 03h04 e a cópia isolada do JetEngine havia sido concluída antes da atualização.

A injeção automática do beacon de desempenho foi desativada no Cloudflare para manter a política de scripts. O ZIP de publicação está oculto e retorna HTTP 403. Foram usados pedidos HTTP comuns, uma sessão de administração existente e testes do navegador. A regra de limitação foi inspecionada sem disparar tentativas em massa. Pagamentos reais e transações de terceiros ficaram fora da verificação. [Política de IA da Cloudflare](https://developers.cloudflare.com/bots/additional-configurations/block-ai-bots/) · [Limitação de tráfego](https://developers.cloudflare.com/waf/rate-limiting-rules/parameters/) · [Configuração do beacon](https://developers.cloudflare.com/rules/configuration-rules/settings/)

## Modelo de ameaças

```mermaid
flowchart LR
    V["Visitante"] -->|HTTPS| C["Cloudflare"]
    C -->|TLS estrito| H["Hostinger"]
    H --> L["Landings e editor"]
    H --> W["WordPress"]
    W --> A["Contas e pedidos WooCommerce"]
    L --> B["Rascunhos do navegador"]
```

| Risco | Impacto | Mitigação e limite |
| --- | --- | --- |
| Tentativas automatizadas de login | Acesso indevido a contas | Limitação por IP na borda e regras de autenticação existentes do WordPress. Tentativas distribuídas continuam sujeitas aos controles da própria conta e do WordPress. |
| Coleta e clonagem da vitrine | Reutilização de textos, imagens e marca | Bloqueio de categorias de IA, bloqueio de incorporação, minificação, SRI e aviso de domínio. O código e as imagens necessários à página pública continuam legíveis pelo navegador. |
| Exposição de arquivos privados ou de desenvolvimento | Divulgação de código ou dados do comércio | Rotas e pastas protegidas na origem. A cópia de reversão do plugin permanece fora da raiz pública. O acesso de FTP foi preservado por DNS, então as regras da origem continuam essenciais. |
| Dependência desatualizada no WordPress | Comprometimento da instalação ou de sessões | Atualização confirmada do JetEngine. As atualizações restantes precisam ser avaliadas conforme versão, fornecedor e compatibilidade com o checkout. |
| Roteamento ou cache incorreto | Idioma errado ou exposição de sessão | Escolha de idioma prevalece e a raiz geográfica e a conta usam no-store. Pedidos e identidade permanecem sob a autorização do WooCommerce. |

A modelagem relaciona o roteamento em `tools/hostinger/root-routes.conf`, o país em `tools/hostinger/geo.php`, os cabeçalhos e atalhos em `tools/hostinger/lc-client-area.php`, o build em `tools/build_site.py` e as regras da borda verificadas no Cloudflare. [ASVS no GitHub](https://github.com/OWASP/ASVS) · [Sessões no OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) · [Proteção contra automação no OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Bot_Management_and_Anti-Automation_Cheat_Sheet.html) · [Hardening do WordPress](https://developer.wordpress.org/advanced-administration/security/hardening/)

## Conferência do deploy_v6.zip em 10 de dezembro

Comparei os 1.640 arquivos do ZIP do Claude com um build novo dos quatro diretórios de fontes. O ZIP e o build têm os mesmos bytes em 1.580 arquivos. As 60 diferenças correspondem às alterações de publicação, segurança, integração com o painel, mascotes e preferência de idioma. O build contém nove arquivos adicionais, com as duas imagens do mascote em cada idioma e o sitemap.

As quatro landings e os quatro editores públicos correspondem byte a byte ao build atual. Testei em tela móvel o menu, o atalho da conta, os mascotes, a troca de aba do produto e a abertura do editor. A página de login respondeu HTTP 200 com `Cache-Control: private, no-store`. O caminho interno, o painel de demonstração e uma requisição identificada como GPTBot responderam HTTP 403.

O ZIP é anterior à implantação e traz um `.htaccess` configurado para o domínio temporário. A atualização do Claude já está incorporada à versão ativa de lovecupido.com. Nenhum novo upload foi necessário.

## Histórico no endereço temporário

Os estados nesta seção são anteriores à publicação em lovecupido.com, documentada no início deste relatório.

### Site no ar

A atualização foi publicada em `public_html` do site novo na Hostinger. As quatro páginas abriram com HTTP 200 e passaram pelos testes no navegador. [Português](https://educated-seashell-nightingale-47.hostingersite.com/) · [Coreano](https://educated-seashell-nightingale-47.hostingersite.com/ko/) · [Japonês](https://educated-seashell-nightingale-47.hostingersite.com/ja/) · [Inglês](https://educated-seashell-nightingale-47.hostingersite.com/en/)

| Controle | Estado | Evidência |
| --- | --- | --- |
| Painel administrativo e arquivos de desenvolvimento | Verificado no servidor | O painel, os scripts administrativos e os quatro arquivos de teste retornaram HTTP 403. O build exclui o painel, seus recursos, os testes e as páginas de laboratório. |
| Política de conteúdo (CSP) | Verificada no servidor e no navegador | A política passou a bloquear scripts embutidos sem hash autorizado, objetos e enquadramento por sites externos. Foram verificadas as telas principais, os exemplos e as prévias do livro em português e inglês. |
| Checkout de demonstração | Verificado no navegador | Foram removidos os campos de número do cartão, validade, código de segurança e nome no cartão nos quatro idiomas. O teste cobriu a interação com a aba de cartão de demonstração. |
| Rastreamento automatizado | Verificado no painel e por resposta HTTP | 22 bloqueios ativos no hPanel. A lista no servidor identifica 30 agentes ou tipos de coleta. Solicitações identificadas como GPTBot, DeepSeekBot, AI2Bot, TavilyBot e img2dataset receberam HTTP 403. Uma solicitação comum recebeu HTTP 200. |
| Reutilização de recursos por outros sites | Verificada por resposta HTTP | Scripts, estilos e capturas testados responderam HTTP 200 para a própria origem e HTTP 403 para incorporação externa, inclusive com o Referer suprimido. Os recursos testados também retornaram Cross-Origin-Resource-Policy com valor same-origin. |
| Integridade de scripts | Verificada no build e no site publicado | O build minifica 30 scripts próprios e publica hashes SHA-256 em atributos de integridade nas páginas correspondentes. Os hashes dos scripts ligados nas quatro landings conferiram com os arquivos servidos. |
| Proteção DDoS da Hostinger | Confirmada no painel | O painel indica mitigação automática e informou zero eventos nos últimos 30 dias. [Documentação da Hostinger](https://www.hostinger.com/support/5634639-what-is-a-ddos-attack-and-how-to-prevent-it-at-hostinger/) |
| Cloudflare e HTTPS no domínio próprio | Aguardam registro e acesso | `lovecupido.com.br` está disponível para registro. O dashboard do Cloudflare apresentou a tela de login. |

A Hostinger devolve um `robots.txt` próprio no endereço temporário, apesar de o novo arquivo estar em `public_html`. Por isso, o bloqueio efetivo foi conferido nas respostas HTTP e no hPanel. O build para o domínio final gerou o `robots.txt`, o sitemap e as referências canônicas para os quatro idiomas.

A extração substituiu os arquivos da atualização. O gerenciador ofereceu somente exclusão imediata e irreversível para o ZIP enviado. O arquivo foi ocultado e seu acesso público retorna HTTP 403.

### Direitos autorais e cópia

O site mostra a marca da Love Cupido sobre as capturas da landing e inclui referências às leis brasileiras no rodapé dos quatro idiomas. Cópias que conservam o script original abrem um aviso que bloqueia a interação com a landing e oferece um link para o site oficial. O bloqueio de crawlers depende da identificação do tráfego. O navegador continua recebendo o código e as imagens necessários para exibir o site, portanto o conteúdo público pode ser inspecionado ou reproduzido. A marca nas capturas é aplicada na página. [Lei nº 9.610/1998, Direitos Autorais](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm) · [Lei nº 9.609/1998, Software](https://www.planalto.gov.br/ccivil_03/leis/l9609.htm)

O build de publicação preserva os fontes originais localmente, sem publicar os mapas de código ou os metadados de build. A primeira configuração do Node usa o arquivo de dependências travado em `tools/security/package-lock.json`. Execute `npm ci --ignore-scripts --prefix tools/security` na pasta de fontes antes do primeiro build em outra máquina.

### Domínio e Cloudflare

A consulta pública ao Registro.br indicou que `lovecupido.com.br` está disponível. O hPanel mostrou `lovecupido.com` como domínio ativo da conta. São endereços distintos. [Consulta do Registro.br](https://registro.br/novo-dominio/?fqdn=lovecupido.com.br) · [Requisitos de registro](https://registro.br/ajuda/registro-de-novos-dominios/)

A troca pública depende do registro de `lovecupido.com.br`. Com o domínio registrado e o acesso ao Cloudflare, a sequência é conectar o domínio ao site novo no hPanel, conferir os registros DNS e o certificado da Hostinger, delegar o DNS à Cloudflare, ativar o proxy e SSL/TLS Full (strict), aplicar a política de crawlers e confirmar as quatro rotas por HTTPS. A proteção DDoS da Cloudflare é automática para o tráfego atendido pelo proxy. [Conexão de domínio na Hostinger](https://www.hostinger.com/support/6807580-connecting-a-different-domain-to-your-existing-website-at-hostinger/) · [DNS da Cloudflare](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/) · [Full (strict)](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/) · [Política de bots](https://developers.cloudflare.com/bots/additional-configurations/block-ai-bots/)

### Conteúdo e limites da verificação

O favicon novo foi aplicado nas páginas principais. A landing em inglês passou a mostrar as capturas reais com a paleta branca e vermelha. As quatro landings mantêm as etapas de criação e agora as apresentam sem a ilustração do telefone.

As traduções completas da demonstração em inglês e dos livros em japonês e coreano continuam pendentes, assim como a atualização visual do cupido e dos corações. A verificação cobriu a aplicação estática e suas interações no navegador. Pagamentos reais, webhooks e entrega de presentes a outros dispositivos ficaram fora da validação.
