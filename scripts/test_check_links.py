from __future__ import annotations

import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse
from unittest.mock import patch

from check_links import Crawler, is_failure


class FixtureHandler(BaseHTTPRequestHandler):
    server_version = "LinkCheckFixture/1.0"
    paths: list[tuple[str, str]] = []

    def log_message(self, format: str, *_args: object) -> None:
        pass

    def do_HEAD(self) -> None:
        self.respond(include_body=False)

    def do_GET(self) -> None:
        self.respond(include_body=True)

    def respond(self, include_body: bool) -> None:
        path = urlparse(self.path).path
        type(self).paths.append((self.command, path))
        if path == "/":
            status, mime, body = 200, "text/html", b"""<!doctype html><html><head>
              <link rel="canonical" href="https://canonical.example/">
              <link rel="stylesheet" href="/site.css">
              <script src="/app.js"></script></head><body id="intro">
              <a href="/studio#contact">Studio</a><a href="/missing-page">Missing</a>
              <a href="#intro">Top</a>
              <img src="/photo.png" srcset="/small.webp 1x, /large.webp 2x">
              <img src="/wrong.png"></body></html>"""
        elif path == "/empty":
            status, mime, body = 200, "text/html", b"<html><body>no refs</body></html>"
        elif path == "/studio":
            status, mime, body = 200, "text/html", b'<html><body><section id="contact"></section></body></html>'
        elif path == "/site.css":
            status, mime, body = 200, "text/css", b"@font-face{src:url('/font.woff2')} .hero{background:url('/bg.png')}"
        elif path == "/app.js":
            status, mime, body = 200, "text/javascript", b"console.log('ok')"
        elif path.endswith((".png", ".webp")) and path != "/wrong.png":
            status, mime, body = 200, "image/png", b"image"
        elif path == "/font.woff2":
            status, mime, body = 200, "font/woff2", b"font"
        elif path == "/wrong.png":
            status, mime, body = 200, "text/html", b"<html>fallback page</html>"
        elif path == "/forbidden":
            status, mime, body = 403, "text/html", b"blocked"
        elif path == "/blocked-999":
            status, mime, body = 999, "text/html", b"blocked by automation protection"
        elif path == "/gone":
            status, mime, body = 410, "text/html", b"gone"
        elif path in {"/missing-page", "/not-found"}:
            status, mime, body = 404, "text/html", b"not found"
        else:
            status, mime, body = 404, "text/html", b"not found"
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if include_body and self.command != "HEAD":
            self.wfile.write(body)


class CheckLinksTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        FixtureHandler.paths = []
        cls.site = ThreadingHTTPServer(("127.0.0.1", 0), FixtureHandler)
        cls.site_thread = threading.Thread(target=cls.site.serve_forever, daemon=True)
        cls.site_thread.start()
        cls.other = ThreadingHTTPServer(("127.0.0.1", 0), FixtureHandler)
        cls.other_thread = threading.Thread(target=cls.other.serve_forever, daemon=True)
        cls.other_thread.start()
        cls.base = f"http://127.0.0.1:{cls.site.server_port}/"
        cls.external_base = f"http://localhost:{cls.other.server_port}"

    @classmethod
    def tearDownClass(cls) -> None:
        cls.site.shutdown()
        cls.other.shutdown()
        cls.site.server_close()
        cls.other.server_close()
        cls.site_thread.join(timeout=2)
        cls.other_thread.join(timeout=2)

    def crawler(self, start: str | None = None) -> Crawler:
        return Crawler(start or self.base, max_pages=200, workers=2, timeout=2,
                       user_agent="LinkCheckerTest/1.0", respect_robots=False)

    def test_canonical_metadata_is_not_treated_as_an_outbound_link(self) -> None:
        links = self.crawler().extract_links(self.base, '<link rel="canonical" href="https://canonical.example/">')
        self.assertEqual(links, [])

    def test_crawls_html_and_checks_assets_fragments_and_mime(self) -> None:
        FixtureHandler.paths = []
        results = self.crawler().crawl(include_external=False)
        by_path = {(urlparse(item.link_url).path, item.resource_kind): item for item in results}

        self.assertEqual(by_path[("/app.js", "script")].status, "ok")
        self.assertEqual(by_path[("/site.css", "stylesheet")].status, "ok")
        self.assertEqual(by_path[("/font.woff2", "font")].status, "ok")
        self.assertEqual(by_path[("/bg.png", "image")].status, "ok")
        self.assertEqual(by_path[("/small.webp", "image")].status, "ok")
        self.assertEqual(by_path[("/large.webp", "image")].status, "ok")
        self.assertEqual(by_path[("/wrong.png", "image")].status, "wrong_mime")
        self.assertEqual(by_path[("/missing-page", "navigation")].status, "broken_404")
        self.assertEqual(by_path[("/studio", "navigation")].fragment_status, "found")
        self.assertEqual(by_path[("/", "navigation")].fragment_status, "found")
        # Assets are fetched/checked as resources, not followed as HTML pages.
        self.assertEqual(FixtureHandler.paths.count(("GET", "/site.css")), 1)
        self.assertNotIn(("GET", "/app.js"), FixtureHandler.paths)
        self.assertNotIn(("GET", "/font.woff2"), FixtureHandler.paths)

    def test_failed_start_page_is_reported(self) -> None:
        results = self.crawler(self.base + "not-found").crawl(include_external=False)
        self.assertEqual([item.status for item in results], ["start_page_error"])
        self.assertTrue(is_failure(results[0]))

    def test_empty_discovery_is_not_silent_success(self) -> None:
        results = self.crawler(self.base + "empty").crawl(include_external=False)
        self.assertIn("crawl_no_links", [item.status for item in results])

    def test_external_block_is_warning_but_gone_url_is_fatal(self) -> None:
        crawler = self.crawler()
        blocked = crawler.check_link(self.base, self.external_base + "/forbidden", "", "")
        gone = crawler.check_link(self.base, self.external_base + "/gone", "", "")
        self.assertEqual(blocked.status, "external_blocked")
        self.assertFalse(is_failure(blocked))
        self.assertEqual(gone.status, "broken_410")
        self.assertTrue(is_failure(gone))

    def test_linkedin_999_is_a_warning_only_for_that_external_provider(self) -> None:
        crawler = self.crawler()
        # Isolate the external provider with a real fixture HTTP response.
        response = crawler.fetch(self.external_base + "/blocked-999", method="HEAD")
        with patch.object(crawler, "fetch", return_value=response):
            blocked = crawler.check_link(self.base, "https://www.linkedin.com/in/ahmedharbofficial", "", "")
        self.assertEqual(blocked.status_code, 999)
        self.assertEqual(blocked.status, "external_blocked")
        self.assertFalse(is_failure(blocked))
        unknown = crawler.check_link(self.base, self.external_base + "/blocked-999", "", "")
        self.assertEqual(unknown.status, "http_error")
        self.assertTrue(is_failure(unknown))
        internal = crawler.check_link(self.base, self.base + "blocked-999", "", "")
        self.assertEqual(internal.status, "http_error")
        self.assertTrue(is_failure(internal))


if __name__ == "__main__":
    unittest.main()
