import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import React from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";

const projectRoot = path.resolve(import.meta.dirname, "..");
const outputDir = path.join(projectRoot, "dist", "public");
const htmlPath = path.join(outputDir, "index.html");
const metadataKeys = new Set([
  "description",
  "robots",
  "og:type",
  "og:locale",
  "og:site_name",
  "og:title",
  "og:description",
  "og:url",
  "og:image",
  "twitter:card",
  "twitter:title",
  "twitter:description",
  "twitter:image",
  "profile:first_name",
  "profile:last_name",
  "profile:username",
]);

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function readAttribute(tag, attribute) {
  return tag.match(new RegExp(`\\b${attribute}\\s*=\\s*(["'])(.*?)\\1`, "i"))?.[2] ?? "";
}

function renderHead(html, metadata, profileProperties) {
  const title = `<title>${escapeHtml(metadata.title)}</title>`;
  if (/<title\b[^>]*>[\s\S]*?<\/title>/i.test(html)) {
    html = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, title);
  } else {
    html = html.replace(/<\/head>/i, `${title}\n  </head>`);
  }

  html = html.replace(/<meta\b[^>]*>/gi, (tag) => {
    const name = readAttribute(tag, "name");
    const property = readAttribute(tag, "property");
    return metadataKeys.has(name) || metadataKeys.has(property) ? "" : tag;
  });
  html = html.replace(/<link\b[^>]*>/gi, (tag) => readAttribute(tag, "rel").toLowerCase() === "canonical" ? "" : tag);

  const meta = (attribute, key, value) => `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`;
  const pageHead = [
    `<link rel="canonical" href="${escapeHtml(metadata.canonical)}" />`,
    meta("name", "description", metadata.description),
    meta("name", "robots", "index,follow"),
    meta("property", "og:type", metadata.type ?? "website"),
    meta("property", "og:locale", "ar_AR"),
    meta("property", "og:site_name", "أحمد حرب"),
    meta("property", "og:title", metadata.title),
    meta("property", "og:description", metadata.description),
    meta("property", "og:url", metadata.canonical),
    meta("property", "og:image", metadata.image),
    meta("name", "twitter:card", metadata.card ?? "summary_large_image"),
    meta("name", "twitter:title", metadata.title),
    meta("name", "twitter:description", metadata.description),
    meta("name", "twitter:image", metadata.image),
    ...(metadata.type === "profile"
      ? Object.entries(profileProperties).map(([key, value]) => meta("property", key, value))
      : []),
  ].join("\n    ");
  return html.replace(/<\/head>/i, `  ${pageHead}\n  </head>`);
}

function withRenderedPage(template, component, metadata, profileProperties) {
  const root = `<div id="root">${renderToString(React.createElement(component))}</div>`;
  if (!/<div\s+id="root"><\/div>/.test(template)) {
    throw new Error('Expected the built HTML to contain an empty <div id="root"></div> mount point.');
  }
  return renderHead(template.replace(/<div\s+id="root"><\/div>/, root), metadata, profileProperties);
}

export async function prerender() {
  const template = await fs.readFile(htmlPath, "utf8");
  const vite = await createServer({
    configFile: path.join(projectRoot, "vite.config.ts"),
    mode: "production",
    appType: "custom",
    server: { middlewareMode: true },
    logLevel: "warn",
  });

  try {
    const [{ default: Home }, { default: Studio }, { default: ArtistProfile }, metadataModule] = await Promise.all([
      vite.ssrLoadModule("/src/pages/Home.tsx"),
      vite.ssrLoadModule("/src/pages/Studio.tsx"),
      vite.ssrLoadModule("/src/pages/ArtistProfile.tsx"),
      vite.ssrLoadModule("/src/lib/page-metadata.ts"),
    ]);
    const metadata = metadataModule.pageMetadata;
    const properties = metadataModule.profileProperties;

    await fs.writeFile(htmlPath, withRenderedPage(template, Home, metadata["/"], properties), "utf8");
    await fs.writeFile(path.join(outputDir, "studio.html"), withRenderedPage(template, Studio, metadata["/studio"], properties), "utf8");
    await fs.writeFile(path.join(outputDir, "ahmed-harb.html"), withRenderedPage(template, ArtistProfile, metadata["/ahmed-harb"], properties), "utf8");
  } finally {
    await vite.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  prerender().catch((error) => {
    console.error("Static prerender failed:", error);
    process.exitCode = 1;
  });
}
