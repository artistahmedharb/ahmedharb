import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { trackConversion } from "@/lib/analytics";
import { bookingWhatsapp } from "@/lib/official-links";

export function SiteHeader() {
  return (
    <header data-site-header>
      <nav className="nav container" aria-label="التنقل الرئيسي">
        <a className="wordmark" href="/" aria-label="أحمد حرب — الصفحة الرئيسية"><span>AH</span> أحمد حرب</a>
        <div className="nav-links">
          <a href="/ahmed-harb">عن أحمد</a>
          <a href="/#archive">الأرشيف</a>
          <a href="/#platforms">المنصات</a>
          <a className="nav-studio" href="/studio">الاستوديو المجاني <Sparkles size={14} aria-hidden="true" /></a>
        </div>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="footer container" data-site-footer>
      <a className="wordmark" href="/" aria-label="أحمد حرب — الصفحة الرئيسية"><span>AH</span> أحمد حرب</a>
      <div>
        <a href="/ahmed-harb">عن أحمد</a>
        <a href={bookingWhatsapp} target="_blank" rel="noopener noreferrer" onClick={() => trackConversion("whatsapp_click", { link_location: "footer" })}>WhatsApp للحجز والتعاون</a>
        <a href="/studio">استوديو مجاني</a>
      </div>
      <small>{`© ${year} أحمد حرب. الموقع الرسمي.`}</small>
    </footer>
  );
}

export function SiteLayout({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`site-shell channel-site ${className}`.trim()}>
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  );
}
