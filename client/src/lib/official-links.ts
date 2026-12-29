export type OfficialAccount = {
  name: string;
  label: string;
  href?: string;
  handle?: string;
  identity?: boolean;
};

export const featuredSong = {
  id: "shouq",
  title: "شوق",
  href: "https://vt.tiktok.com/ZStMJWLf2/",
};

export const songs = [
  featuredSong,
  { id: "maktoub", title: "مكتوب على جبينك بطل", href: "https://vt.tiktok.com/ZStMeD5YJ/" },
];

export const collaborationEmail = "Ahmedharb44tiktok@gmail.com";
export const whatsappBase = "https://wa.me/905055500336";
export const bookingWhatsapp = `${whatsappBase}?text=${encodeURIComponent("مرحبًا أحمد، أرغب في التواصل بخصوص حجز فني أو تعاون.")}`;
export const studioWhatsapp = `${whatsappBase}?text=${encodeURIComponent("مرحبًا أحمد، أرغب في معرفة تفاصيل الاستوديو المجاني.")}`;

export const officialAccountGroups: { id: string; title: string; accounts: OfficialAccount[] }[] = [
  {
    id: "music",
    title: "الموسيقى والاستماع",
    accounts: [
      { name: "Spotify", label: "استمع على Spotify", href: "https://open.spotify.com/artist/7scJ4mmIBkhb2cbKcpVxyZ", identity: true },
      { name: "Apple Music", label: "استمع على Apple Music", href: "https://music.apple.com/tr/artist/ahmed-harb/1768548127", identity: true },
      { name: "SoundCloud", label: "استمع على SoundCloud", href: "https://on.soundcloud.com/q7HQhz5X6UV9MQiJZn" },
      { name: "Deezer", label: "استمع على Deezer", href: "https://link.deezer.com/s/35jfXqI0ukLxqP6tHHy8b", identity: true },
      { name: "Anghami", label: "استمع على أنغامي", href: "https://open.anghami.com/FhSif8z3f9b" },
    ],
  },
  {
    id: "video",
    title: "الفيديو والبث",
    accounts: [
      { name: "YouTube", label: "قناة أحمد حرب", href: "https://www.youtube.com/@ahmedharbOfficialPage", identity: true },
      { name: "Twitch", label: "تابع على Twitch", href: "https://www.twitch.tv/ahmedharbofficial", identity: true },
    ],
  },
  {
    id: "social",
    title: "التواصل والمجتمع",
    accounts: [
      { name: "TikTok", label: "@ahmedharb_official", href: "https://www.tiktok.com/@ahmedharb_official", identity: true },
      { name: "Instagram", label: "@official_ahmedharb", href: "https://www.instagram.com/official_ahmedharb", identity: true },
      { name: "Facebook", label: "تابع على Facebook", href: "https://www.facebook.com/ahmedturke2020", identity: true },
      { name: "Telegram", label: "@ahmedharbofficial", href: "https://t.me/ahmedharbofficial", identity: true },
      { name: "Reddit", label: "تابع على Reddit", href: "https://www.reddit.com/u/ahmedharbofficial/s/yb3CSx9ryf", identity: true },
      { name: "X", label: "اسم المستخدم", handle: "@AhmedHarb_Ps" },
      { name: "Discord", label: "اسم المستخدم", handle: "ahmedharbofficial" },
    ],
  },
  {
    id: "profiles",
    title: "الملفات المهنية والمجتمعية",
    accounts: [
      { name: "LinkedIn", label: "الملف المهني", href: "https://www.linkedin.com/in/ahmedharbofficial", identity: true },
      { name: "InterNations", label: "الملف المجتمعي", href: "https://www.internations.org/profile/6526335", identity: true },
      { name: "Google Profile", label: "الملف على Google", href: "https://profile.google/@ahmedharb_official", identity: true },
    ],
  },
];

// sameAs describes artist identity, not recordings or administrative destinations.
export const artistIdentityLinks = officialAccountGroups.flatMap(group =>
  group.accounts.flatMap(account => account.identity && account.href ? [account.href] : [])
);

export function withSiteTracking(href: string, campaign = featuredSong.id): string {
  const url = new URL(href);
  url.searchParams.set("utm_source", "ahmedharb");
  url.searchParams.set("utm_medium", "official_site");
  url.searchParams.set("utm_campaign", campaign);
  return url.toString();
}
