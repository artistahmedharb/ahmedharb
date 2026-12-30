import assert from "node:assert/strict";
import test from "node:test";
import {
  buildRssXml,
  decodeTikTokTimestamp,
  escapeXml,
  fetchTikTokItems,
  getYouTubeFeedUrl,
  parseRssBridgeJson,
  parseTikTokEmbedHtml,
  parseYouTubeAtom,
} from "../api/_lib/rss.js";

test("decodeTikTokTimestamp extracts exact UTC creation time from 64-bit video IDs", () => {
  const shouqDate = decodeTikTokTimestamp("7724142152061685013");
  assert.ok(shouqDate instanceof Date);
  assert.equal(shouqDate.toISOString(), "2026-12-28T00:16:28.000Z");

  assert.equal(decodeTikTokTimestamp("not-an-id"), null);
  assert.equal(decodeTikTokTimestamp("12345"), null);
});

test("getYouTubeFeedUrl maps channel, videos-only, and shorts-only variants", () => {
  assert.equal(
    getYouTubeFeedUrl("all"),
    "https://www.youtube.com/feeds/videos.xml?channel_id=UC12_RoHSLsAEY0j5abdPOgg",
  );
  assert.equal(
    getYouTubeFeedUrl("videos"),
    "https://www.youtube.com/feeds/videos.xml?playlist_id=UULF12_RoHSLsAEY0j5abdPOgg",
  );
  assert.equal(
    getYouTubeFeedUrl("shorts"),
    "https://www.youtube.com/feeds/videos.xml?playlist_id=UUSH12_RoHSLsAEY0j5abdPOgg",
  );
});

test("parseYouTubeAtom extracts entries and sorts newest first", () => {
  const sampleXml = `<?xml version="1.0" encoding="UTF-8"?>
    <feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
      <entry>
        <yt:videoId>old123</yt:videoId>
        <title>Old &amp; Classic</title>
        <link rel="alternate" href="https://www.youtube.com/watch?v=old123"/>
        <published>2026-01-01T10:00:00+00:00</published>
        <media:group>
          <media:thumbnail url="https://i.ytimg.com/vi/old123/hqdefault.jpg"/>
          <media:description>First description</media:description>
        </media:group>
      </entry>
      <entry>
        <yt:videoId>new456</yt:videoId>
        <title>شوق — أحمد حرب</title>
        <link rel="alternate" href="https://www.youtube.com/watch?v=new456"/>
        <published>2026-12-28T12:00:00+00:00</published>
        <media:group>
          <media:thumbnail url="https://i.ytimg.com/vi/new456/hqdefault.jpg"/>
          <media:description>أغنية شوق الجديدة</media:description>
        </media:group>
      </entry>
    </feed>`;

  const items = parseYouTubeAtom(sampleXml);
  assert.equal(items.length, 2);
  assert.equal(items[0].id, "new456");
  assert.equal(items[0].title, "شوق — أحمد حرب");
  assert.equal(items[1].title, "Old & Classic");
  assert.equal(items[0].category, "YouTube");
});

test("parseTikTokEmbedHtml decodes timestamps, ignores private items, and sorts newest before pinned older videos", () => {
  const payload = {
    source: {
      data: {
        "/embed/@ahmedharb_official": {
          videoList: [
            {
              id: "7292885120590138630",
              desc: "فيديو مثبت قديم",
              coverUrl: "https://example.com/old.jpg?a=1&b=2",
              authorUniqueId: "ahmedharb_official",
              privateItem: false,
            },
            {
              id: "7724142152061685013",
              desc: "شوق #شوق #ahmedharb",
              originCoverUrl: "https://example.com/new.jpg?a=1&b=2",
              authorUniqueId: "ahmedharb_official",
              privateItem: false,
            },
            {
              id: "7724142152061689999",
              desc: "مقطع خاص",
              privateItem: true,
            },
          ],
        },
      },
    },
  };
  const html = `<html><body><script id="__FRONTITY_CONNECT_STATE__" type="application/json">${JSON.stringify(payload)}</script></body></html>`;

  const items = parseTikTokEmbedHtml(html);
  assert.equal(items.length, 2);
  assert.equal(items[0].id, "7724142152061685013");
  assert.equal(items[0].pubDate.toISOString(), "2026-12-28T00:16:28.000Z");
  assert.equal(items[1].id, "7292885120590138630");
  assert.equal(items[0].category, "TikTok");
});

test("parseRssBridgeJson parses fallback JSON items and decodes video timestamps", () => {
  const json = {
    items: [
      {
        url: "https://www.tiktok.com/@ahmedharb_official/video/7724142152061685013",
        title: "شوق #ahmedharb",
        content_html: '<p>شوق</p><img src="https://example.com/thumb.jpg?x=1&amp;y=2" />',
      },
    ],
  };

  const items = parseRssBridgeJson(json);
  assert.equal(items.length, 1);
  assert.equal(items[0].id, "7724142152061685013");
  assert.equal(items[0].thumbnail, "https://example.com/thumb.jpg?x=1&y=2");
  assert.equal(items[0].pubDate.toISOString(), "2026-12-28T00:16:28.000Z");
});

test("fetchTikTokItems falls back to RSS-Bridge when TikTok embed fails", async () => {
  const calls = [];
  const fakeFetch = async (url) => {
    calls.push(url);
    if (url.includes("tiktok.com/embed")) {
      throw new Error("HTTP 403");
    }
    return JSON.stringify({
      items: [
        {
          url: "https://www.tiktok.com/@ahmedharb_official/video/7724142152061685013",
          title: "شوق",
          content_html: "<p>شوق</p>",
        },
      ],
    });
  };

  const result = await fetchTikTokItems(fakeFetch);
  assert.equal(calls.length, 2);
  assert.equal(result.upstream, "rss-bridge.org");
  assert.equal(result.items.length, 1);
});

test("buildRssXml produces well-formed XML with escaped query strings and atom self link", () => {
  const xml = buildRssXml({
    title: "أحمد حرب — تيك توك",
    link: "https://www.tiktok.com/@ahmedharb_official",
    selfUrl: "https://ahmedharb.com/rss/tiktok.xml",
    description: "خلاصة تيك توك",
    items: [
      {
        id: "7724142152061685013",
        title: 'شوق & "جديد" <2026>',
        link: "https://www.tiktok.com/@ahmedharb_official/video/7724142152061685013",
        guid: "https://www.tiktok.com/@ahmedharb_official/video/7724142152061685013",
        pubDate: new Date("2026-12-28T00:16:28.000Z"),
        description: "وصف المقطع\nسطر ثاني",
        thumbnail: "https://example.com/img.jpg?a=1&b=2",
        category: "TikTok",
      },
    ],
  });

  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<atom:link href="https:\/\/ahmedharb\.com\/rss\/tiktok\.xml" rel="self" type="application\/rss\+xml" \/>/);
  assert.ok(xml.includes("شوق &amp; &quot;جديد&quot; &lt;2026&gt;"));
  assert.ok(xml.includes('url="https://example.com/img.jpg?a=1&amp;b=2"'));
  assert.equal(escapeXml("a\u0000b"), "ab");
});
