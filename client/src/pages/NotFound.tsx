import { AlertCircle, Home } from "lucide-react";
import { useEffect } from "react";
import { useLocation } from "wouter";
import { SiteLayout } from "@/components/SiteChrome";

// Hosting answers this path with HTTP 404 while still serving the app.
const NOT_FOUND_PATH = "/404";

// Render for unknown routes and for items the server confirmed missing (e.g. `/page/:id`).
// The redirect is irreversible: never render while loading, on other errors, or before auth resolves.
export default function NotFound() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    const robotTags = document.head.querySelectorAll('meta[name="robots"]');
    const robots = robotTags[0] ?? document.createElement("meta");
    robotTags.forEach((node, index) => { if (index > 0) node.remove(); });
    const previousRobots = robots.getAttribute("content");
    robots.setAttribute("name", "robots");
    robots.setAttribute("content", "noindex,nofollow");
    if (!robots.parentNode) document.head.appendChild(robots);
    const previousTitle = document.title;
    document.title = "الصفحة غير موجودة — أحمد حرب";

    // Full-page navigation: a client-side route change sends no request, so no 404 status.
    if (window.location.pathname.replace(/\/$/, "") !== NOT_FOUND_PATH) {
      window.location.replace(NOT_FOUND_PATH);
    }

    return () => {
      if (previousRobots === null) robots.remove();
      else robots.setAttribute("content", previousRobots);
      document.title = previousTitle;
    };
  }, []);

  const handleGoHome = () => {
    setLocation("/");
  };

  return (
    <SiteLayout>
      <main className="container not-found-main">
        <AlertCircle size={36} aria-hidden="true" />
        <p className="eyebrow" dir="ltr">404</p>
        <h1>الصفحة غير موجودة</h1>
        <p>قد يكون الرابط قد تغيّر أو لم تعد هذه الصفحة متاحة.</p>
        <button className="primary-cta" type="button" onClick={handleGoHome}>
          <Home size={18} aria-hidden="true" /> العودة إلى موقع أحمد حرب
        </button>
      </main>
    </SiteLayout>
  );
}
