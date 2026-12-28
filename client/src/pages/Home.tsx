import { useState } from "react";
import { ArrowUpLeft, ExternalLink, Headphones, MessageCircle, Play, Sparkles } from "lucide-react";
import { trackConversion } from "@/lib/analytics";

const whatsapp = "https://wa.me/201000000000?text=" + encodeURIComponent("مرحبًا أحمد، أرغب في التواصل بخصوص حجز فني أو تعاون.");
const platforms = [
  { name: "YouTube", label: "شاهد الفيديو", href: "https://www.youtube.com/" },
  { name: "Spotify", label: "استمع على Spotify", href: "https://open.spotify.com/" },
  { name: "Anghami", label: "استمع على أنغامي", href: "https://www.anghami.com/" },
];
const archive = [
  { no: "01", title: "قالت حبيبي", meta: "الأغنية الجديدة · 2026", featured: true },
  { no: "02", title: "إصدار قادم", meta: "قريبًا", featured: false },
  { no: "03", title: "من الأرشيف", meta: "اختيار أحمد حرب", featured: false },
];
const teaserClips = [
  { no: "01", title: "الأغنية الأولى", href: "https://vt.tiktok.com/ZS9m6bBrUyKFE-bGrlX/" },
  { no: "02", title: "الأغنية الثانية", href: "https://vt.tiktok.com/ZS9m6bxR6Usr7-nLTbj/" },
  { no: "03", title: "الأغنية الثالثة", href: "https://vt.tiktok.com/ZS9m6bH4jjRgp-bfZt2/" },
  { no: "04", title: "شوق", href: "https://vt.tiktok.com/ZStY7qjTw/" },
  { no: "05", title: "مكتوب على جبينك بطل (Remix)", href: "https://vt.tiktok.com/ZStYvN3Vs/" },
];

function VideoFacade() {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="video-facade" aria-label="مشغل قالت حبيبي">
      {loaded ? (
        <iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1" title="قالت حبيبي — أحمد حرب" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
      ) : (
        <button className="video-placeholder" onClick={() => { trackConversion("video_start", { release: "qalat_habibi" }); setLoaded(true); }} aria-label="تشغيل الفيديو">
          <span className="play-disc"><Play fill="currentColor" size={22} /></span>
          <span className="video-note">شغّل الفيديو عند استعدادك</span>
        </button>
      )}
      <span className="video-index">AH / 01</span>
    </div>
  );
}

function TrackCard({ item }: { item: typeof archive[number] }) {
  return (
    <article className={item.featured ? "track-card featured" : "track-card"}>
      <span className="track-no">{item.no}</span>
      <div><h3>{item.title}</h3><p>{item.meta}</p></div>
      <span className="track-arrow">{item.featured ? <Headphones size={18} /> : <ArrowUpLeft size={18} />}</span>
    </article>
  );
}

function TeaserCard({ item }: { item: typeof teaserClips[number] }) {
  return (
    <a className="teaser-card" href={item.href} target="_blank" rel="noreferrer" onClick={() => trackConversion("teaser_click", { release: item.title, platform: "tiktok" })}>
      <span className="track-no">{item.no}</span>
      <div><h3>{item.title}</h3><p>مقطع تشويقي · الإصدار الكامل قريبًا</p></div>
      <span className="track-arrow"><ExternalLink size={17} /></span>
    </a>
  );
}

