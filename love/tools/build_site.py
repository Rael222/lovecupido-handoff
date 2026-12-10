#!/usr/bin/env python
"""Love Cupido - assemble the multi-language site.   Run:  python -X utf8 C:\\Users\\gsgam\\love\\tools\\build_site.py [--site-url https://example.com] [--out C:\\Users\\gsgam\\love-site]

Sources are NEVER modified. The output folder is deleted and recreated on every run.

  /        <- C:\\Users\\gsgam\\love          (pt-BR master: landing, builder, presente/*, ...)
  /ko/     <- C:\\Users\\gsgam\\love-coreia   (Korean)
  /ja/     <- C:\\Users\\gsgam\\love-japao    (Japanese)
  /en/     <- C:\\Users\\gsgam\\love-en       (English)

Rules applied (only in the assembled copy):
  1. EXCLUDE: tools/, .claude/, dev files (*.bak, *.orig, dc.out, s29.js, *.zip, *.md, *.map, *.test.js), admin and lab pages.
  2. SHARED FILES: js/lang-switch.js and css/lang-switch.css (source of truth: love/js, love/css) are copied into every locale.
  3. STORAGE: all locales share one origin, so they must share localStorage/IndexedDB keys. The script extracts the key literals used by
     js/gift/store.js + js/gift/db.js of each locale and compares them with the root. If a locale differs, the root db.js is copied over it
     (the locale db.js only differs in translated strings; the check prints what it found).
  4. REWRITES (regex/replace, see REWRITES below): builder links that point outside a locale folder ('../love/criar.html', '../love-japao/...') -> 'criar.html';
     <html lang>; <link rel="alternate" hreflang> + x-default (+ canonical when --site-url is given); noindex on builder/draft pages.
  5. Generate security headers, robots.txt and a sitemap when --site-url is given.
  6. Minify selected first-party scripts and add integrity attributes by default.
     Install the pinned build tools once with npm ci --prefix tools/security.
"""
import argparse, base64, hashlib, json, os, re, shutil, subprocess, sys, time
from pathlib import Path
from urllib.parse import urlsplit
from xml.sax.saxutils import escape

HOME = str(Path(__file__).resolve().parents[2])
SRC = {
    '':   os.path.join(HOME, 'love'),
    'ko': os.path.join(HOME, 'love-coreia'),
    'ja': os.path.join(HOME, 'love-japao'),
    'en': os.path.join(HOME, 'love-en'),
}
HTML_LANG = {'': 'pt-BR', 'ko': 'ko', 'ja': 'ja', 'en': 'en'}
HREFLANG = {'': 'pt-BR', 'ko': 'ko', 'ja': 'ja', 'en': 'en'}
EXCLUDE_DIRS = {'tools', '.claude', '.git', 'node_modules', '__pycache__', 'love-site'}
EXCLUDE_FILES = re.compile(
    r'(?:\.bak|\.orig|\.zip|\.log|\.md|\.map|\.test\.js)$'
    r'|^(?:\.|Thumbs\.db$|package(?:-lock)?\.json$|composer\.(?:json|lock)$|tsconfig(?:\.[^/]+)?\.json$)',
    re.I,
)
EXCLUDE_TOP = {'dc.out', 's29.js'}   # dev files, only at the folder root (js/stories/s29.js is a real asset)
ADMIN_PATHS = ('admin.html', 'css/admin', 'js/admin')
NOINDEX_PAGES = ('criar.html', 'previa.html', 'checkout.html', 'obrigado.html', 'presente/rascunho.html')
SHARED = (('js/lang-switch.js', 'js/lang-switch.js'), ('css/lang-switch.css', 'css/lang-switch.css'),
          ('css/landing-v2.css', 'css/landing-v2.css'), ('js/landing-v2.js', 'js/landing-v2.js'),
          ('assets/favicon.svg', 'assets/favicon.svg'))
