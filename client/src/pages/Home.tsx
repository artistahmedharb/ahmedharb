import { useState } from "react";
import { ArrowUpLeft, ExternalLink, Headphones, MessageCircle, Play } from "lucide-react";
import { trackConversion } from "@/lib/analytics";
import { SiteLayout } from "@/components/SiteChrome";
import { artistIdentityLinks, bookingWhatsapp, collaborationEmail, featuredSong, musicPlatforms, officialAccountGroups, songs, withSiteTracking, type Release } from "@/lib/official-links";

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

function PlatformLinks({ release }: { release: Release }) {
  return (
    <div className="release-platforms" aria-label={`روابط ${release.title}`}>
      {release.links.map(link => {
        const platform = musicPlatforms[link.platform];
        const detail = link.kind === "artist" ? "صفحة الفنان" : link.kind === "clip" ? "مقطع الأغنية" : "الأغنية";
        const label = `${release.title} — ${detail} على ${platform.label}`;
        return (
          <a key={link.platform} className={`release-platform release-platform--${link.kind}`} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} onClick={() => trackConversion("listen_click", { release: release.id, platform: link.platform, link_type: link.kind })}>
            <img src={platform.icon} alt="" width={20} height={20} loading="lazy" decoding="async" />
            <span dir={link.platform === "anghami" ? "rtl" : "ltr"}>{platform.label}</span>
            {link.kind === "artist" && <span className="platform-fallback">الفنان</span>}
            {link.kind === "clip" && <span className="platform-clip">مقطع</span>}
          </a>
        );
      })}
    </div>
  );
}

function ReleaseCard({ release, index }: { release: Release; index: number }) {
  const featured = index === 0;
  return (
    <article className={`release-card${featured ? " release-card--featured" : ""}`} aria-labelledby={`release-${release.id}`}>
      {release.cover && <div className="release-cover"><img src={release.cover} alt={`غلاف ${release.title}`} width={640} height={640} loading="lazy" decoding="async" /></div>}
      <div className="release-card-body">
        <div className="release-meta"><span>{release.displayLabel}</span><span className="release-index" dir="ltr">0{index + 1}</span></div>
        <h3 id={`release-${release.id}`}><a href={release.href} target="_blank" rel="noopener noreferrer" onClick={() => trackConversion("listen_click", { release: release.id, link_location: "release_title" })}>{release.title}</a></h3>
        {featured && <p className="release-artist">أحمد حرب <span>×</span> ميس شلش</p>}
        <p className="release-links-label">استمع أو شاهد</p>
        <PlatformLinks release={release} />
      </div>
    </article>
  );
}

export default function Home() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "MusicGroup", "@id": "https://ahmedharb.com/#artist", "name": "أحمد حرب", "url": "https://ahmedharb.com/", "genre": "Arabic pop", "sameAs": artistIdentityLinks },
      ...songs.map(song => ({
        "@type": "MusicRecording", "@id": `https://ahmedharb.com/#${song.id}`, "name": song.title,
        "url": song.href, "byArtist": { "@id": "https://ahmedharb.com/#artist" }, "inLanguage": "ar",
        ...(song.releaseDate ? { "datePublished": song.releaseDate } : {}),
      })),
    ],
  };

  return (
    <SiteLayout>
      <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      <main>
      <section className="hero container">
        <div className="hero-copy">
          <p className="eyebrow">الفنان / الموقع الرسمي</p>
          <h1>أحمد<br /><em>حرب</em></h1>
          <p className="hero-artist-en" dir="ltr">AHMED HARB</p>
          <p className="hero-signature">صوت من فلسطين.</p>
          <p className="hero-lede">أغنياتي ومقاطعي، هنا.</p>
          <a className="primary-cta" href={featuredSong.href} target="_blank" rel="noopener noreferrer" onClick={() => trackConversion("listen_click", { release: featuredSong.id, link_location: "hero" })}><span>استمع الآن</span><ArrowUpLeft size={20} /></a>
          <a className="whatsapp-link" href={bookingWhatsapp} target="_blank" rel="noopener noreferrer" onClick={() => trackConversion("whatsapp_click", { link_location: "hero" })}><MessageCircle size={17} /> للحجز والتعاون الفني</a>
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

      <section id="latest" className="latest releases container" aria-labelledby="releases-title">
        <div className="section-kicker"><span>01</span><span>الموسيقى / إصدارات مختارة</span></div>
        <div className="release-heading"><div><p className="eyebrow">أحمد حرب</p><h2 id="releases-title">أحدث الأغاني</h2></div><p>صوت، حكاية، وأغنيات أشاركها معكم.</p></div>
        <p className="release-key">الأزرار المعلّمة «الفنان» تفتح الحساب الرسمي عند عدم توفر رابط مباشر للأغنية.</p>
        <div id="new-clips" className="release-list">
          {songs.map((song, index) => <ReleaseCard key={song.id} release={song} index={index} />)}
        </div>
      </section>

      <section className="featured-video container" aria-labelledby="video-section-title">
        <div className="featured-video-copy"><p className="eyebrow">من القناة الرسمية</p><h2 id="video-section-title">فلسطين بلادي</h2><p>شاهد الفيديو على YouTube</p></div>
        <div className="video-block"><VideoFacade /><div className="video-caption"><h3>فلسطين بلادي</h3><p>من قناة أحمد حرب على YouTube</p></div></div>
      </section>

      <section id="archive" className="archive container">
        <div className="section-heading"><div><p className="eyebrow">من أعمالي</p><h2>الأرشيف</h2></div></div>
        <div className="track-list"><article className="track-card archive-entry"><h3>قالت حبيبي</h3></article></div>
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

      </main>
    </SiteLayout>
  );
}
