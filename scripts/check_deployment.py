#!/usr/bin/env python3
"""Smoke-test the public Ahmed Harb deployment and its TikTok teaser links.

Usage:
    python3 scripts/check_deployment.py https://ahmedharb.com

Exit status is non-zero if the home route is not HTML, the title is absent,
JavaScript assets cannot be loaded, or any expected TikTok link is missing.
"""
from __future__ import annotations

import sys
from html.parser import HTMLParser
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin
from urllib.request import Request, urlopen

EXPECTED_LINKS = {
    "الأغنية الأولى": "https://vt.tiktok.com/ZS9m6bBrUyKFE-bGrlX/",
    "الأغنية الثانية": "https://vt.tiktok.com/ZS9m6bxR6Usr7-nLTbj/",
    "الأغنية الثالثة": "https://vt.tiktok.com/ZS9m6bH4jjRgp-bfZt2/",
    "شوق": "https://vt.tiktok.com/ZStY7qjTw/",
    "مكتوب على جبينك بطل (Remix)": "https://vt.tiktok.com/ZStYvN3Vs/",
}


class ScriptParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.scripts: list[str] = []
        self.title_parts: list[str] = []
        self.in_title = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        if tag == "script" and values.get("src"):
            self.scripts.append(values["src"] or "")
        if tag == "title":
            self.in_title = True

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self.in_title = False

    def handle_data(self, data: str) -> None:
        if self.in_title:
            self.title_parts.append(data)


def get(url: str) -> tuple[int, str, str]:
    request = Request(url, headers={"User-Agent": "AhmedHarbDeploymentSmoke/1.0"})
    try:
        with urlopen(request, timeout=20) as response:
            body = response.read().decode("utf-8", errors="replace")
            return response.status, response.headers.get("Content-Type", ""), body
    except HTTPError as error:
        return error.code, error.headers.get("Content-Type", ""), error.read().decode("utf-8", errors="replace")
    except (URLError, TimeoutError) as error:
        raise RuntimeError(f"Request failed for {url}: {error}") from error


def main() -> int:
    base = (sys.argv[1] if len(sys.argv) > 1 else "https://ahmedharb.com").rstrip("/") + "/"
    failed = False
    try:
        status, content_type, html = get(base)
    except RuntimeError as error:
        print(f"FAIL {error}")
        return 1

    print(f"Home: HTTP {status}; Content-Type: {content_type}")
    if status != 200:
        print("FAIL homepage did not return HTTP 200")
        failed = True
    if "text/html" not in content_type.lower():
        print("FAIL homepage response is not HTML (possible server bundle misrouting)")
        failed = True

    parser = ScriptParser()
    parser.feed(html)
    title = "".join(parser.title_parts).strip()
    print(f"Title: {title or '(missing)'}")
    if "أحمد حرب" not in title:
        print("FAIL expected Ahmed Harb page title")
        failed = True

    assets: list[str] = []
    for source in parser.scripts:
        asset_url = urljoin(base, source)
        try:
            asset_status, asset_type, asset_body = get(asset_url)
        except RuntimeError as error:
            print(f"FAIL {error}")
            failed = True
            continue
        print(f"Asset: HTTP {asset_status}; {asset_type}; {asset_url}")
        if asset_status != 200 or "javascript" not in asset_type.lower():
            print(f"FAIL JavaScript asset did not load: {asset_url}")
            failed = True
        assets.append(asset_body)

    bundle = "\n".join(assets)
    if not assets:
        print("FAIL no JavaScript assets found in homepage HTML")
        failed = True

    for title, link in EXPECTED_LINKS.items():
        found = link in bundle
        print(f"{'OK' if found else 'FAIL'} TikTok link — {title}: {link}")
        if not found:
            failed = True

    print("RESULT: " + ("FAIL" if failed else "PASS"))
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
