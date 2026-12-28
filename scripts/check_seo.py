"""Быстрая SEO-проверка витрины: canonical, внутренние ссылки, sitemap, llms, feed.

Run: python scripts/check_seo.py
Код возврата 0 — замечаний нет, 1 — есть.
"""
import os
import re
import sys
import urllib.parse
import xml.etree.ElementTree as ET

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SITE = 'https://ai-deryabin.ru'
SKIP_DIRS = {'.git', 'archive', 'node_modules', 'dist', '_tmp', 'promo'}
SKIP_FILES = {
    'google6b8e3dc1c5d2b6a6.html',
    'yandex_10d0ad1c34c1c9a6.html',
    'yandex_63711cd08a4b0acd.html',
}
TAG_RE = re.compile(r'<link[^>]+rel=["\']canonical["\'][^>]*>', re.I)
HREF_RE = re.compile(r'''\b(?:href|src)\s*=\s*["']([^"']+)["']''', re.I)
ROBOTS_RE = re.compile(r'<meta[^>]+name=["\']robots["\'][^>]*content=["\']([^"\']+)', re.I)


def canonical_url(rel):
    if rel == 'index.html':
        return SITE + '/'
    if rel.endswith('/index.html'):
        return SITE + '/' + rel[:-len('index.html')]
    return SITE + '/' + rel


def file_for_url(url):
    if not url.startswith(SITE + '/'):
        return None
    p = url[len(SITE) + 1:]
    if p == '':
        return 'index.html'
    if p.endswith('/'):
        return p + 'index.html'
    return p


def html_files():
    out = []
    for root, dirs, fs in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for f in fs:
            if f.endswith('.html') and f not in SKIP_FILES:
                out.append(os.path.relpath(os.path.join(root, f), ROOT).replace(os.sep, '/'))
    return sorted(out)


def read(rel):
    return open(os.path.join(ROOT, rel), encoding='utf-8', errors='replace').read()


def check_pages(problems):
    files = html_files()
    for rel in files:
        s = read(rel)
        exp = canonical_url(rel)
        cs = TAG_RE.findall(s)
        if not cs:
            problems.append(f'{rel}: нет canonical (ожидался {exp})')
        elif len(cs) > 1:
            problems.append(f'{rel}: несколько canonical ({len(cs)})')
        else:
            m = re.search(r'href=["\']([^"\']+)["\']', cs[0], re.I)
            got = m.group(1) if m else ''
            if got != exp:
                problems.append(f'{rel}: canonical={got}, ожидался {exp}')
        for m in HREF_RE.finditer(s):
            raw = m.group(1).strip()
            low = raw.lower()
            if not raw or low.startswith(('#', 'mailto:', 'tel:', 'javascript:', 'data:', '//')):
                continue
            is_internal = low.startswith(SITE) or low.startswith('http://ai-deryabin.ru') or raw.startswith('/')
            if not is_internal:
                continue
            p = urllib.parse.urlparse(raw)
            why = []
            if low.startswith('http://') or low.startswith('https://www.'):
                why.append('origin')
            if p.path.endswith('/index.html') or p.path == '/index.html':
                why.append('index.html')
            if p.path.startswith('/') and p.path != '/' and not p.path.endswith(('/', '.html')) and '.' not in p.path.rsplit('/', 1)[-1]:
                why.append('нет слэша на конце')
            if p.query and any(k in p.query.lower() for k in ('utm_', 'yclid', 'gclid', 'fbclid')):
                why.append('метка utm/clid')
            if low.startswith(SITE) and p.path in ('/privacy', '/terms'):
                why.append('без .html')
            if why:
                problems.append(f'{rel}: ссылка {raw} — {", ".join(why)}')
    return len(files)


def check_url_list(problems, urls, source):
    for u in urls:
        rel = file_for_url(u)
        if rel is None:
            problems.append(f'{source}: не наш URL {u}')
            continue
        path = os.path.join(ROOT, rel)
        if not os.path.exists(path):
            problems.append(f'{source}: файла нет {u} -> {rel}')
            continue
        s = read(rel)
        cs = TAG_RE.findall(s)
        got = re.search(r'href=["\']([^"\']+)["\']', cs[0], re.I).group(1) if cs else ''
        if got != u:
            problems.append(f'{source}: canonical не совпадает {u} (canonical={got})')
        rob = ROBOTS_RE.search(s)
        if rob and 'noindex' in rob.group(1).lower():
            problems.append(f'{source}: URL с noindex {u}')


def main():
    problems = []
    n = check_pages(problems)

    sx = ET.parse(os.path.join(ROOT, 'sitemap.xml'))
    ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
    sm_urls = [e.text.strip() for e in sx.getroot().findall('s:url/s:loc', ns)]
    if len(sm_urls) != len(set(sm_urls)):
        problems.append('sitemap.xml: есть повторяющиеся URL')
    check_url_list(problems, sm_urls, 'sitemap.xml')

    llms = read('llms.txt')
    llms_urls = sorted(set(u.rstrip('.,;') for u in re.findall(r'https://ai-deryabin\.ru[^\s)]*', llms)))
    llms_urls = [u.split('#')[0] for u in llms_urls]
    check_url_list(problems, sorted(set(llms_urls)), 'llms.txt')

    feed = read('feed.xml')
    feed_urls = sorted(set(re.findall(r'<link>(https://ai-deryabin\.ru/[^<]*)</link>', feed)))
    feed_urls += sorted(set(re.findall(r'<guid[^>]*>(https://ai-deryabin\.ru/[^<]*)</guid>', feed)))
    check_url_list(problems, sorted(set(feed_urls)), 'feed.xml')

    print(f'HTML-страниц проверено: {n}')
    print(f'sitemap URL: {len(sm_urls)}; llms URL: {len(set(llms_urls))}; feed URL: {len(set(feed_urls))}')
    if problems:
        print(f'Замечаний: {len(problems)}')
        for p in problems:
            print(' -', p)
        return 1
    print('Замечаний нет: canonical, внутренние ссылки, sitemap, llms.txt, feed.xml в порядке.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
