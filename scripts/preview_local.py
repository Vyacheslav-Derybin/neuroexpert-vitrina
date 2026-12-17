"""Local static preview. No dependencies, no changes to existing servers."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import webbrowser

ROOT = Path(__file__).resolve().parents[1]
PAGES = {'assets', 'portfolio', 'tools', 'demo', 'voice', 'blog', 'ai', 'stroyka', 'contacts', 'otzyv'}
FILES = {'index.html', 'favicon.ico', 'privacy.html', 'terms.html', '404.html', 'feed.xml', 'robots.txt', 'sitemap.xml'}


class Preview(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def list_directory(self, path):
        self.send_error(404)
        return None

    def send_head(self):
        try:
            path = Path(self.translate_path(self.path)).resolve().relative_to(ROOT)
        except (ValueError, OSError, RuntimeError):
            self.send_error(404)
            return None
        parts = path.parts
        if any(part.startswith('.') for part in parts) or (parts and parts[0] not in PAGES and path.as_posix() not in FILES):
            self.send_error(404)
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


if __name__ == '__main__':
    if not (ROOT / 'index.html').is_file():
        raise SystemExit('Missing index.html. Run from the original scripts folder.')
    try:
        server = ThreadingHTTPServer(('127.0.0.1', 8901), Preview)
    except OSError:
        server = ThreadingHTTPServer(('127.0.0.1', 0), Preview)
    with server:
        url = 'http://127.0.0.1:%d/' % server.server_port
        print('Vitrine preview:', url, flush=True)
        print('Keep this window open. Stop: Ctrl+C', flush=True)
        try:
            webbrowser.open_new_tab(url)
        except webbrowser.Error:
            pass
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
