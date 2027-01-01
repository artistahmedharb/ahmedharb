(() => {
  "use strict";
  const measurementId = "G-Q381ZJZF7E";
  const consentKey = "ahmedharb.analytics-consent.v1";
  const disabledKey = `ga-disable-${measurementId}`;
  if (!["ahmedharb.com", "www.ahmedharb.com"].includes(window.location.hostname)) return;
  if (document.getElementById("analytics-consent-panel")) return;

  let initialized = false;
  let choice = null;
  try { choice = localStorage.getItem(consentKey); } catch { /* In-memory choice remains usable. */ }
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  const deniedAds = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };

  function grant() {
    window[disabledKey] = false;
    window.gtag = gtag;
    if (!initialized) {
      initialized = true;
      gtag("consent", "default", { ...deniedAds, analytics_storage: "denied" });
      gtag("consent", "update", { ...deniedAds, analytics_storage: "granted" });
      gtag("js", new Date());
      gtag("config", measurementId, {
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        page_location: window.location.origin + window.location.pathname,
        page_referrer: "",
      });
      const script = document.createElement("script");
      script.id = "ahmedharb-ga4-tag";
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
      document.head.appendChild(script);
    } else {
      gtag("consent", "update", { ...deniedAds, analytics_storage: "granted" });
    }
  }

  function deny() {
    window[disabledKey] = true;
    if (initialized) gtag("consent", "update", { ...deniedAds, analytics_storage: "denied" });
    window.gtag = undefined;
    for (const cookie of document.cookie.split(";")) {
      const name = cookie.split("=")[0].trim();
      if (!/^_ga(?:_|$)/.test(name)) continue;
      for (const domain of ["", `; domain=${window.location.hostname}`, "; domain=.ahmedharb.com"]) {
        document.cookie = `${name}=; Max-Age=0; path=/${domain}; SameSite=Lax; Secure`;
      }
    }
  }

  const styles = document.createElement("style");
  styles.textContent = `
    #analytics-consent-panel { position:fixed; inset:auto 12px 64px 12px; max-width:460px; margin-inline-start:auto; z-index:9999; background:#181b15; color:#f5f4eb; border:1px solid #bdc8a0; border-radius:8px; padding:16px; box-sizing:border-box; font:14px/1.7 system-ui; }
    #analytics-consent-panel[hidden] { display:none; }
    #analytics-consent-panel h2 { font:600 17px/1.6 system-ui; margin:0 0 8px; }
    #analytics-consent-panel p { margin:0 0 12px; }
    #analytics-consent-panel .consent-actions { display:flex; gap:8px; flex-wrap:wrap; }
    #analytics-consent-panel button, #analytics-privacy-control { min-height:44px; padding:8px 14px; border:1px solid #bdc8a0; border-radius:4px; color:#f5f4eb; background:#23291e; font:14px system-ui; cursor:pointer; }
    #analytics-consent-panel button:focus-visible, #analytics-privacy-control:focus-visible { outline:3px solid #e8cf9e; outline-offset:3px; }
    #analytics-privacy-control { position:fixed; bottom:12px; right:12px; z-index:9998; }
  `;
  document.head.appendChild(styles);
  const panel = document.createElement("section");
  panel.id = "analytics-consent-panel";
  panel.dir = "rtl";
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-labelledby", "analytics-consent-title");
  const title = document.createElement("h2");
  title.id = "analytics-consent-title";
  title.textContent = "خصوصيتك واختيارك";
  const text = document.createElement("p");
  text.textContent = "بموافقتك نستخدم ملفات تعريف ارتباط Google Analytics لقياس الزيارات ونقرات الاستماع والتواصل، وتُرسل بيانات الاستخدام إلى Google. لا نفعّل أغراض الإعلان. يمكنك الرفض دون التأثير على الموقع، أو تغيير قرارك من زر الخصوصية.";
  const actions = document.createElement("div");
  actions.className = "consent-actions";
  const accept = document.createElement("button");
  accept.type = "button";
  accept.textContent = "أوافق على القياس";
  const reject = document.createElement("button");
  reject.type = "button";
  reject.textContent = "أرفض القياس";
  const settings = document.createElement("button");
  settings.id = "analytics-privacy-control";
  settings.type = "button";
  settings.textContent = "الخصوصية";
  settings.setAttribute("aria-controls", panel.id);

  function select(value) {
    choice = value;
    try { localStorage.setItem(consentKey, value); } catch { /* No storage permission required to decline. */ }
    if (value === "granted") grant(); else deny();
    panel.hidden = true;
    settings.setAttribute("aria-expanded", "false");
    settings.focus();
  }
  accept.addEventListener("click", () => select("granted"));
  reject.addEventListener("click", () => select("denied"));
  settings.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    settings.setAttribute("aria-expanded", String(!panel.hidden));
    if (!panel.hidden) reject.focus();
  });
  actions.append(accept, reject);
  panel.append(title, text, actions);
  panel.hidden = choice === "granted" || choice === "denied";
  settings.setAttribute("aria-expanded", String(!panel.hidden));
  document.body.append(panel, settings);
  if (choice === "granted") grant();
  else if (choice === "denied") deny();
})();