TEMPORARY_ORIGIN = 'https://educated-seashell-nightingale-47.hostingersite.com'
PROTECTED_ASSET_PATH = r'(?:(?:ko|ja|en)/)?(?:(?:js|css|assets/(?:real|book|livro|retro|stories))/|assets/img/mascote-)'
AI_CRAWLERS = (
    'AI2Bot', 'Amazonbot', 'Amzn-User', 'anthropic-ai', 'Applebot-Extended', 'Bytespider',
    'CCBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'claude-web', 'cohere-ai',
    'cohere-training-data-crawler', 'DeepSeekBot', 'Diffbot', 'DuckAssistBot', 'FirecrawlAgent',
    'Google-Extended', 'GoogleOther', 'GPTBot', 'img2dataset', 'Kimi-User', 'Meta-ExternalAgent',
    'Meta-ExternalFetcher', 'MistralAI-Training', 'MistralAI-User', 'PerplexityBot',
    'Perplexity-User', 'TavilyBot', 'YouBot',
)
RELEASE_SCRIPTS = (
    'js/landing-v2.js', 'js/lang-switch.js', 'js/main.js', 'js/landing-ko.js', 'js/landing-ja.js',
    'js/gift/criar.js', 'js/gift/checkout.js', 'js/gift/previa.js', 'js/gift/preview-loader.js',
    'js/gift/guia.js', 'js/gift/voz.js',
)
SCRIPT_TAG = re.compile(r'(<script\b[^>]*?\bsrc=")([^"<>]+)("[^>]*>)', re.I)
KEY_RE = re.compile(r"""['"`](lc[._][A-Za-z0-9._-]*|lovecupido[A-Za-z0-9._-]*)['"`]""")


def rel(p, root): return os.path.relpath(p, root).replace('\\', '/')


def copy_tree(src, dst):
    n = 0
    for dp, dns, fns in os.walk(src):
        dns[:] = [d for d in dns if d not in EXCLUDE_DIRS and (not d.startswith('.') or d == '.well-known')]
        for fn in fns:
            s = os.path.join(dp, fn)
            r = rel(s, src)
            if EXCLUDE_FILES.search(fn) or (r in EXCLUDE_TOP): continue
            if r == 'admin.html' or r.startswith(('css/admin/', 'js/admin/')): continue
            if r.startswith('presente/_') and r.endswith('.html'): continue
            d = os.path.join(dst, r)
            os.makedirs(os.path.dirname(d), exist_ok=True)
            shutil.copy2(s, d); n += 1
    return n


def read(p):
    with open(p, encoding='utf8', newline='') as f: return f.read()


def write(p, s):
    with open(p, 'w', encoding='utf8', newline='') as f: f.write(s)


def keys_of(folder):
    out = set()
    for f in ('js/gift/store.js', 'js/gift/db.js'):
        p = os.path.join(folder, f)
        if os.path.exists(p): out |= set(KEY_RE.findall(read(p)))
    return out


def set_html_lang(s, lang):
    return re.sub(r'(<html\b[^>]*?\blang=")[^"]*(")', r'\g<1>%s\2' % lang, s, count=1) if re.search(r'<html\b[^>]*\blang=', s) else s.replace('<html', '<html lang="%s"' % lang, 1)


def alt_links(site_url, loc):
    base = site_url.rstrip('/')
    def u(k): return '%s/%s' % (base, k + '/' if k else '')
    tags = ['<link rel="alternate" hreflang="%s" href="%s">' % (HREFLANG[k], u(k)) for k in ('', 'ko', 'ja', 'en')]
    tags.append('<link rel="alternate" hreflang="x-default" href="%s">' % u(''))
    if site_url: tags.append('<link rel="canonical" href="%s">' % u(loc))
    return '\n'.join(tags)


def add_alternates(s, site_url, loc):
    s = re.sub(r'\s*<link rel="(alternate|canonical)"[^>]*>', '', s)   # idempotent
    return s.replace('</head>', alt_links(site_url, loc) + '\n</head>', 1)


