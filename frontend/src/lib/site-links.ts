/**
 * One place for every public link used by the frontend.
 *
 * Real values should be set in frontend/.env.local (see frontend/.env.example).
 * Anything marked REPLACE still needs the real URL before launch.
 */

const env = process.env;

const WHATSAPP_CHANNEL_URL = "https://whatsapp.com/channel/0029VaBIAGoI1rcp3klZOb30";
const FACEBOOK_GROUP_URL = "https://www.facebook.com/share/g/1FDQsyd7Hd/?mibextid=wwXIfr";

function liveUrl(value: string | undefined, fallback: string) {
  const url = value?.trim();
  if (!url || !/^https?:\/\//i.test(url) || /REPLACE/i.test(url)) return fallback;
  return url;
}

export const siteLinks = {
  site: {
    name: "DE SENSATIONAL MEDIA",
    url: env.NEXT_PUBLIC_SITE_URL || "https://sensational-media-23om.vercel.app",
    domain: "sensational-media-23om.vercel.app",
    tagline: "Hot Gist. Fresh As E Drop.",
    description:
      "DE SENSATIONAL MEDIA is your fast, mobile-friendly home for hot gist, entertainment, news, sports, academics, and finance.",
  },
  groups: {
    whatsapp: {
      label: "Join WhatsApp channel",
      href: liveUrl(env.NEXT_PUBLIC_WHATSAPP_GROUP_URL, WHATSAPP_CHANNEL_URL),
    },
    whatsappChannel: {
      label: "Join WhatsApp channel",
      href: liveUrl(env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL, WHATSAPP_CHANNEL_URL),
    },
    facebook: {
      label: "Join Facebook group",
      href: liveUrl(env.NEXT_PUBLIC_FACEBOOK_GROUP_URL, FACEBOOK_GROUP_URL),
    },
  },
  socials: {
    whatsapp: {
      label: "WhatsApp channel",
      href: liveUrl(env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL, WHATSAPP_CHANNEL_URL),
    },
    facebook: {
      label: "Facebook group",
      href: liveUrl(env.NEXT_PUBLIC_FACEBOOK_GROUP_URL, FACEBOOK_GROUP_URL),
    },
    instagram: {
      label: "Instagram",
      href: env.NEXT_PUBLIC_INSTAGRAM_URL || "https://instagram.com/REPLACE",
    },
    x: {
      label: "X",
      href: env.NEXT_PUBLIC_X_URL || "https://x.com/REPLACE",
    },
    tiktok: {
      label: "TikTok",
      href: env.NEXT_PUBLIC_TIKTOK_URL || "https://tiktok.com/@REPLACE",
    },
  },
  contact: {
    email: env.NEXT_PUBLIC_CONTACT_EMAIL || "hello@sensationalmedia.ng",
  },
} as const;

export type SocialKey = keyof typeof siteLinks.socials;
