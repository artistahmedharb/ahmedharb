const structuredData = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  "url": "https://ahmedharb.com/ahmed-harb",
  "mainEntity": {
    "@type": "Person",
    "@id": "https://ahmedharb.com/#person",
    "name": "أحمد حرب",
    "alternateName": "Ahmed Harb",
    "jobTitle": "فنان ومغنٍ",
    "description": "أحمد حرب فنان فلسطيني يقدّم أغانيه ومقاطعه عبر قنواته الرسمية.",
    "url": "https://ahmedharb.com/ahmed-harb",
    "sameAs": [
      "https://profile.google/@ahmedharb_official",
      "https://www.tiktok.com/@ahmedharb_official",
      "https://www.youtube.com/@ahmedharbOfficialPage",
    ],
  },
};

export default function ArtistProfile() {
  return (
    <div className="site-shell channel-site profile-page">
      <script type="application/ld+json">{JSON.stringify(structuredData)}</script>

      <nav className="nav container" aria-label="التنقل الرئيسي">
        <a className="wordmark" href="/" aria-label="أحمد حرب — الصفحة الرئيسية">
          <span>AH</span> أحمد حرب
        </a>
        <div className="nav-links">
          <a href="/#new-clips">الأغاني</a>
          <a href="/#platforms">المنصات</a>
          <a href="/ahmed-harb" aria-current="page">عن أحمد</a>
        </div>
      </nav>

      <main className="profile-main container">
        <header className="profile-intro">
          <div className="profile-heading">
            <h1>من هو أحمد حرب؟</h1>
            <p className="profile-subtitle">فنان فلسطيني وأبرز أغانيه</p>
          </div>
          <div className="hero-mark hero-photo-wrap profile-photo">
            <img
              className="hero-photo"
              src="/images/ahmed-harb-hero-800.webp"
              srcSet="/images/ahmed-harb-hero-500.webp 500w, /images/ahmed-harb-hero-800.webp 800w"
              sizes="(max-width: 720px) 250px, 390px"
              width={800}
              height={1291}
              fetchPriority="high"
              loading="eager"
              decoding="async"
              alt="أحمد حرب"
            />
            <div className="hero-photo-shade" />
            <span dir="ltr">AHMED HARB</span>
          </div>
        </header>

        <article className="profile-article" aria-labelledby="profile-title">
          <h2 id="profile-title" className="profile-article-title">ملامح من هوية أحمد حرب الفنية</h2>
          <p>
            أحمد حرب فنان فلسطيني يقدّم أغانيه ومقاطعه عبر قنواته الرسمية. يصف موقعه الرسمي هويته بعبارة «صوت من فلسطين»، ويجمع حضوره الفني بين الأغنية العاطفية والأعمال التي تتصل بفلسطين.
          </p>
          <p>
            يظهر هذا التنوع في الإصدارات التي يعرّف بها جمهوره، من «شوق» و«قالت حبيبي» إلى «مكتوب على جبينك بطل» و«فلسطين بلادي». ويمكن للمهتمين التعرف إلى أعماله عبر <a href="https://profile.google/@ahmedharb_official" target="_blank" rel="noopener noreferrer">ملفه على Google</a>، حيث تُعرض حساباته الرسمية ومقاطع مختارة منها.
          </p>

          <section className="profile-article-section" aria-labelledby="profile-identity">
            <h2 id="profile-identity">أحمد حرب: فنان فلسطيني بصوت وهوية واضحتين</h2>
            <p>
              يقدّم أحمد حرب نفسه عبر <a href="/">موقعه الرسمي</a> بوصفه فنانًا، وتختصر عبارة «صوت من فلسطين» الاتجاه الذي يظهر في عدد من أعماله المنشورة. فالمحتوى لا يقتصر على موضوع واحد؛ إذ تتجاور الأغاني العاطفية مع أعمال تتناول الهوية الفلسطينية وقضاياها.
            </p>
            <p>
              وتظهر هذه الصلة في فيديو <a href="https://www.youtube.com/watch?v=kSyJH1yUung" target="_blank" rel="noopener noreferrer">«فلسطين بلادي»</a> المنشور على قناته الرسمية، كما يقدّم <a href="https://vt.tiktok.com/ZStYvN3Vs/" target="_blank" rel="noopener noreferrer">«مكتوب على جبينك بطل»</a> إهداءً للأسرى الفلسطينيين. تمنح هذه الأعمال صورة أقرب إلى اختيارات أحمد الفنية والموضوعات التي يشاركها مع جمهوره.
            </p>
          </section>

          <section className="profile-article-section" aria-labelledby="profile-songs">
            <h2 id="profile-songs">من «شوق» إلى الأغاني الفلسطينية</h2>
            <p>
              تتصدر «شوق» قائمة الإصدارات المعروضة حاليًا على <a href="/#latest">الموقع الرسمي</a>، وهي مثال على الجانب العاطفي من أعمال أحمد حرب. ويظهر في أرشيف الموقع إصدار «قالت حبيبي»، فيما يضم قسم الأغاني أيضًا «مكتوب على جبينك بطل».
            </p>
            <p>
              وعلى قناته في YouTube، ينشر أحمد حرب أعمالًا ومقاطع متنوعة، من بينها «فلسطين بلادي» و«الضمير العربي 2023 بصوت الموهبة أحمد حرب»، إلى جانب مقاطع غنائية أخرى. هذا التنوع يتيح للمستمع أن يتعرف إلى صوته من خلال أكثر من لون وموضوع، بدل أن يختصره في أغنية واحدة.
            </p>
          </section>

          <section className="profile-article-section" aria-labelledby="profile-follow">
            <h2 id="profile-follow">أين تتابع أحمد حرب وتستمع إلى أعماله؟</h2>
            <p>
              يمكن متابعة أحمد حرب عبر <a href="https://www.tiktok.com/@ahmedharb_official" target="_blank" rel="noopener noreferrer">حسابه الرسمي على TikTok</a> و<a href="https://www.youtube.com/@ahmedharbOfficialPage" target="_blank" rel="noopener noreferrer">قناته على YouTube</a>. كما يجمع <a href="/#platforms">قسم المنصات الرسمية</a> روابط الاستماع المعتمدة، ويعرض <a href="/#archive">أرشيف الموقع</a> الإصدارات السابقة.
            </p>
            <p>
              إذا كنت تتعرف إلى أحمد حرب للمرة الأولى، فابدأ بـ«شوق» ثم انتقل إلى «فلسطين بلادي» و«مكتوب على جبينك بطل». تعطي هذه الأعمال مدخلًا مباشرًا إلى جانبي هويته الفنية: إحساس الأغنية العاطفية، وارتباط صوته بالمحتوى الفلسطيني. وللاطلاع على جديده وروابطه المعتمدة، تابع حساباته الرسمية أو زر <a href="/">موقعه</a>.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
