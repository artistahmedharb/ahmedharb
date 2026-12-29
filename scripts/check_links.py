#!/usr/bin/env python3
"""Check HTML navigation and referenced assets on a website.

The crawler follows only internal HTML navigation links. It checks links and
assets (including srcset, stylesheets, fonts, and CSS url() dependencies) but
never crawls non-HTML assets as pages. External 403/429, LinkedIn's 999 anti-bot response, and retryable failures
are reported as warnings; confirmed 404/410 responses and other errors fail.

Dependencies: requests, beautifulsoup4
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from collections import deque
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import asdict, dataclass
from pathlib import Path
from threading import Lock
from typing import Iterable
from urllib.parse import unquote, urldefrag, urljoin, urlparse, urlunparse
from urllib.robotparser import RobotFileParser

import requests
from bs4 import BeautifulSoup
from requests import Response
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

DEFAULT_TIMEOUT = 15
DEFAULT_MAX_PAGES = 200
DEFAULT_WORKERS = 8
DEFAULT_USER_AGENT = (
    "AhmedHarbLinkChecker/1.0 (+https://ahmedharb.com; "
    "contact site owner before large crawls)"
)
SKIP_SCHEMES = {"mailto", "tel", "javascript", "data", "sms", "whatsapp", "blob"}
HTML_TYPES = {"text/html", "application/xhtml+xml"}
TRANSIENT_STATUS = {408, 425, 429, 500, 502, 503, 504, 522, 524}
JS_TYPES = {
    "application/ecmascript", "application/javascript", "application/x-ecmascript",
    "application/x-javascript", "text/ecmascript", "text/javascript", "text/jscript",
}
FONT_TYPES = {
    "application/font-woff", "application/font-woff2", "application/vnd.ms-fontobject",
    "application/x-font-opentype", "application/x-font-otf", "application/x-font-ttf",
    "application/x-font-truetype", "application/x-font-woff", "font/otf", "font/ttf",
    "font/woff", "font/woff2",
}
CSS_URL_RE = re.compile(r"url\(\s*(['\"]?)(.*?)\1\s*\)", re.IGNORECASE)
CSS_IMPORT_RE = re.compile(r"@import\s+(?:url\(\s*)?['\"]([^'\"]+)['\"]", re.IGNORECASE)


@dataclass
class LinkResult:
    source_url: str
    link_url: str
    normalized_url: str
    link_type: str
    resource_kind: str
    status_code: int | None
    status: str
    final_url: str
    redirect_count: int
    content_type: str
    anchor_text: str
    fragment: str
    fragment_status: str
    error: str


class Crawler:
    def __init__(
        self,
        start_url: str,
        max_pages: int = DEFAULT_MAX_PAGES,
        workers: int = DEFAULT_WORKERS,
        timeout: int = DEFAULT_TIMEOUT,
        user_agent: str = DEFAULT_USER_AGENT,
        respect_robots: bool = True,
    ) -> None:
        parsed = urlparse(start_url)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValueError("start_url must be an absolute http(s) URL")
        self.start_url = self.normalize_url(start_url)
        self.root_host = parsed.netloc.lower().split(":", 1)[0]
        self.allowed_hosts = {self.root_host}
        self.allowed_hosts.add(self.root_host[4:] if self.root_host.startswith("www.") else "www." + self.root_host)
        self.max_pages = max_pages
        self.workers = workers
        self.timeout = timeout
        self.user_agent = user_agent
        self.respect_robots = respect_robots
        self.session = self.build_session()
        self.robot_parser = self.load_robots() if respect_robots else None
        self.page_cache: dict[str, str] = {}
        self.response_cache: dict[str, Response] = {}
        self.cache_lock = Lock()

    @staticmethod
    def normalize_url(url: str) -> str:
        url, _fragment = urldefrag(url)
        parsed = urlparse(url)
        scheme, host = parsed.scheme.lower(), parsed.netloc.lower()
        if host.endswith(":80") and scheme == "http":
            host = host[:-3]
        if host.endswith(":443") and scheme == "https":
            host = host[:-4]
        query_parts = []
        for part in parsed.query.split("&") if parsed.query else []:
            key = part.split("=", 1)[0].lower()
            if not key.startswith("utm_") and key not in {"fbclid", "gclid", "msclkid"}:
                query_parts.append(part)
        return urlunparse((scheme, host, parsed.path or "/", "", "&".join(query_parts), ""))

    def build_session(self) -> requests.Session:
        retry = Retry(
            total=2, connect=2, read=2, status=2, backoff_factor=0.25,
            status_forcelist=sorted(TRANSIENT_STATUS),
            allowed_methods=frozenset({"GET", "HEAD"}), raise_on_status=False,
        )
        session = requests.Session()
        adapter = HTTPAdapter(max_retries=retry, pool_connections=self.workers, pool_maxsize=self.workers)
        session.mount("http://", adapter)
        session.mount("https://", adapter)
        session.headers.update({"User-Agent": self.user_agent, "Accept": "text/html,*/*;q=0.8"})
        return session

    def load_robots(self) -> RobotFileParser | None:
        robots_url = urljoin(self.start_url, "/robots.txt")
        parser = RobotFileParser()
        parser.set_url(robots_url)
        try:
            response = self.session.get(robots_url, timeout=self.timeout)
            if response.ok:
                parser.parse(response.text.splitlines())
                return parser
        except requests.RequestException:
            pass
        return None

    def classify(self, url: str) -> str:
        host = urlparse(url).netloc.lower().split(":", 1)[0]
        return "internal" if host in self.allowed_hosts else "external"

    def allowed_by_robots(self, url: str) -> bool:
        # The site's robots policy governs its own crawl, not its outbound URLs.
        return (
            not self.robot_parser or self.classify(url) == "external"
            or self.robot_parser.can_fetch(self.user_agent, url)
        )

    def fetch(self, url: str, method: str = "GET") -> Response:
        if not self.allowed_by_robots(url):
            raise PermissionError("blocked by robots.txt")
        response = self.session.request(method, url, timeout=self.timeout, allow_redirects=True)
        if method == "HEAD" and (response.status_code in {405, 406} or not response.headers.get("content-type")):
            response.close()
            response = self.session.get(url, timeout=self.timeout, allow_redirects=True, stream=True)
        return response

    @staticmethod
    def content_type(response: Response) -> str:
        return response.headers.get("content-type", "").split(";", 1)[0].strip().lower()

    @staticmethod
    def srcset_urls(value: str) -> list[str]:
        return [candidate.strip().split()[0] for candidate in value.split(",") if candidate.strip()]

    @staticmethod
    def css_resource_kind(url: str) -> str:
        path = urlparse(url).path.lower()
        if path.endswith((".woff", ".woff2", ".ttf", ".otf", ".eot")):
            return "font"
        if path.endswith(".css"):
            return "stylesheet"
        if path.endswith((".avif", ".gif", ".ico", ".jpeg", ".jpg", ".png", ".svg", ".webp")):
            return "image"
        return "other"

    def css_links(self, base_url: str, css: str) -> list[tuple[str, str, str, str]]:
        raw_urls = [match.group(2).strip() for match in CSS_URL_RE.finditer(css)]
        raw_urls.extend(match.group(1).strip() for match in CSS_IMPORT_RE.finditer(css))
        links = []
        for raw in dict.fromkeys(raw_urls):
            if not raw or urlparse(raw).scheme.lower() in SKIP_SCHEMES:
                continue
            absolute = urljoin(base_url, raw)
            if urlparse(absolute).scheme in {"http", "https"}:
                links.append((absolute, "", urlparse(absolute).fragment, self.css_resource_kind(absolute)))
        return links

    def extract_links(self, page_url: str, html: str) -> list[tuple[str, str, str, str]]:
        soup = BeautifulSoup(html, "html.parser")
        links: list[tuple[str, str, str, str]] = []

        def add(value: object, kind: str, anchor: str = "") -> None:
            raw = str(value or "").strip()
            if not raw or urlparse(raw).scheme.lower() in SKIP_SCHEMES:
                return
            absolute = urljoin(page_url, raw)
            if urlparse(absolute).scheme in {"http", "https"}:
                links.append((absolute, anchor, urlparse(absolute).fragment, kind))

        for tag in soup.find_all(True):
            name = tag.name.lower()
            anchor = " ".join(tag.get_text(" ", strip=True).split()) if name in {"a", "area"} else ""
            if name in {"a", "area"} and tag.has_attr("href"):
                add(tag.get("href"), "navigation", anchor)
            elif name == "link" and tag.has_attr("href"):
                rels = {str(item).lower() for item in (tag.get("rel") or [])}
                kind = {
                    "stylesheet": "stylesheet", "script": "script", "font": "font",
                    "image": "image", "audio": "media", "video": "media",
                }.get(str(tag.get("as", "")).lower(), "navigation")
                if "stylesheet" in rels:
                    kind = "stylesheet"
                elif rels.intersection({"icon", "apple-touch-icon", "mask-icon"}):
                    kind = "image"
                elif "modulepreload" in rels:
                    kind = "script"
                if rels.intersection({
                    "stylesheet", "icon", "apple-touch-icon", "mask-icon", "preload",
                    "modulepreload", "manifest",
                }):
                    add(tag.get("href"), kind)
            elif name in {"img", "script", "iframe", "audio", "video", "source", "track", "embed", "object", "input"}:
                if name == "script":
                    kind = "script"
                elif name == "img" or (name == "input" and str(tag.get("type", "")).lower() == "image"):
                    kind = "image"
                elif name in {"audio", "video", "track"}:
                    kind = "media"
                elif name == "iframe":
                    kind = "frame"
                else:
                    kind = "other"
                for attr in ("src", "data"):
                    if tag.has_attr(attr):
                        add(tag.get(attr), kind)
                if tag.has_attr("poster"):
                    add(tag.get("poster"), "image")
                if tag.has_attr("srcset"):
                    srcset_kind = "image" if name in {"img", "source"} else kind
                    for candidate in self.srcset_urls(str(tag.get("srcset", ""))):
                        add(candidate, srcset_kind)
            if tag.get("style"):
                links.extend(self.css_links(page_url, str(tag.get("style"))))
            if name == "style" and tag.string:
                links.extend(self.css_links(page_url, str(tag.string)))
        return links

    @staticmethod
    def fragment_exists(html: str, fragment: str) -> bool:
        if not fragment:
            return True
        fragment = unquote(fragment)
        soup = BeautifulSoup(html, "html.parser")
        return bool(soup.find(id=fragment) or any(tag.get("name") == fragment for tag in soup.find_all(True)))

    @staticmethod
    def mime_matches(kind: str, content_type: str) -> bool:
        if kind == "image":
            return content_type.startswith("image/")
        if kind == "script":
            return content_type in JS_TYPES
        if kind == "stylesheet":
            return content_type == "text/css"
        if kind == "font":
            return content_type in FONT_TYPES or content_type.startswith("font/")
        if kind == "media":
            return content_type.startswith(("audio/", "video/"))
        if kind == "frame":
            return content_type in HTML_TYPES
        return True

    def check_link(
        self, source_url: str, raw_url: str, anchor_text: str, fragment: str,
        resource_kind: str = "navigation",
    ) -> LinkResult:
        normalized = self.normalize_url(raw_url)
        link_type = self.classify(normalized)
        base_url, _ = urldefrag(raw_url)
        result = LinkResult(
            source_url, raw_url, normalized, link_type, resource_kind, None, "error", "", 0,
            "", anchor_text, fragment, "not_checked", "",
        )
        try:
            with self.cache_lock:
                response = self.response_cache.get(self.normalize_url(base_url))
            if response is None:
                response = self.fetch(base_url, method="HEAD")
            result.status_code = response.status_code
            result.final_url = response.url
            result.redirect_count = len(response.history)
            result.content_type = self.content_type(response)
            if response.status_code in {404, 410}:
                result.status = f"broken_{response.status_code}"
                return result
            if response.status_code in TRANSIENT_STATUS:
                result.status = "temporary_error"
                return result
            host = urlparse(normalized).hostname or ""
            linkedin_block = response.status_code == 999 and (host == "linkedin.com" or host.endswith(".linkedin.com"))
            if link_type == "external" and (response.status_code == 403 or linkedin_block):
                result.status = "external_blocked"
                return result
            if response.status_code < 200 or response.status_code >= 400:
                result.status = "http_error"
                return result
            if not self.mime_matches(resource_kind, result.content_type):
                result.status = "wrong_mime"
                result.error = f"Expected {resource_kind} content, got {result.content_type or 'no Content-Type'}"
                return result
            result.status = "ok"

            if fragment and link_type == "internal" and resource_kind == "navigation":
                with self.cache_lock:
                    html = self.page_cache.get(self.normalize_url(response.url))
                if html is None and result.content_type in HTML_TYPES:
                    page_response = self.fetch(response.url, method="GET")
                    if page_response.status_code < 400 and self.content_type(page_response) in HTML_TYPES:
                        html = page_response.text
                        with self.cache_lock:
                            self.page_cache[self.normalize_url(response.url)] = html
                if html is not None:
                    result.fragment_status = "found" if self.fragment_exists(html, fragment) else "missing"
                    if result.fragment_status == "missing":
                        result.status = "broken_fragment"
            return result
        except PermissionError as exc:
            result.status = "blocked_by_robots"
            result.error = str(exc)
        except (requests.Timeout, requests.ConnectionError) as exc:
            result.status = "temporary_error"
            result.error = f"{type(exc).__name__}: {exc}"
        except requests.RequestException as exc:
            result.status = "request_error"
            result.error = f"{type(exc).__name__}: {exc}"
        except Exception as exc:  # Keep one bad URL from stopping the crawl.
            result.status = "error"
            result.error = f"{type(exc).__name__}: {exc}"
        return result

    def failure_result(self, url: str, status: str, error: str, code: int | None = None) -> LinkResult:
        return LinkResult(
            url, url, self.normalize_url(url), "internal", "page", code, status, "", 0,
            "", "", "", "not_checked", error,
        )

    def crawl(self, include_external: bool = True, link_filter: str | None = None) -> list[LinkResult]:
        if not include_external and link_filter is None:
            link_filter = "internal"
        queue = deque([self.start_url])
        seen_pages: set[str] = set()
        discovered: dict[tuple[str, str, str], tuple[str, str, str, str, str]] = {}
        results: list[LinkResult] = []
        start_ok = False

        def add_discovered(source: str, item: tuple[str, str, str, str]) -> None:
            raw_url, anchor, fragment, kind = item
            normalized = self.normalize_url(raw_url)
            discovered.setdefault((source, normalized, kind), (source, raw_url, anchor, fragment, kind))
            if kind == "navigation" and self.classify(normalized) == "internal" and normalized not in seen_pages:
                queue.append(normalized)

        while queue and len(seen_pages) < self.max_pages:
            page_url = self.normalize_url(queue.popleft())
            if page_url in seen_pages or self.classify(page_url) != "internal":
                continue
            seen_pages.add(page_url)
            try:
                response = self.fetch(page_url, method="GET")
            except (requests.RequestException, PermissionError) as exc:
                if page_url == self.start_url:
                    results.append(self.failure_result(page_url, "start_page_error", str(exc)))
                continue
            content_type = self.content_type(response)
            if page_url == self.start_url:
                if response.status_code >= 400 or content_type not in HTML_TYPES:
                    results.append(self.failure_result(
                        page_url, "start_page_error",
                        f"Start page returned HTTP {response.status_code} with Content-Type {content_type or 'missing'}",
                        response.status_code,
                    ))
                    continue
                start_ok = True
            if response.status_code >= 400 or content_type not in HTML_TYPES:
                continue
            canonical_url = self.normalize_url(response.url)
            html = response.text
            with self.cache_lock:
                self.page_cache[canonical_url] = html
            for item in self.extract_links(canonical_url, html):
                add_discovered(canonical_url, item)

        # Fetch stylesheets only to discover their referenced fonts/images.
        # They are then checked as resources and are never crawled as HTML.
        expanded: set[str] = set()
        while True:
            pending = [entry for entry in discovered.values()
                       if entry[4] == "stylesheet"
                       and self.normalize_url(entry[1]) not in expanded
                       and (link_filter != "internal" or self.classify(entry[1]) == "internal")]
            if not pending:
                break
            _source, raw_url, _anchor, _fragment, _kind = pending[0]
            stylesheet_url = self.normalize_url(raw_url)
            expanded.add(stylesheet_url)
            try:
                response = self.fetch(urldefrag(raw_url)[0], method="GET")
                with self.cache_lock:
                    self.response_cache[stylesheet_url] = response
                if response.status_code < 400 and self.content_type(response) == "text/css":
                    for item in self.css_links(response.url, response.text):
                        add_discovered(self.normalize_url(response.url), item)
            except (requests.RequestException, PermissionError):
                continue

        if not start_ok and not any(item.status == "start_page_error" for item in results):
            results.append(self.failure_result(self.start_url, "start_page_error", "Starting page was not fetched as HTML"))
        if start_ok and not discovered:
            results.append(self.failure_result(self.start_url, "crawl_no_links", "No links or assets were discovered from crawled HTML"))

        selected = [entry for entry in discovered.values()
                    if link_filter is None or self.classify(entry[1]) == link_filter]
        with ThreadPoolExecutor(max_workers=self.workers) as executor:
            futures = [executor.submit(self.check_link, *entry) for entry in selected]
            results.extend(future.result() for future in as_completed(futures))
        return sorted(results, key=lambda item: (item.status != "ok", item.link_type, item.source_url, item.link_url))


def write_csv(path: Path, results: Iterable[LinkResult]) -> None:
    rows = [asdict(result) for result in results]
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8-sig") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(LinkResult.__annotations__.keys()))
        writer.writeheader()
        writer.writerows(rows)


def make_summary(results: list[LinkResult]) -> dict:
    by_status: dict[str, int] = {}
    by_type: dict[str, int] = {}
    by_resource: dict[str, int] = {}
    for result in results:
        by_status[result.status] = by_status.get(result.status, 0) + 1
        by_type[result.link_type] = by_type.get(result.link_type, 0) + 1
        by_resource[result.resource_kind] = by_resource.get(result.resource_kind, 0) + 1
    return {
        "checked_links": sum(item.resource_kind != "page" for item in results),
        "by_type": by_type,
        "by_resource": by_resource,
        "by_status": by_status,
        "broken_or_problematic": [asdict(item) for item in results if item.status != "ok"],
    }


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Check HTML navigation and assets on a website")
    parser.add_argument("url", help="Starting URL, e.g. https://ahmedharb.com")
    parser.add_argument("--max-pages", type=int, default=DEFAULT_MAX_PAGES, help="Maximum internal HTML pages to crawl")
    parser.add_argument("--workers", type=int, default=DEFAULT_WORKERS, help="Concurrent link checks")
    parser.add_argument("--timeout", type=int, default=DEFAULT_TIMEOUT, help="Request timeout in seconds")
    parser.add_argument("--output", default="link-report.csv", help="CSV output path")
    parser.add_argument("--summary", default=None, help="JSON summary path; defaults to <output>.summary.json")
    parser.add_argument("--user-agent", default=DEFAULT_USER_AGENT, help="Custom User-Agent")
    parser.add_argument("--ignore-robots", action="store_true", help="Do not consult robots.txt while crawling")
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--internal-only", action="store_true", help="Check only same-site URLs")
    modes.add_argument("--external-only", action="store_true", help="Check only outbound URLs")
    return parser.parse_args()


def is_failure(result: LinkResult) -> bool:
    if result.status == "ok":
        return False
    if result.link_type == "external" and result.status in {"external_blocked", "temporary_error"}:
        return False
    return True


def main() -> int:
    args = parse_args()
    try:
        crawler = Crawler(
            start_url=args.url, max_pages=max(1, args.max_pages), workers=max(1, args.workers),
            timeout=max(1, args.timeout), user_agent=args.user_agent,
            respect_robots=not args.ignore_robots,
        )
        link_filter = "internal" if args.internal_only else "external" if args.external_only else None
        results = crawler.crawl(link_filter=link_filter)
    except ValueError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2

    output = Path(args.output)
    summary_path = Path(args.summary) if args.summary else output.with_suffix(".summary.json")
    write_csv(output, results)
    summary = make_summary(results)
    summary_path.parent.mkdir(parents=True, exist_ok=True)
    summary_path.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Checked links: {summary['checked_links']}\nCSV report: {output}\nJSON summary: {summary_path}")
    print("Status counts:")
    for status, count in sorted(summary["by_status"].items()):
        print(f"  {status}: {count}")
    warnings = [item for item in results if not is_failure(item) and item.status != "ok"]
    if warnings:
        print("\nExternal/transient warnings:")
        for item in warnings:
            print(f"  [{item.status}] {item.link_url} (from {item.source_url})")
    failures = [item for item in results if is_failure(item)]
    if failures:
        print("\nFailed links/pages:")
        for item in failures:
            print(f"  [{item.status}] {item.link_url} (from {item.source_url})")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
