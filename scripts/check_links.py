#!/usr/bin/env python3
"""Crawl a website and report broken internal and external links.

The crawler:
- discovers HTML pages from internal links;
- checks internal and external HTTP URLs;
- follows redirects and records the final URL;
- retries transient failures;
- falls back from HEAD to GET when needed;
- validates fragments such as /studio#form against HTML id/name attributes;
- writes a CSV report and a JSON summary.

Example:
    python3 scripts/check_links.py https://ahmedharb.com \
      --max-pages 100 --workers 8 --output link-report.csv

Dependencies:
    python3 -m pip install requests beautifulsoup4
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import sys
import time
from collections import deque
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import asdict, dataclass
from pathlib import Path
from threading import Lock
from typing import Iterable
from urllib.parse import urldefrag, urljoin, urlparse, urlunparse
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

SKIP_SCHEMES = {"mailto", "tel", "javascript", "data", "sms", "whatsapp"}
HTML_TYPES = {"text/html", "application/xhtml+xml"}
TRANSIENT_STATUS = {408, 425, 429, 500, 502, 503, 504, 522, 524}


@dataclass
class LinkResult:
    source_url: str
    link_url: str
    normalized_url: str
    link_type: str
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
        max_pages: int,
        workers: int,
        timeout: int,
        user_agent: str,
        respect_robots: bool,
    ) -> None:
        parsed = urlparse(start_url)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValueError("start_url must be an absolute http(s) URL")

        self.start_url = self.normalize_url(start_url)
        self.root_host = parsed.netloc.lower().split(":", 1)[0]
        self.allowed_hosts = {self.root_host}
        if self.root_host.startswith("www."):
            self.allowed_hosts.add(self.root_host[4:])
        else:
            self.allowed_hosts.add("www." + self.root_host)

        self.max_pages = max_pages
        self.workers = workers
        self.timeout = timeout
        self.user_agent = user_agent
        self.respect_robots = respect_robots
        self.session = self.build_session()
        self.robot_parser = self.load_robots() if respect_robots else None
        self.page_cache: dict[str, str] = {}
        self.cache_lock = Lock()

    @staticmethod
    def normalize_url(url: str) -> str:
        url, _fragment = urldefrag(url)
        parsed = urlparse(url)
        scheme = parsed.scheme.lower()
        host = parsed.netloc.lower()
        if host.endswith(":80") and scheme == "http":
            host = host[:-3]
        if host.endswith(":443") and scheme == "https":
            host = host[:-4]
        path = parsed.path or "/"
        # Keep query strings: they can identify different pages, but remove
        # common tracking parameters so the crawl does not explode.
        query_parts = []
        for part in parsed.query.split("&") if parsed.query else []:
            key = part.split("=", 1)[0].lower()
            if key.startswith("utm_") or key in {"fbclid", "gclid", "msclkid"}:
                continue
            query_parts.append(part)
        query = "&".join(query_parts)
        return urlunparse((scheme, host, path, "", query, ""))

    def build_session(self) -> requests.Session:
        retry = Retry(
            total=2,
            connect=2,
            read=2,
            status=2,
            backoff_factor=0.6,
            status_forcelist=sorted(TRANSIENT_STATUS),
            allowed_methods=frozenset({"GET", "HEAD"}),
            raise_on_status=False,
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

    def allowed_by_robots(self, url: str) -> bool:
        return not self.robot_parser or self.robot_parser.can_fetch(self.user_agent, url)

    def classify(self, url: str) -> str:
        host = urlparse(url).netloc.lower().split(":", 1)[0]
        return "internal" if host in self.allowed_hosts else "external"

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

    def extract_links(self, page_url: str, html: str) -> list[tuple[str, str, str]]:
        soup = BeautifulSoup(html, "html.parser")
        links: list[tuple[str, str, str]] = []
        for tag in soup.find_all(["a", "area"], href=True):
            raw = str(tag.get("href", "")).strip()
            if not raw or raw.startswith("#"):
                continue
            parsed = urlparse(raw)
            if parsed.scheme.lower() in SKIP_SCHEMES:
                continue
            absolute = urljoin(page_url, raw)
            if urlparse(absolute).scheme not in {"http", "https"}:
                continue
            anchor = " ".join(tag.get_text(" ", strip=True).split())
            links.append((absolute, anchor, parsed.fragment))
        return links

    @staticmethod
    def fragment_exists(html: str, fragment: str) -> bool:
        if not fragment:
            return True
        soup = BeautifulSoup(html, "html.parser")
        return bool(soup.find(id=fragment) or soup.find(attrs={"name": fragment}))

    def check_link(self, source_url: str, raw_url: str, anchor_text: str, fragment: str) -> LinkResult:
        normalized = self.normalize_url(raw_url)
        link_type = self.classify(normalized)
        base_url, _ = urldefrag(raw_url)
        result = LinkResult(
            source_url=source_url,
            link_url=raw_url,
            normalized_url=normalized,
            link_type=link_type,
            status_code=None,
            status="error",
            final_url="",
            redirect_count=0,
            content_type="",
            anchor_text=anchor_text,
            fragment=fragment,
            fragment_status="not_checked",
            error="",
        )
        try:
            response = self.fetch(base_url, method="HEAD")
            result.status_code = response.status_code
            result.final_url = response.url
            result.redirect_count = len(response.history)
            result.content_type = self.content_type(response)
            if 200 <= response.status_code < 400:
                result.status = "ok"
            elif response.status_code == 404:
                result.status = "broken_404"
            elif response.status_code in TRANSIENT_STATUS:
                result.status = "temporary_error"
            else:
                result.status = "http_error"

            if fragment and link_type == "internal" and result.status == "ok":
                with self.cache_lock:
                    html = self.page_cache.get(self.normalize_url(response.url))
                if html is None and self.content_type(response) in HTML_TYPES:
                    page_response = self.fetch(response.url, method="GET")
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
        except requests.RequestException as exc:
            result.status = "request_error"
            result.error = f"{type(exc).__name__}: {exc}"
        except Exception as exc:  # Keep one bad URL from stopping the crawl.
            result.status = "error"
            result.error = f"{type(exc).__name__}: {exc}"
        return result

    def crawl(self, include_external: bool = True) -> list[LinkResult]:
        queue = deque([self.start_url])
        seen_pages: set[str] = set()
        discovered: dict[tuple[str, str], tuple[str, str, str]] = {}

        while queue and len(seen_pages) < self.max_pages:
            page_url = self.normalize_url(queue.popleft())
            if page_url in seen_pages or self.classify(page_url) != "internal":
                continue
            seen_pages.add(page_url)
            try:
                response = self.fetch(page_url, method="GET")
                content_type = self.content_type(response)
                if response.status_code >= 400 or content_type not in HTML_TYPES:
                    continue
                canonical_url = self.normalize_url(response.url)
                html = response.text
                with self.cache_lock:
                    self.page_cache[canonical_url] = html
                for raw_url, anchor, fragment in self.extract_links(canonical_url, html):
                    normalized = self.normalize_url(raw_url)
                    link_type = self.classify(normalized)
                    if link_type == "internal" and normalized not in seen_pages:
                        queue.append(normalized)
                    if include_external or link_type == "internal":
                        discovered.setdefault((canonical_url, raw_url), (canonical_url, raw_url, anchor, fragment))
            except (requests.RequestException, PermissionError):
                continue

        results: list[LinkResult] = []
        with ThreadPoolExecutor(max_workers=self.workers) as executor:
            futures = [executor.submit(self.check_link, *item) for item in discovered.values()]
            for future in as_completed(futures):
                results.append(future.result())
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
    for result in results:
        by_status[result.status] = by_status.get(result.status, 0) + 1
        by_type[result.link_type] = by_type.get(result.link_type, 0) + 1
    broken = [asdict(item) for item in results if item.status != "ok"]
    return {
        "checked_links": len(results),
        "by_type": by_type,
        "by_status": by_status,
        "broken_or_problematic": broken,
    }


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Check internal and external links on a website")
    parser.add_argument("url", help="Starting URL, e.g. https://ahmedharb.com")
    parser.add_argument("--max-pages", type=int, default=DEFAULT_MAX_PAGES, help="Maximum internal HTML pages to crawl")
    parser.add_argument("--workers", type=int, default=DEFAULT_WORKERS, help="Concurrent link checks")
    parser.add_argument("--timeout", type=int, default=DEFAULT_TIMEOUT, help="Request timeout in seconds")
    parser.add_argument("--output", default="link-report.csv", help="CSV output path")
    parser.add_argument("--summary", default=None, help="JSON summary path; defaults to <output>.summary.json")
    parser.add_argument("--user-agent", default=DEFAULT_USER_AGENT, help="Custom User-Agent")
    parser.add_argument("--ignore-robots", action="store_true", help="Do not consult robots.txt while crawling")
    parser.add_argument("--internal-only", action="store_true", help="Skip checks for external URLs")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    try:
        crawler = Crawler(
            start_url=args.url,
            max_pages=max(1, args.max_pages),
            workers=max(1, args.workers),
            timeout=max(1, args.timeout),
            user_agent=args.user_agent,
            respect_robots=not args.ignore_robots,
        )
        results = crawler.crawl(include_external=not args.internal_only)
    except ValueError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2

    output = Path(args.output)
    summary_path = Path(args.summary) if args.summary else output.with_suffix(".summary.json")
    write_csv(output, results)
    summary = make_summary(results)
    summary_path.parent.mkdir(parents=True, exist_ok=True)
    summary_path.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"Checked links: {summary['checked_links']}")
    print(f"CSV report: {output}")
    print(f"JSON summary: {summary_path}")
    print("Status counts:")
    for status, count in sorted(summary["by_status"].items()):
        print(f"  {status}: {count}")
    if summary["broken_or_problematic"]:
        print("\nProblematic links:")
        for item in summary["broken_or_problematic"]:
            print(f"  [{item['status']}] {item['link_url']} (from {item['source_url']})")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
