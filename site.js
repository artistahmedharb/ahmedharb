(function () {
  "use strict";

  // 1. Footer year
  var yearEl = document.getElementById("currentYear");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // 2. Mobile menu toggle
  var menuBtn = document.getElementById("menuBtn");
  var navLinks = document.getElementById("navLinks");
  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", function () {
      var open = navLinks.classList.toggle("active");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });

    navLinks.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        navLinks.classList.remove("active");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // 3. YouTube Click-to-Play Facade (0 KB YouTube JS until user taps play)
  document.querySelectorAll(".yt-facade[data-yt-id]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-yt-id");
      var title = btn.getAttribute("data-yt-title") || "Ahmed Harb Video";
      if (!id) return;

      var iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?autoplay=1&rel=0";
      iframe.title = title;
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.allowFullscreen = true;

      btn.innerHTML = "";
      btn.appendChild(iframe);
      btn.style.cursor = "default";

      if (typeof window.gtag === "function") {
        window.gtag("event", "video_play", {
          video_id: id,
          video_title: title,
          page_path: location.pathname
        });
      }
    }, { once: true });
  });

  // 4. Gallery Lightbox
  var lightbox = document.getElementById("lightbox");
  var lightboxImg = document.getElementById("lightboxImage");
  var lightboxClose = document.getElementById("lightboxClose");

  if (lightbox && lightboxImg) {
    document.querySelectorAll(".gallery-item img").forEach(function (img) {
      img.addEventListener("click", function () {
        lightboxImg.src = img.currentSrc || img.src;
        lightboxImg.alt = img.alt;
        lightbox.classList.add("active");
        document.body.classList.add("no-scroll");
      });
    });

    var closeBox = function () {
      lightbox.classList.remove("active");
      document.body.classList.remove("no-scroll");
      lightboxImg.src = "";
    };

    if (lightboxClose) lightboxClose.addEventListener("click", closeBox);
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) closeBox();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeBox();
    });
  }

  // 5. GA4 Outbound & Key Conversion Click Tracking across all pages
  document.addEventListener("click", function (e) {
    var link = e.target.closest("a[href]");
    if (!link || typeof window.gtag !== "function") return;

    var href = link.getAttribute("href") || "";
    var low = href.toLowerCase();

    if (low.indexOf("wa.me") !== -1 || low.indexOf("whatsapp.com") !== -1) {
      window.gtag("event", "contact_click", {
        method: "whatsapp",
        page_path: location.pathname
      });
    } else if (low.indexOf("mailto:") === 0) {
      window.gtag("event", "contact_click", {
        method: "email",
        page_path: location.pathname
      });
    } else if (low.indexOf("spotify.com") !== -1) {
      window.gtag("event", "music_platform_click", {
        platform: "spotify",
        link_url: href,
        page_path: location.pathname
      });
    } else if (low.indexOf("music.apple.com") !== -1) {
      window.gtag("event", "music_platform_click", {
        platform: "apple_music",
        link_url: href,
        page_path: location.pathname
      });
    } else if (low.indexOf("soundcloud.com") !== -1) {
      window.gtag("event", "music_platform_click", {
        platform: "soundcloud",
        link_url: href,
        page_path: location.pathname
      });
    } else if (low.indexOf("youtube.com") !== -1 || low.indexOf("youtu.be") !== -1) {
      window.gtag("event", "music_platform_click", {
        platform: "youtube",
        link_url: href,
        page_path: location.pathname
      });
    } else if (
      low.indexOf("instagram.com") !== -1 ||
      low.indexOf("tiktok.com") !== -1 ||
      low.indexOf("facebook.com") !== -1 ||
      low.indexOf("x.com") !== -1 ||
      low.indexOf("snapchat.com") !== -1 ||
      low.indexOf("t.me/") !== -1 ||
      low.indexOf("linkedin.com") !== -1 ||
      low.indexOf("linktr.ee") !== -1 ||
      low.indexOf("linkbio.co") !== -1
    ) {
      window.gtag("event", "social_click", {
        link_url: href,
        page_path: location.pathname
      });
    }
  });
})();
