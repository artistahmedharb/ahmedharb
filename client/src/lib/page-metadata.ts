export type PageMetadata = {
  path: "/" | "/studio";
  canonical: string;
  title: string;
  description: string;
  image: string;
};

const socialImage = "https://ahmedharb.com/images/ahmed-harb-hero-800.webp";

export const pageMetadata: Record<PageMetadata["path"], PageMetadata> = {
  "/": {
    path: "/",
    canonical: "https://ahmedharb.com/",
    title: "أحمد حرب — الموقع الرسمي",
    description: "الموقع الرسمي للفنان أحمد حرب — أغنية شوق، أغانيه، الأرشيف، والمنصات الرسمية.",
    image: socialImage,
  },
  "/studio": {
    path: "/studio",
    canonical: "https://ahmedharb.com/studio",
    title: "الاستوديو المجاني — أحمد حرب",
    description: "جرّب الاستوديو المجاني من أحمد حرب. اترك بريدك الإلكتروني أو رقم WhatsApp لمعرفة التفاصيل عند فتح التسجيل.",
    image: socialImage,
  },
};

export function getPageMetadata(pathname: string): PageMetadata | null {
  const path = pathname.split(/[?#]/, 1)[0].replace(/\/$/, "") || "/";
  return path === "/" || path === "/studio" ? pageMetadata[path] : null;
}

export function applyPageMetadata(pathname: string): void {
  if (typeof document === "undefined") return;

  const metadata = getPageMetadata(pathname);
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
  setMeta("property", "og:type", "website");
  setMeta("property", "og:locale", "ar_AR");
  setMeta("property", "og:title", metadata.title);
  setMeta("property", "og:description", metadata.description);
  setMeta("property", "og:url", metadata.canonical);
  setMeta("property", "og:image", metadata.image);
  setMeta("name", "twitter:card", "summary_large_image");
  setMeta("name", "twitter:title", metadata.title);
  setMeta("name", "twitter:description", metadata.description);
  setMeta("name", "twitter:image", metadata.image);
}
