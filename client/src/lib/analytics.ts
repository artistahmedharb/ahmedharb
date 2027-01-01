export type ConversionEvent =
  | "whatsapp_click"
  | "studio_interest"
  | "listen_click"
  | "platform_click"
  | "video_start"
  | "teaser_click";

type EventParams = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Sends a browser-safe event to both GTM dataLayer and an optional GA4 gtag setup.
 * No provider ID or secret is embedded here; the destination is configured separately.
 */
export function trackConversion(name: ConversionEvent, params: EventParams = {}) {
  if (typeof window === "undefined") return;

  const payload = {
    event: name,
    conversion_name: name,
    page_path: window.location.pathname,
    ...params,
  };

  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push(payload);
  window.gtag?.("event", name, {
    conversion_name: name,
    page_path: window.location.pathname,
    ...params,
    page_location: window.location.origin + window.location.pathname,
    page_referrer: "",
  });
}
