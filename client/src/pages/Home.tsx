import { useState } from "react";
import { ArrowUpLeft, ExternalLink, Headphones, MessageCircle, Play, Sparkles } from "lucide-react";
import { trackConversion } from "@/lib/analytics";
import { artistIdentityLinks, collaborationEmail, featuredSong, officialAccountGroups, songs, withSiteTracking } from "@/lib/official-links";

const whatsapp = "https://wa.me/201000000000?text=" + encodeURIComponent("مرحبًا أحمد، أرغب في التواصل بخصوص حجز فني أو تعاون.");
const archive = [
  { no: "01", title: "قالت حبيبي", meta: "إصدار سابق · 2026", featured: false },
  { no: "02", title: "إصدار قادم", meta: "قريبًا", featured: false },
  { no: "03", title: "من الأرشيف", meta: "اختيار أحمد حرب", featured: false },
];

function VideoFacade() {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="video-facade" aria-label="فيديو فلسطين بلادي من قناة أحمد حرب">
      {loaded ? (
        <iframe src="https://www.youtube.com/embed/kSyJH1yUung?autoplay=1" title="فلسطين بلادي - الموهبة أحمد حرب" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
      ) : (
        <button className="video-placeholder" onClick={() => { trackConversion("video_start", { release: "palestine_biladi", platform: "youtube" }); setLoaded(true); }} aria-label="تشغيل فلسطين بلادي على YouTube">
          <img className="video-cover" src="/images/palestine-biladi-video.webp" width={800} height={450} loading="lazy" decoding="async" alt="" />
          <span className="play-disc"><Play fill="currentColor" size={22} /></span>
          <span className="video-note">شاهد على YouTube</span>
        </button>
      )}
      {!loaded && <span className="video-index" dir="ltr">AHMED HARB / YouTube</span>}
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

function SongLink({ item }: { item: typeof songs[number] }) {
  return (
    <a className="song-link" href={item.href} target="_blank" rel="noopener noreferrer" onClick={() => trackConversion("teaser_click", { release: item.title, platform: "tiktok" })}>
      {item.title}
    </a>
  );
}

export default function Home() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "MusicGroup", "@id": "https://ahmedharb.com/#artist", "name": "أحمد حرب", "url": "https://ahmedharb.com/", "genre": "Arabic pop", "sameAs": artistIdentityLinks },
      { "@type": "MusicRecording", "@id": `https://ahmedharb.com/#${featuredSong.id}`, "name": featuredSong.title, "url": featuredSong.href, "byArtist": { "@id": "https://ahmedharb.com/#artist" }, "inLanguage": "ar" },
    ],
  };

  return (
    <>
      <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      <main className="site-shell channel-site">
      <nav className="nav container" aria-label="التنقل الرئيسي">
        <a className="wordmark" href="/" aria-label="أحمد حرب الصفحة الرئيسية"><span>AH</span> أحمد حرب</a>
        <div className="nav-links"><a href="/ahmed-harb">عن أحمد</a><a href="#archive">الأرشيف</a><a href="#platforms">المنصات</a><a className="nav-studio" href="/studio">الاستوديو المجاني <Sparkles size={14} /></a></div>
      </nav>

      <section className="hero container">
        <div className="hero-copy">
          <p className="eyebrow">الفنان / الموقع الرسمي</p>
          <h1>أحمد<br /><em>حرب</em></h1>
          <p className="hero-artist-en" dir="ltr">AHMED HARB</p>
          <p className="hero-signature">صوت من فلسطين.</p>
          <p className="hero-lede">أغنياتي ومقاطعي، هنا.</p>
          <a className="primary-cta" href={featuredSong.href} target="_blank" rel="noopener noreferrer" onClick={() => trackConversion("listen_click", { release: featuredSong.id, link_location: "hero" })}><span>استمع الآن</span><ArrowUpLeft size={20} /></a>
          <a className="whatsapp-link" href={whatsapp} target="_blank" rel="noreferrer" onClick={() => trackConversion("whatsapp_click", { link_location: "hero" })}><MessageCircle size={17} /> للحجز والتعاون الفني</a>
        </div>
        <div className="hero-mark hero-photo-wrap">
          <img className="hero-photo" src="/images/ahmed-harb-hero-800.webp" srcSet="/images/ahmed-harb-hero-500.webp 500w, /images/ahmed-harb-hero-800.webp 800w" sizes="(max-width: 720px) 250px, 390px" width={800} height={1291} fetchPriority="high" loading="eager" decoding="async" alt="أحمد حرب — الفنان" />
          <div className="hero-photo-shade" /><span dir="ltr">AHMED HARB</span>
        </div>
      </section>

      <div className="channel-strip container">
        <span>صوت / إحساس / حكاية</span>
        <span dir="ltr">@ahmedharbOfficialPage</span>
        <a href="#latest">الأغنية الجديدة <ArrowUpLeft size={16} /></a>
      </div>

      <section id="latest" className="latest container">
        <div className="section-kicker"><span>01</span><span>الإصدار الأحدث</span></div>
        <div className="latest-grid">
          <div className="release-copy"><p className="eyebrow">أحمد حرب</p><h2 className="latest-song-title"><a href={featuredSong.href} target="_blank" rel="noopener noreferrer" onClick={() => trackConversion("listen_click", { release: featuredSong.id, link_location: "featured" })}>{featuredSong.title}</a></h2><p className="release-label">من أحدث الأغاني</p></div>
          <div className="video-block"><VideoFacade /><div className="video-caption"><h3>فلسطين بلادي</h3><p>من قناة أحمد حرب على YouTube</p></div></div>
        </div>
      </section>

      <section id="new-clips" className="teasers container">
        <div className="section-heading"><h2>الأغاني</h2></div>
        <div className="teaser-list">{songs.map(item => <SongLink key={item.id} item={item} />)}</div>
      </section>

      <section id="archive" className="archive container">
        <div className="section-heading"><div><p className="eyebrow">كل ما صدر</p><h2>الأرشيف</h2></div><span className="archive-count">03 إصدارات</span></div>
        <div className="track-list">{archive.map(item => <TrackCard key={item.no} item={item} />)}</div>
      </section>

      <section id="platforms" className="platforms container">
        <div className="section-heading"><div><p className="eyebrow">استمع وتابع جديدي</p><h2>الحسابات والمنصات الرسمية</h2></div><Headphones size={28} /></div>
        {officialAccountGroups.map(group => (
          <section key={group.id} className="platform-group" aria-labelledby={`platform-group-${group.id}`}>
            <h3 id={`platform-group-${group.id}`}>{group.title}</h3>
            <div className="platform-list">
              {group.accounts.map(account => account.href ? (
                <a key={account.name} href={withSiteTracking(account.href)} target="_blank" rel="noopener noreferrer" className="platform-row" onClick={() => trackConversion("platform_click", { platform: account.name, release: featuredSong.id })}>
                  <span dir="ltr">{account.name}</span>
                  <span><bdi>{account.label}</bdi><ExternalLink size={15} aria-hidden="true" /></span>
                </a>
              ) : (
                <div key={account.name} className="platform-row platform-handle">
                  <span dir="ltr">{account.name}</span>
                  <span><bdi>{account.handle}</bdi><small>{account.label}</small></span>
                </div>
              ))}
            </div>
          </section>
        ))}
        <p className="platform-contact">للتعاون وطلبات الأغاني: <a href={`mailto:${collaborationEmail}`}><bdi>{collaborationEmail}</bdi></a></p>
      </section>

      <footer className="footer container"><a className="wordmark" href="/"> <span>AH</span> أحمد حرب</a><div><a href="/ahmed-harb">عن أحمد</a><a href={whatsapp} target="_blank" rel="noreferrer" onClick={() => trackConversion("whatsapp_click", { link_location: "footer" })}>WhatsApp للحجز والتعاون</a><a href="/studio">استوديو مجاني</a></div><small>© 2026 أحمد حرب. الموقع الرسمي.</small></footer>
      </main>
    </>
  );
}
