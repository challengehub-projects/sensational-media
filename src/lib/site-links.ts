/**
 * One place for every public link used by the frontend.
 *
 * Real values should be set in frontend/.env.local (see frontend/.env.example).
 * Anything marked REPLACE still needs the real URL before launch.
 */

const env = process.env;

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
      label: "Join WhatsApp group",
      href: env.NEXT_PUBLIC_WHATSAPP_GROUP_URL || "https://chat.whatsapp.com/REPLACE",
    },
    whatsappChannel: {
      label: "Join WhatsApp channel",
      href: env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL || env.NEXT_PUBLIC_WHATSAPP_GROUP_URL || "https://chat.whatsapp.com/REPLACE",
    },
    facebook: {
      label: "Join Facebook group",
      href: env.NEXT_PUBLIC_FACEBOOK_GROUP_URL || "https://facebook.com/groups/REPLACE",
    },
  },
  socials: {
    whatsapp: {
      label: "WhatsApp",
      href: env.NEXT_PUBLIC_WHATSAPP_GROUP_URL || "https://chat.whatsapp.com/REPLACE",
    },
    facebook: {
      label: "Facebook",
      href: env.NEXT_PUBLIC_FACEBOOK_GROUP_URL || "https://facebook.com/groups/REPLACE",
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
