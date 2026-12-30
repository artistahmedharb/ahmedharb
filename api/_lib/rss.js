export const SITE_ORIGIN = "https://ahmedharb.com";
export const ARTIST_NAME = "أحمد حرب | Ahmed Harb";
export const CHANNEL_IMAGE_URL = `${SITE_ORIGIN}/images/ahmed-harb-hero-800.webp`;

export const YOUTUBE_CHANNEL_ID = "UC12_RoHSLsAEY0j5abdPOgg";
export const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@ahmedharbOfficialPage";

export const TIKTOK_USERNAME = "ahmedharb_official";
export const TIKTOK_PROFILE_URL = `https://www.tiktok.com/@${TIKTOK_USERNAME}`;

const BROWSER_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const FEED_USER_AGENT = "AhmedHarbRSS/1.0 (+https://ahmedharb.com/rss.xml)";

const XML_ENTITY_MAP = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/**
 * Strip characters forbidden by XML 1.0 (e.g. control bytes) and escape XML entities.
 */
export function stripInvalidXmlChars(value) {
  return String(value ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "");
}

export function escapeXml(value) {
  return stripInvalidXmlChars(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function decodeXmlEntities(value) {
  return String(value ?? "").replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (full, entity) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : full;
    }
    if (entity.startsWith("#")) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : full;
    }
    return XML_ENTITY_MAP[entity] ?? full;
  });
}

/**
 * TikTok 64-bit Snowflake video IDs store the Unix creation timestamp (seconds) in bits 32..63.
 */
export function decodeTikTokTimestamp(videoId) {
  const cleaned = String(videoId ?? "").trim();
  if (!/^\d{15,22}$/.test(cleaned)) return null;
  try {
    const seconds = Number(BigInt(cleaned) >> 32n);
    if (!Number.isFinite(seconds) || seconds < 1451606400 || seconds > 4102444800) {
      return null;
    }
    return new Date(seconds * 1000);
  } catch {
    return null;
  }
}

export function buildTikTokTitle(desc, videoId) {
  const clean = stripInvalidXmlChars(desc ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) {
    return `فيديو أحمد حرب على تيك توك (${videoId})`;
  }
  if (clean.length <= 120) return clean;
  return `${clean.slice(0, 117).trimEnd()}...`;
}

export function getYouTubeFeedUrl(type = "all") {
  const suffix = YOUTUBE_CHANNEL_ID.startsWith("UC") ? YOUTUBE_CHANNEL_ID.slice(2) : YOUTUBE_CHANNEL_ID;
  if (type === "videos") {
    return `https://www.youtube.com/feeds/videos.xml?playlist_id=UULF${suffix}`;
  }
  if (type === "shorts") {
    return `https://www.youtube.com/feeds/videos.xml?playlist_id=UUSH${suffix}`;
  }
  return `https://www.youtube.com/feeds/videos.xml?channel_id=${YOUTUBE_CHANNEL_ID}`;
}

