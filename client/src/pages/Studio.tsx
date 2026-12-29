import { Mail, MessageCircle, Mic2, Sparkles } from "lucide-react";
import { SiteLayout } from "@/components/SiteChrome";
import { trackConversion } from "@/lib/analytics";
import { collaborationEmail, studioWhatsapp } from "@/lib/official-links";

const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": "https://ahmedharb.com/studio#webpage",
  "url": "https://ahmedharb.com/studio",
  "name": "الاستوديو المجاني — أحمد حرب",
  "description": "تواصل مع أحمد حرب لمعرفة تفاصيل الاستوديو المجاني عبر WhatsApp أو البريد الإلكتروني.",
  "inLanguage": "ar",
  "about": { "@type": "MusicGroup", "@id": "https://ahmedharb.com/#artist", "name": "أحمد حرب", "url": "https://ahmedharb.com/" },
};

export default function Studio() {
  return (
    <SiteLayout className="studio-page">
      <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      <main>
        <section className="studio-hero container">
          <p className="eyebrow"><Sparkles size={14} aria-hidden="true" /> الاستوديو المجاني</p>
          <h1>صوتك يستحق<br /><em>مساحة.</em></h1>
          <p>مهتم بالاستوديو المجاني؟ تواصل معي لمعرفة التفاصيل.</p>
          <div className="studio-actions">
            <a className="primary-cta" href={studioWhatsapp} target="_blank" rel="noopener noreferrer" onClick={() => { trackConversion("studio_interest", { capture_method: "whatsapp", link_location: "studio" }); trackConversion("whatsapp_click", { link_location: "studio" }); }}><span>اسألني على WhatsApp</span><MessageCircle size={18} aria-hidden="true" /></a>
            <a className="text-link" href={`mailto:${collaborationEmail}?subject=${encodeURIComponent("استفسار عن الاستوديو المجاني")}`} onClick={() => trackConversion("studio_interest", { capture_method: "email", link_location: "studio" })}><Mail size={18} aria-hidden="true" /> تواصل عبر البريد</a>
          </div>
          <p className="form-note">لا يُسجّل هذا الموقع بياناتك أو يرسل طلبًا تلقائيًا؛ أكمل رسالتك في تطبيق التواصل الذي تختاره.</p>
        </section>
        <section className="studio-note container" aria-labelledby="studio-note-title">
          <div className="studio-icon"><Mic2 size={28} aria-hidden="true" /></div>
          <div><p className="eyebrow">للمهتمين بالغناء والتسجيل</p><h2 id="studio-note-title">لنحكِ عن صوتك.</h2><p>عرّفني بفكرتك وما تحتاجه في رسالتك، واستفسر عن التفاصيل قبل أي خطوة.</p></div>
        </section>
      </main>
    </SiteLayout>
  );
}
