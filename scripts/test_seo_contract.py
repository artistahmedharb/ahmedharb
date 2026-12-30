#!/usr/bin/env python3
"""Regression checks for the built site's canonical and static routing contract."""
from pathlib import Path
import json
import unittest
import xml.etree.ElementTree as ET
from urllib.parse import unquote, urlparse
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "client/public"
BUILD = ROOT / "dist/public"
ORIGIN = "https://ahmedharb.com"


class SeoContractTests(unittest.TestCase):
    def test_sitemap_contains_only_canonical_pages(self):
        tree = ET.parse(PUBLIC / "sitemap.xml")
        urls = [node.text for node in tree.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
        self.assertEqual(urls, [ORIGIN + "/", ORIGIN + "/studio", ORIGIN + "/ahmed-harb"])
        self.assertEqual(len(urls), len(set(urls)))
        self.assertNotIn("netlify", (PUBLIC / "sitemap.xml").read_text())

    def test_robots_exposes_sitemap_and_retired_urls_for_status_discovery(self):
        robots = (PUBLIC / "robots.txt").read_text()
        self.assertIn("Sitemap: " + ORIGIN + "/sitemap.xml", robots)
        self.assertIn("Allow: /", robots)
        self.assertNotIn("Disallow: /404", robots)
        self.assertNotIn("Disallow: /shasha", robots)
        self.assertNotIn("netlify", robots.lower())

    def test_vercel_does_not_hide_missing_pages_or_assets(self):
        config = json.loads((ROOT / "vercel.json").read_text())
        self.assertFalse(config.get("cleanUrls"), "Automatic extension cleanup creates legacy redirect chains")
        self.assertFalse(config.get("trailingSlash"))
        self.assertEqual(config.get("rewrites"), [
            {"source": "/studio", "destination": "/studio.html"},
            {"source": "/ahmed-harb", "destination": "/ahmed-harb.html"},
            {"source": "/rss.xml", "destination": "/api/rss?source=all"},
            {"source": "/rss/youtube.xml", "destination": "/api/rss?source=youtube"},
            {"source": "/rss/tiktok.xml", "destination": "/api/rss?source=tiktok"},
        ], "Only exact, real pages may be rewritten; missing URLs must return 404")
        self.assertEqual(config["outputDirectory"], "dist/public")
        self.assertTrue((BUILD / "studio.html").is_file())

    def test_manifest_excludes_error_and_missing_pages(self):
        manifest = json.loads((PUBLIC / "manus-routes.json").read_text())
        self.assertEqual([r["path"] for r in manifest["routes"]], ["/", "/studio", "/ahmed-harb"])

    def test_built_pages_have_distinct_canonical_content_and_valid_assets(self):
        for filename, route in [("index.html", "/"), ("studio.html", "/studio"), ("ahmed-harb.html", "/ahmed-harb")]:
            with self.subTest(route=route):
                soup = BeautifulSoup((BUILD / filename).read_text(), "html.parser")
                canonicals = soup.find_all("link", rel="canonical")
                self.assertEqual(len(canonicals), 1)
                self.assertEqual(canonicals[0].get("href"), ORIGIN + route)
                self.assertTrue(soup.find("h1"))
                content = soup.select_one("#root")
                assert content is not None, "Built page must have a root element"
                self.assertGreater(len(content.get_text(strip=True)), 100)
                self.assertFalse(soup.find_all("link", hreflang=True))
                og_url = soup.find("meta", property="og:url")
                assert og_url is not None, "Built page must have og:url"
                self.assertEqual(og_url.get("content"), ORIGIN + route)
                for tag in soup.find_all(["img", "script", "link"]):
                    urls: list[str] = []
                    if tag.get("src"):
                        urls.append(str(tag["src"]))
                    if tag.name == "link" and set(tag.get_attribute_list("rel")) & {"preload", "stylesheet", "icon"}:
                        urls.append(str(tag.get("href", "")))
                    if tag.get("srcset"):
                        urls.extend(item.strip().split()[0] for item in str(tag["srcset"]).split(","))
                    for url in urls:
                        if url.startswith("/") and not url.startswith("//"):
                            path = BUILD / unquote(urlparse(url).path).lstrip("/")
                            self.assertTrue(path.is_file(), f"{route}: missing built asset {url}")
                            self.assertNotRegex(url.lower(), r"\.(?:jpe?g|webp|png)\.(?:jpe?g|webp|png)")


if __name__ == "__main__":
    unittest.main()
