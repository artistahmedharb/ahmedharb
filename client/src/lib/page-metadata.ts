export type PageMetadata = {
  path: "/" | "/studio" | "/ahmed-harb";
  canonical: string;
  title: string;
  description: string;
  image: string;
  type?: "website" | "profile";
  card?: "summary" | "summary_large_image";
};

const socialImage = "https://ahmedharb.com/images/ahmed-harb-hero-800.webp";

export const profileProperties: Record<string, string> = {
  "profile:first_name": "أحمد",
  "profile:last_name": "حرب",
  "profile:username": "ahmedharb_official",
};

export const pageMetadata: Record<PageMetadata["path"], PageMetadata> = {
  "/": {
    path: "/",
    canonical: "https://ahmedharb.com/",
    title: "أحمد حرب — الموقع الرسمي",
    description: "الموقع الرسمي للفنان أحمد حرب — استمع إلى مكتوب على جبينك بطل (Remix)، شوق، وأغانيه على المنصات الرسمية.",
    image: socialImage,
  },
  "/studio": {
    path: "/studio",
    canonical: "https://ahmedharb.com/studio",
    title: "الاستوديو المجاني — أحمد حرب",
    description: "تواصل مع أحمد حرب لمعرفة تفاصيل الاستوديو المجاني عبر WhatsApp أو البريد الإلكتروني.",
    image: socialImage,
  },
  "/ahmed-harb": {
    path: "/ahmed-harb",
    canonical: "https://ahmedharb.com/ahmed-harb",
    title: "من هو أحمد حرب؟ الفنان الفلسطيني وأبرز أغانيه",
    description: "تعرّف إلى أحمد حرب، الفنان الفلسطيني، وأبرز أعماله: شوق، مكتوب على جبينك بطل، وفلسطين بلادي. اكتشف هويته الفنية وروابط حساباته الرسمية.",
    image: socialImage,
    type: "profile",
    card: "summary",
  },
};

export function getPageMetadata(pathname: string): PageMetadata | null {
  const path = pathname.split(/[?#]/, 1)[0].replace(/\/$/, "") || "/";
  return Object.prototype.hasOwnProperty.call(pageMetadata, path)
    ? pageMetadata[path as PageMetadata["path"]]
    : null;
}

export function applyPageMetadata(pathname: string): void {
  if (typeof document === "undefined") return;

  const metadata = getPageMetadata(pathname);
  document.head.querySelectorAll('meta[property^="profile:"]').forEach((node) => node.remove());
  if (!metadata) {
    document.querySelectorAll('link[rel="canonical"]').forEach((node) => node.remove());
    return;
  }

  document.title = metadata.title;

  const setMeta = (attribute: "name" | "property", key: string, value: string) => {
    const matches = document.head.querySelectorAll(`meta[${attribute}="${key}"]`);
    const meta = matches[0] ?? document.createElement("meta");
    matches.forEach((node, index) => { if (index > 0) node.remove(); });
    meta.setAttribute(attribute, key);
    meta.setAttribute("content", value);
    if (!meta.parentNode) document.head.appendChild(meta);
  };

  const canonicalLinks = document.head.querySelectorAll('link[rel="canonical"]');
  const canonical = canonicalLinks[0] ?? document.createElement("link");
  canonicalLinks.forEach((node, index) => { if (index > 0) node.remove(); });
  canonical.setAttribute("rel", "canonical");
  canonical.setAttribute("href", metadata.canonical);
  if (!canonical.parentNode) document.head.appendChild(canonical);

  setMeta("name", "description", metadata.description);
  setMeta("name", "robots", "index,follow");
  setMeta("property", "og:type", metadata.type ?? "website");
  setMeta("property", "og:locale", "ar_AR");
  setMeta("property", "og:site_name", "أحمد حرب");
  setMeta("property", "og:title", metadata.title);
  setMeta("property", "og:description", metadata.description);
  setMeta("property", "og:url", metadata.canonical);
  setMeta("property", "og:image", metadata.image);
  setMeta("name", "twitter:card", metadata.card ?? "summary_large_image");
  setMeta("name", "twitter:title", metadata.title);
  setMeta("name", "twitter:description", metadata.description);
  setMeta("name", "twitter:image", metadata.image);
  if (metadata.type === "profile") {
    Object.entries(profileProperties).forEach(([key, value]) => setMeta("property", key, value));
  }
}