def add_noindex(s):
    if re.search(r'<meta[^>]+name=["\']robots["\'][^>]*noindex', s, re.I): return s
    s = re.sub(r'<meta[^>]+name=["\']robots["\'][^>]*>\s*', '', s, flags=re.I)
    return s.replace('</head>', '<meta name="robots" content="noindex,nofollow">\n</head>', 1)


# builder links that leave a locale folder (older drafts of the landings used sibling folders)
REWRITES = [
    (re.compile(r"""(['"])(?:\.\./)?(?:love|love-coreia|love-japao|love-en)/(criar|previa|checkout)\.html"""), r'\1\2.html'),
]


def rewrite_outside_links(s):
    return REWRITES[0][0].sub(REWRITES[0][1], s)


#  Strict white + red landing: the landing pages get a GENERATED copy of their base stylesheet with every
#  colour mapped to white/grey, red, or near-black. Output only (source CSS is untouched, builder pages keep theirs).
import colorsys
_RED, _DRED, _INK = (0xE1, 0x1D, 0x48), (0xB3, 0x12, 0x2E), (0x11, 0x11, 0x11)
_HEX_RE = re.compile(r'(?<![\w&-])#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![\w-])')
_RGB_RE = re.compile(r'rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+%?)\s*)?\)')


def _map_rgb(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    hd = h * 360
    gray = (round(l * 255),) * 3
    if s < 0.12 or l >= 0.97 or l <= 0.03:
        return gray
    red_band = hd <= 22 or hd >= 300
    gold_band = 22 < hd < 70 and s >= 0.35
    if red_band or gold_band:
        if l >= 0.86: return gray                     # pale pink / cream tints -> light grey
        if l >= 0.45: return _RED                     # pinks, hot reds, gold accents -> red
        if l >= 0.30: return _DRED                    # wine accents -> dark red
        return _INK                                   # wine text / dark backgrounds -> near-black
    return gray                                       # any other hue -> neutral grey of same lightness


def white_red_css(css):
    def hex_sub(m):
        t = m.group(1)
        if len(t) == 3: t = ''.join(c * 2 for c in t)
        rgb = _map_rgb(int(t[0:2], 16), int(t[2:4], 16), int(t[4:6], 16))
        return '#%02X%02X%02X' % rgb
    def rgb_sub(m):
        r, g, b = _map_rgb(*(int(float(x)) for x in m.group(1, 2, 3)))
        a = m.group(4)
        return 'rgba(%d,%d,%d,%s)' % (r, g, b, a) if a is not None else 'rgb(%d,%d,%d)' % (r, g, b)
    css = _HEX_RE.sub(hex_sub, css)
    return _RGB_RE.sub(rgb_sub, css)


# landing pages: (locale folder, base stylesheet it loads before landing-v2.css)
WHITE_RED = (('', 'css/style.css'), ('ko', 'css/landing-ko.css'), ('ja', 'css/landing-ja.css'), ('en', 'css/style.css'))
WR_LINK = '<link rel="stylesheet" href="css/landing-wr.css">'
LANDING_LINK = re.compile(r'<link rel="stylesheet" href="css/landing-v2\.css(?:\?[^"<>]+)?">')


def build_white_red(out):
    n = 0
    for loc, base in WHITE_RED:
        root = os.path.join(out, loc) if loc else out
        src = os.path.join(root, base)
        write(os.path.join(root, 'css', 'landing-wr.css'),
              '/* generated by tools/build_site.py: white + red palette for the landing page */\n' + white_red_css(read(src)))
        p = os.path.join(root, 'index.html')
        s = read(p)
        assert len(LANDING_LINK.findall(s)) == 1, p
        write(p, LANDING_LINK.sub(lambda m: WR_LINK + '\n' + m.group(), s))
        n += 1
    return n


def write_security_files(out, site_url):
    # Hash only the static gift boot scripts shipped by this build.
    scripts = set()
    for loc in SRC:
        demo = Path(out, loc, 'presente', 'bia-e-leo.html').read_text(encoding='utf8')
        loader = Path(out, loc, 'js', 'gift', 'preview-loader.js').read_text(encoding='utf8')
        scripts.update(re.findall(r'<script>(.*?)</script>', demo, flags=re.S))
        scripts.update(re.findall(r"'<script>([^<\n]+)</script>'", loader))
    hashes = []
    for script in sorted(scripts):
        digest = hashlib.sha256(script.encode('utf8')).digest()
        hashes.append(" 'sha256-%s'" % base64.b64encode(digest).decode('ascii'))
    template = read(os.path.join(SRC[''], 'tools', 'security', '.htaccess'))
    template = template.replace('{{INLINE_SCRIPT_HASHES}}', ''.join(hashes))
    template = template.replace('{{AI_CRAWLERS}}', '|'.join(map(re.escape, AI_CRAWLERS)))
    template = template.replace('{{PROTECTED_ASSET_PATH}}', PROTECTED_ASSET_PATH)
    referers = [re.escape(TEMPORARY_ORIGIN)]
    if site_url:
        site = urlsplit(site_url)
        hostname = site.hostname.removeprefix('www.')
        port = ':' + str(site.port) if site.port else ''
        referers.append(r'https://(?:www\.)?' + re.escape(hostname + port))
    template = template.replace('{{OFFICIAL_REFERERS}}', '(?:' + '|'.join(referers) + ')')
    write(os.path.join(out, '.htaccess'), template)

    robots = ['User-agent: *', 'Content-Signal: search=yes, ai-input=no, ai-train=no',
              'Disallow: /admin.html', 'Disallow: /js/admin/', 'Disallow: /css/admin/', '']
    robots.extend('User-agent: ' + bot for bot in AI_CRAWLERS)
    robots.append('Disallow: /')
    if site_url:
        origin = site_url.rstrip('/')
        robots.extend(('', 'Sitemap: %s/sitemap.xml' % origin))
        urls = [origin + '/' + (loc + '/' if loc else '') for loc in SRC]
        sitemap = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
        sitemap.extend('  <url><loc>%s</loc></url>' % escape(url) for url in urls)
        sitemap.append('</urlset>')
        write(os.path.join(out, 'sitemap.xml'), '\n'.join(sitemap) + '\n')
    write(os.path.join(out, 'robots.txt'), '\n'.join(robots) + '\n')


def protect_release_scripts(out, minifier):
    root = Path(out)
    scripts = [root / loc / name for loc in SRC for name in RELEASE_SCRIPTS if (root / loc / name).is_file()]
    subprocess.run(['node', str(minifier), *map(str, scripts)], cwd=root, check=True)
    digests = {script: hashlib.sha256(script.read_bytes()).digest() for script in scripts}

    for page in root.rglob('*.html'):
        def add_integrity(match):
            url = urlsplit(match[2])
            if url.scheme or url.netloc or url.path.startswith('/'):
                return match[0]
            digest = digests.get((page.parent / url.path).resolve())
            if digest is None:
                return match[0]
            integrity = base64.b64encode(digest).decode('ascii')
            return f'{match[1]}{url.path}?v={digest.hex()[:12]}" integrity="sha256-{integrity}{match[3]}'

        source = read(page)
        rewritten = SCRIPT_TAG.sub(add_integrity, source)
        if rewritten != source:
            write(page, rewritten)
    return len(scripts)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=os.path.join(HOME, 'love-site'))
    ap.add_argument('--site-url', default='', help='absolute origin for hreflang/canonical (default: root-relative hreflang, no canonical)')
    ap.add_argument('--minify', default=True, action=argparse.BooleanOptionalAction,
                    help='minify first-party scripts and add browser integrity checks (default: on)')
    a = ap.parse_args()
    minifier = Path(SRC[''], 'tools', 'security', 'minify-release.cjs')
    if a.minify and (not shutil.which('node') or not (minifier.parent / 'node_modules' / 'terser').is_dir()):
        ap.error('release minification requires Node.js and npm ci --prefix tools/security')
    if a.site_url:
        origin = urlsplit(a.site_url)
        if (origin.scheme != 'https' or not origin.hostname or origin.username or origin.password
                or origin.path not in ('', '/') or origin.query or origin.fragment):
            ap.error('--site-url must be an HTTPS origin')
    out_path = Path(a.out).resolve()
    for source in map(lambda path: Path(path).resolve(), SRC.values()):
        if out_path == source or out_path in source.parents or source in out_path.parents:
            ap.error('--out must be outside the source directories and their parents')
    out = str(out_path)
    t0 = time.time(); log = []
    if os.path.exists(out): shutil.rmtree(out)
    os.makedirs(out)
    for loc, src in SRC.items():
        assert os.path.isdir(src), src
        n = copy_tree(src, os.path.join(out, loc) if loc else out)
        log.append('%-4s %-34s %5d files' % ('/' + loc, src, n))

    # shared switcher (source of truth: love/)
    for loc in ('ko', 'ja', 'en'):
        for s, d in SHARED:
            shutil.copy2(os.path.join(SRC[''], s), os.path.join(out, loc, d))

    # storage keys must match across locales
    root_keys = keys_of(out)
    for loc in ('ko', 'ja', 'en'):
        k = keys_of(os.path.join(out, loc))
        if k != root_keys:
            log.append('!! %s storage keys differ from root: +%s -%s -> copying root js/gift/db.js' % (loc, sorted(k - root_keys), sorted(root_keys - k)))
            shutil.copy2(os.path.join(out, 'js/gift/db.js'), os.path.join(out, loc, 'js/gift/db.js'))
        else:
            log.append('ok %s storage keys identical to root (%d keys)' % (loc, len(k)))

    # rewrites
    changed = 0
    for loc in SRC:
        base = os.path.join(out, loc) if loc else out
        for dp, dns, fns in os.walk(base):
            if not loc and dp == out: dns[:] = [d for d in dns if d not in ('ko', 'ja', 'en')]
            for fn in fns:
                if not fn.endswith(('.html', '.js')): continue
                p = os.path.join(dp, fn); r = rel(p, base)
                if r.startswith(('js/stories/', 'js/book/', 'js/admin/')): continue
                s = read(p); o = s
                if not fn.endswith('.js') or r.startswith('js/landing') or r == 'js/main.js': s = rewrite_outside_links(s)
                if fn.endswith('.html') and '/' not in r:
                    if r == 'index.html': s = add_alternates(set_html_lang(s, HTML_LANG[loc]), a.site_url, loc)
                    else: s = set_html_lang(s, HTML_LANG[loc])
                if r in NOINDEX_PAGES: s = add_noindex(s)
                if s != o: write(p, s); changed += 1
    log.append('rewrote %d files' % changed)
    log.append('white+red landing css for %d locales' % build_white_red(out))
    if a.site_url:
        for loc in SRC:
            script = os.path.join(out, loc, 'js', 'landing-v2.js')
            origin = json.dumps(a.site_url.rstrip('/'))
            write(script, read(script).replace('const officialOrigin = hosted;', f'const officialOrigin = {origin};'))
    if a.minify:
        log.append('minified %d scripts with integrity attributes' % protect_release_scripts(out, minifier))
    for loc in SRC:
        for x in ADMIN_PATHS: assert not os.path.exists(os.path.join(out, loc, x)), (loc, x)
    write_security_files(out, a.site_url)
    log.append('.htaccess and robots.txt written; built %s in %.1fs' % (out, time.time() - t0))
    print('\n'.join(log))


if __name__ == '__main__':
    sys.exit(main())
