# Love Cupido

Presentes digitais para casais. Os fontes de português, coreano, japonês e inglês estão em love, love-coreia, love-japao e love-en. O projeto inclui landings, editor, exemplos, retrospectiva em stories, livro, prévia, checkout de demonstração, administração de demonstração, imagens, áudio, build e arquivos da integração Hostinger.

## Comece aqui

Leia [Contexto para continuidade](docs/CONTEXTO.md) e [Histórico de publicação e segurança](docs/SEGURANCA.md).

1. Execute npm ci --ignore-scripts --prefix love/tools/security na raiz do repositório.
2. Execute python love/tools/build_site.py --site-url https://lovecupido.com --out ./dist. O build recria a pasta de saída.
3. Execute python -m http.server 8742 --bind 127.0.0.1 --directory dist.
4. Abra http://127.0.0.1:8742/criar.html?produto=retro para validar a conversa dentro do editor original.

A entrega contém os fontes locais. A instalação WordPress, banco de dados, registros de clientes e configurações administradas pela Hostinger e Cloudflare são externos a este checkout Git.