export default function Home() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "MusicGroup", "@id": "https://ahmedharb.com/#artist", "name": "أحمد حرب", "url": "https://ahmedharb.com/", "genre": "Arabic pop", "sameAs": platforms.map((platform) => platform.href) },
      { "@type": "MusicRecording", "@id": "https://ahmedharb.com/#qalat-habibi", "name": "قالت حبيبي", "byArtist": { "@id": "https://ahmedharb.com/#artist" }, "datePublished": "2026", "inLanguage": "ar" },
    ],
  };

  return (
    <>
      <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      <main className="site-shell">
      <nav className="nav container">
        <a className="wordmark" href="/" aria-label="أحمد حرب الصفحة الرئيسية"><span>AH</span> أحمد حرب</a>
        <div className="nav-links"><a href="#archive">الأرشيف</a><a href="#platforms">المنصات</a><a className="nav-studio" href="/studio">الاستوديو المجاني <Sparkles size={14} /></a></div>
      </nav>

      <section className="hero container">
        <div className="hero-copy">
          <p className="eyebrow">الموقع الرسمي / الفنان</p>
          <h1>الصوت الذي<br /><em>يبقى</em> معك.</h1>
          <p className="hero-lede">أحمد حرب. أغنيات تخرج من القلب وتصل بلا وسيط.</p>
          <a className="primary-cta" href="#latest" onClick={() => trackConversion("listen_click", { release: "qalat_habibi", link_location: "hero" })}><span>استمع الآن</span><ArrowUpLeft size={20} /></a>
          <a className="whatsapp-link" href={whatsapp} target="_blank" rel="noreferrer" onClick={() => trackConversion("whatsapp_click", { link_location: "hero" })}><MessageCircle size={17} /> للحجز والتعاون الفني</a>
        </div>
        <div className="hero-mark hero-photo-wrap">
          <img className="hero-photo" src="/images/ahmed-harb-hero-800.webp" srcSet="/images/ahmed-harb-hero-500.webp 500w, /images/ahmed-harb-hero-800.webp 800w" sizes="(max-width: 720px) 250px, 390px" width={800} height={1291} fetchPriority="high" loading="eager" decoding="async" alt="أحمد حرب — الفنان" />
          <div className="hero-photo-shade" /><div className="orbit orbit-one" /><div className="orbit orbit-two" /><span>صوت / إحساس / حكاية</span>
        </div>
      </section>

      <section id="latest" className="latest container">
        <div className="section-kicker"><span>01</span><span>الإصدار الأحدث</span></div>
        <div className="latest-grid">
          <div className="release-copy"><p className="eyebrow">Single · 2026</p><h2>قالت<br /><em>حبيبي</em></h2><p>أغنية عن تلك الكلمة التي تغيّر شكل اليوم كله. اسمعها الآن على منصتك المفضلة.</p><a className="text-link" href="#platforms">كل المنصات <ArrowUpLeft size={17} /></a></div>
          <VideoFacade />
        </div>
      </section>

      <section id="new-clips" className="teasers container">
        <div className="section-heading"><div><p className="eyebrow">قبل الإصدار الكامل</p><h2>مقاطع جديدة</h2></div><span className="archive-count">05 مقاطع</span></div>
        <div className="teaser-list">{teaserClips.map(item => <TeaserCard key={item.no} item={item} />)}</div>
      </section>

      <section id="archive" className="archive container">
        <div className="section-heading"><div><p className="eyebrow">كل ما صدر</p><h2>الأرشيف</h2></div><span className="archive-count">03 إصدارات</span></div>
        <div className="track-list">{archive.map(item => <TrackCard key={item.no} item={item} />)}</div>
      </section>

      <section id="platforms" className="platforms container">
        <div className="section-heading"><div><p className="eyebrow">استمع رسميًا</p><h2>المنصات</h2></div><Headphones size={28} /></div>
        <div className="platform-list">{platforms.map(platform => <a key={platform.name} href={`${platform.href}?utm_source=ahmedharb&utm_medium=official_site&utm_campaign=qalat_habibi`} target="_blank" rel="noreferrer" className="platform-row" onClick={() => trackConversion("platform_click", { platform: platform.name, release: "qalat_habibi" })}><span>{platform.name}</span><span>{platform.label} <ExternalLink size={15} /></span></a>)}</div>
      </section>

      <footer className="footer container"><a className="wordmark" href="/"> <span>AH</span> أحمد حرب</a><div><a href={whatsapp} target="_blank" rel="noreferrer" onClick={() => trackConversion("whatsapp_click", { link_location: "footer" })}>WhatsApp للحجز والتعاون</a><a href="/studio">استوديو مجاني</a></div><small>© 2026 أحمد حرب. الموقع الرسمي.</small></footer>
      </main>
    </>
  );
}
