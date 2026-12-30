import {
  ARTIST_NAME,
  SITE_ORIGIN,
  TIKTOK_PROFILE_URL,
  YOUTUBE_CHANNEL_URL,
  buildRssXml,
  fetchTikTokItems,
  fetchYouTubeItems,
  sortAndDedupeItems,
} from "./_lib/rss.js";

const BASE_HEADERS = {
  "Content-Type": "application/rss+xml; charset=utf-8",
  "Cache-Control": "public, max-age=300, s-maxage=900, stale-while-revalidate=3600",
  "Access-Control-Allow-Origin": "*",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, follow",
};

function resolveSource(url) {
  const param = (url.searchParams.get("source") || "").toLowerCase().trim();
  if (param === "youtube" || param === "tiktok" || param === "all") {
    return param;
  }
  const path = url.pathname.toLowerCase();
  if (path.endsWith("/youtube.xml")) return "youtube";
  if (path.endsWith("/tiktok.xml")) return "tiktok";
  if (path.endsWith("/rss.xml") || path === "/api/rss") return "all";
  return null;
}

function resolveYouTubeType(url) {
  const raw = (url.searchParams.get("type") || "all").toLowerCase().trim();
  if (raw === "videos" || raw === "shorts") return raw;
  return "all";
}

async function handleRequest(request, headOnly = false) {
  const url = new URL(request.url);
  const source = resolveSource(url);

  if (!source) {
    return new Response("Invalid RSS source. Expected youtube, tiktok, or all.", {
      status: 400,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  try {
    if (source === "youtube") {
      const ytType = resolveYouTubeType(url);
      const { items, upstream } = await fetchYouTubeItems(ytType);
      const selfUrl =
        ytType === "all"
          ? `${SITE_ORIGIN}/rss/youtube.xml`
          : `${SITE_ORIGIN}/rss/youtube.xml?type=${ytType}`;
      const label =
        ytType === "videos"
          ? "فيديوهات يوتيوب"
          : ytType === "shorts"
            ? "مقاطع YouTube Shorts"
            : "قناة يوتيوب";

      const xml = buildRssXml({
        title: `${ARTIST_NAME} — ${label}`,
        link: YOUTUBE_CHANNEL_URL,
        selfUrl,
        description: `أحدث الإصدارات والفيديوهات من قناة الفنان أحمد حرب الرسمية على يوتيوب (@ahmedharbOfficialPage).`,
        items,
      });

      return new Response(headOnly ? null : xml, {
        status: 200,
        headers: { ...BASE_HEADERS, "X-RSS-Source": upstream },
      });
    }

    if (source === "tiktok") {
      const { items, upstream } = await fetchTikTokItems();
      const xml = buildRssXml({
        title: `${ARTIST_NAME} — تيك توك`,
        link: TIKTOK_PROFILE_URL,
        selfUrl: `${SITE_ORIGIN}/rss/tiktok.xml`,
        description: `أحدث مقاطع الفيديو من حساب الفنان أحمد حرب الرسمي على تيك توك (@ahmedharb_official).`,
        items,
      });

      return new Response(headOnly ? null : xml, {
        status: 200,
        headers: { ...BASE_HEADERS, "X-RSS-Source": upstream },
      });
    }

    // source === "all": unified feed combining YouTube + TikTok
    const [ytResult, ttResult] = await Promise.allSettled([
      fetchYouTubeItems("all"),
      fetchTikTokItems(),
    ]);

    const combined = [];
    const upstreams = [];
    let partial = false;

    if (ytResult.status === "fulfilled") {
      combined.push(...ytResult.value.items);
      upstreams.push(ytResult.value.upstream);
    } else {
      partial = true;
    }

    if (ttResult.status === "fulfilled") {
      combined.push(...ttResult.value.items);
      upstreams.push(ttResult.value.upstream);
    } else {
      partial = true;
    }

    if (combined.length === 0) {
      throw new Error("Both YouTube and TikTok upstream fetches failed");
    }

    const xml = buildRssXml({
      title: `${ARTIST_NAME} — يوتيوب وتيك توك`,
      link: `${SITE_ORIGIN}/`,
      selfUrl: `${SITE_ORIGIN}/rss.xml`,
      description: `الخلاصة الرسمية الموحدة لأحدث فيديوهات الفنان أحمد حرب على يوتيوب وتيك توك.`,
      items: sortAndDedupeItems(combined),
    });

    const headers = {
      ...BASE_HEADERS,
      "X-RSS-Source": upstreams.join(","),
    };
    if (partial) {
      headers["X-RSS-Partial"] = "true";
      headers["Cache-Control"] = "public, max-age=120, s-maxage=300, stale-while-revalidate=900";
    }

    return new Response(headOnly ? null : xml, {
      status: 200,
      headers,
    });
  } catch (error) {
    return new Response(`RSS feed temporarily unavailable: ${error.message}`, {
      status: 502,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }
}

export async function GET(request) {
  return handleRequest(request, false);
}

export async function HEAD(request) {
  return handleRequest(request, true);
}
