export type OfficialAccount = {
  name: string;
  label: string;
  href?: string;
  handle?: string;
  identity?: boolean;
};

export type MusicPlatform = "spotify" | "applemusic" | "youtube" | "soundcloud" | "deezer" | "anghami" | "tiktok";
export type ReleaseLink = { platform: MusicPlatform; href: string; kind: "track" | "clip" | "artist" };
export type Release = {
  id: string;
  title: string;
  href: string;
  displayLabel: string;
  releaseDate?: string;
  cover?: string;
  links: ReleaseLink[];
};

export const musicPlatforms: Record<MusicPlatform, { name: string; label: string; artistUrl: string; icon: string }> = {
  spotify: { name: "Spotify", label: "Spotify", artistUrl: "https://open.spotify.com/artist/7scJ4mmIBkhb2cbKcpVxyZ", icon: "/icons/platforms/spotify.svg" },
  applemusic: { name: "Apple Music", label: "Apple Music", artistUrl: "https://music.apple.com/tr/artist/ahmed-harb/1768548127", icon: "/icons/platforms/applemusic.svg" },
  youtube: { name: "YouTube", label: "YouTube", artistUrl: "https://www.youtube.com/@ahmedharbOfficialPage", icon: "/icons/platforms/youtube.svg" },
  soundcloud: { name: "SoundCloud", label: "SoundCloud", artistUrl: "https://soundcloud.com/ahmed-harb-33336261", icon: "/icons/platforms/soundcloud.svg" },
  deezer: { name: "Deezer", label: "Deezer", artistUrl: "https://www.deezer.com/artist/281453641", icon: "/icons/platforms/deezer.svg" },
  anghami: { name: "Anghami", label: "أنغامي", artistUrl: "https://open.anghami.com/FhSif8z3f9b", icon: "/icons/platforms/anghami.svg" },
  tiktok: { name: "TikTok", label: "TikTok", artistUrl: "https://www.tiktok.com/@ahmedharb_official", icon: "/icons/platforms/tiktok.svg" },
};
const platformOrder: MusicPlatform[] = ["spotify", "applemusic", "youtube", "soundcloud", "deezer", "anghami", "tiktok"];
function releaseLinks(specific: Partial<Record<MusicPlatform, { href: string; kind: "track" | "clip" }>>): ReleaseLink[] {
  return platformOrder.map(platform => ({
    platform,
    href: specific[platform]?.href ?? musicPlatforms[platform].artistUrl,
    kind: specific[platform]?.kind ?? "artist",
  }));
}

// Specific links are included only when the platform identifies the song or its clip.
// Unconfirmed song links fall back explicitly to the artist's profile.
export const songs: Release[] = [
  {
    id: "maktoub-remix",
    title: "مكتوب على جبينك بطل (Remix)",
    href: "https://open.spotify.com/track/4Ci2l8dIrPKDzfXjpdXwS3",
    displayLabel: "الإصدار الأحدث · ٣١ ديسمبر ٢٠٢٦",
    releaseDate: "2026-12-31",
    cover: "/images/maktoub-remix-cover.webp",
    links: releaseLinks({
      spotify: { href: "https://open.spotify.com/track/4Ci2l8dIrPKDzfXjpdXwS3", kind: "track" },
      applemusic: { href: "https://music.apple.com/tr/album/6850727182?i=6850727185", kind: "track" },
      youtube: { href: "https://www.youtube.com/shorts/cAdZZo0ucFg", kind: "clip" },
      anghami: { href: "https://play.anghami.com/song/1320494342", kind: "track" },
      tiktok: { href: "https://vt.tiktok.com/ZStMeD5YJ/", kind: "clip" },
    }),
  },
  {
    id: "shouq",
    title: "شوق",
    href: "https://vt.tiktok.com/ZStMJWLf2/",
    displayLabel: "من أعمال أحمد حرب",
    links: releaseLinks({
      tiktok: { href: "https://vt.tiktok.com/ZStMJWLf2/", kind: "clip" },
    }),
  },
  {
    id: "maktoub",
    title: "مكتوب على جبينك بطل",
    href: "https://www.youtube.com/shorts/zkhOzKkXiXo",
    displayLabel: "النسخة الأصلية",
    links: releaseLinks({
      youtube: { href: "https://www.youtube.com/shorts/zkhOzKkXiXo", kind: "clip" },
      tiktok: { href: "https://www.tiktok.com/@ahmedharb_official/video/7393034568179240200", kind: "clip" },
    }),
  },
];
export const featuredSong = songs[0];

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
      { name: "SoundCloud", label: "استمع على SoundCloud", href: "https://soundcloud.com/ahmed-harb-33336261" },
      { name: "Deezer", label: "استمع على Deezer", href: "https://www.deezer.com/artist/281453641", identity: true },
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
      { name: "Reddit", label: "تابع على Reddit", href: "https://www.reddit.com/user/ahmedharbofficial/", identity: true },
      { name: "X", label: "@AhmedHarb_Ps", href: "https://x.com/AhmedHarb_Ps" },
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