export function parseYouTubeAtom(xmlText) {
  const entries = [...String(xmlText ?? "").matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi)];
  const items = [];

  for (const match of entries) {
    const block = match[1];
    const videoId = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/i)?.[1]?.trim() ?? "";
    const rawTitle = block.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
    const title = decodeXmlEntities(rawTitle).replace(/\s+/g, " ").trim();
    const link =
      decodeXmlEntities(
        block.match(/<link\b[^>]*\brel=["']alternate["'][^>]*\bhref=["']([^"']+)["']/i)?.[1] ??
          block.match(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*\brel=["']alternate["']/i)?.[1] ??
          "",
      ) || (videoId ? `https://www.youtube.com/watch?v=${videoId}` : "");

    if (!link) continue;

    const publishedRaw = block.match(/<published>([^<]+)<\/published>/i)?.[1]?.trim();
    const updatedRaw = block.match(/<updated>([^<]+)<\/updated>/i)?.[1]?.trim();
    const pubDate = new Date(publishedRaw || updatedRaw || Date.now());
    const validDate = Number.isNaN(pubDate.getTime()) ? new Date() : pubDate;

    const rawDesc = block.match(/<media:description\b[^>]*>([\s\S]*?)<\/media:description>/i)?.[1] ?? "";
    const description = decodeXmlEntities(rawDesc).trim();

    const thumbnail =
      decodeXmlEntities(block.match(/<media:thumbnail\b[^>]*\burl=["']([^"']+)["']/i)?.[1] ?? "") ||
      (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : "");

    items.push({
      id: videoId || link,
      title: title || `فيديو أحمد حرب على يوتيوب`,
      link,
      guid: link,
      pubDate: validDate,
      description,
      thumbnail,
      category: "YouTube",
      author: ARTIST_NAME,
    });
  }

  return sortAndDedupeItems(items);
}

export function parseTikTokEmbedHtml(html) {
  const match = String(html ?? "").match(
    /<script\b[^>]*id=["']__FRONTITY_CONNECT_STATE__["'][^>]*>([\s\S]*?)<\/script>/i,
  );
  if (!match) return [];

  let state;
  try {
    state = JSON.parse(match[1]);
  } catch {
    return [];
  }

  const data = state?.source?.data;
  if (!data || typeof data !== "object") return [];

  let videoList = null;
  for (const entry of Object.values(data)) {
    if (entry && typeof entry === "object" && Array.isArray(entry.videoList)) {
      videoList = entry.videoList;
      break;
    }
  }
  if (!Array.isArray(videoList)) return [];

  const items = [];
  for (const video of videoList) {
    if (!video || video.privateItem === true) continue;
    const id = String(video.id ?? "").trim();
    if (!id) continue;

    const handle = String(video.authorUniqueId || TIKTOK_USERNAME).replace(/^@/, "");
    const link = `https://www.tiktok.com/@${handle}/video/${id}`;
    const desc = stripInvalidXmlChars(video.desc ?? "").trim();
    const pubDate = decodeTikTokTimestamp(id) ?? new Date();
    const thumbnail = String(video.originCoverUrl || video.coverUrl || "").trim();

    items.push({
      id,
      title: buildTikTokTitle(desc, id),
      link,
      guid: link,
      pubDate,
      description: desc,
      thumbnail,
      category: "TikTok",
      author: `@${handle}`,
    });
  }

  return sortAndDedupeItems(items);
}

export function parseRssBridgeJson(payload) {
  const parsed = typeof payload === "string" ? JSON.parse(payload) : payload;
  const rawItems = Array.isArray(parsed?.items) ? parsed.items : [];
  const items = [];

  for (const entry of rawItems) {
    const link = String(entry?.url || entry?.id || "").trim();
    if (!link) continue;

    const videoId = link.match(/\/video\/(\d{15,22})/)?.[1] ?? "";
    const rawHtml = String(entry?.content_html ?? "");
    const thumbnail =
      String(entry?.image ?? "").trim() ||
      decodeXmlEntities(rawHtml.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1] ?? "");

    const textFromHtml = decodeXmlEntities(rawHtml.replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim();
    const rawTitle = String(entry?.title ?? "").trim();
    const description = textFromHtml || rawTitle;

    let pubDate = decodeTikTokTimestamp(videoId);
    if (!pubDate && entry?.date_published) {
      const candidate = new Date(entry.date_published);
      if (!Number.isNaN(candidate.getTime())) pubDate = candidate;
    }

    items.push({
      id: videoId || link,
      title: buildTikTokTitle(rawTitle || description, videoId || "video"),
      link,
      guid: link,
      pubDate: pubDate ?? new Date(),
      description,
      thumbnail,
      category: "TikTok",
      author: `@${TIKTOK_USERNAME}`,
    });
  }

  return sortAndDedupeItems(items);
}

export function sortAndDedupeItems(items) {
  const byGuid = new Map();
  for (const item of items) {
    const key = item.guid || item.link || item.id;
    if (!key || byGuid.has(key)) continue;
    byGuid.set(key, item);
  }
  return [...byGuid.values()].sort((a, b) => b.pubDate.getTime() - a.pubDate.getTime());
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ${url}`);
  }
  return response.text();
}

export async function fetchYouTubeItems(type = "all", fetchImpl = fetchWithTimeout) {
  const url = getYouTubeFeedUrl(type);
  const xml = await fetchImpl(
    url,
    {
      headers: {
        "User-Agent": FEED_USER_AGENT,
        Accept: "application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
      },
    },
    8000,
  );
  const items = parseYouTubeAtom(xml);
  if (items.length === 0) {
    throw new Error("YouTube feed returned zero items");
  }
  return { items, upstream: "youtube-official" };
}

export async function fetchTikTokItems(fetchImpl = fetchWithTimeout) {
  const errors = [];

  // 1. Direct official TikTok creator embed widget (no third-party dependency)
  try {
    const html = await fetchImpl(
      `https://www.tiktok.com/embed/@${TIKTOK_USERNAME}`,
      {
        headers: {
          "User-Agent": BROWSER_USER_AGENT,
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "ar,en-US;q=0.9,en;q=0.8",
          Referer: `${SITE_ORIGIN}/`,
        },
      },
      7500,
    );
    const items = parseTikTokEmbedHtml(html);
    if (items.length > 0) {
      return { items, upstream: "tiktok-embed" };
    }
    errors.push("tiktok-embed: 0 items");
  } catch (error) {
    errors.push(`tiktok-embed: ${error.message}`);
  }

  // 2. Fallback RSS-Bridge instances (JSON format)
  const bridgeUrls = [
    `https://rss-bridge.org/bridge01/?action=display&bridge=TikTokBridge&context=By+user&username=%40${TIKTOK_USERNAME}&format=Json`,
    `https://wtf.roflcopter.fr/rss-bridge/?action=display&bridge=TikTokBridge&context=By+user&username=%40${TIKTOK_USERNAME}&format=Json`,
  ];

  for (const bridgeUrl of bridgeUrls) {
    try {
      const body = await fetchImpl(
        bridgeUrl,
        {
          headers: {
            "User-Agent": FEED_USER_AGENT,
            Accept: "application/json, */*;q=0.8",
          },
        },
        7500,
      );
      const items = parseRssBridgeJson(body);
      if (items.length > 0) {
        return { items, upstream: new URL(bridgeUrl).hostname };
      }
      errors.push(`${new URL(bridgeUrl).hostname}: 0 items`);
    } catch (error) {
      errors.push(`${new URL(bridgeUrl).hostname}: ${error.message}`);
    }
  }

  throw new Error(`All TikTok upstream sources failed: ${errors.join(" | ")}`);
}

function formatItemDescriptionHtml(item) {
  const parts = [];
  if (item.thumbnail) {
    parts.push(`<p><a href="${escapeXml(item.link)}"><img src="${escapeXml(item.thumbnail)}" alt="${escapeXml(item.title)}" /></a></p>`);
  }
  if (item.description) {
    const paragraphs = escapeXml(item.description).replace(/\r?\n/g, "<br />");
    parts.push(`<p>${paragraphs}</p>`);
  }
  parts.push(`<p><a href="${escapeXml(item.link)}">مشاهدة الفيديو على ${escapeXml(item.category)}</a></p>`);
  return parts.join("\n");
}

export function buildRssXml({ title, link, selfUrl, description, items }) {
  const latestDate = items[0]?.pubDate ?? new Date();
  const renderedItems = items
    .map((item) => {
      const descHtml = formatItemDescriptionHtml(item);
      const mediaTags = item.thumbnail
        ? [
            `      <media:thumbnail url="${escapeXml(item.thumbnail)}" />`,
            `      <media:content url="${escapeXml(item.thumbnail)}" medium="image" />`,
          ].join("\n")
        : "";

      return [
        "    <item>",
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${escapeXml(item.link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(item.guid)}</guid>`,
        `      <pubDate>${item.pubDate.toUTCString()}</pubDate>`,
        `      <category>${escapeXml(item.category)}</category>`,
        `      <description>${escapeXml(descHtml)}</description>`,
        mediaTags,
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">',
    "  <channel>",
    `    <title>${escapeXml(title)}</title>`,
    `    <link>${escapeXml(link)}</link>`,
    `    <description>${escapeXml(description)}</description>`,
    "    <language>ar</language>",
    `    <lastBuildDate>${latestDate.toUTCString()}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(selfUrl)}" rel="self" type="application/rss+xml" />`,
    "    <image>",
    `      <url>${escapeXml(CHANNEL_IMAGE_URL)}</url>`,
    `      <title>${escapeXml(title)}</title>`,
    `      <link>${escapeXml(link)}</link>`,
    "    </image>",
    renderedItems,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}
