const GUEST_NAME_KEY = "dsm_guest_name";

export type AvatarTone = {
  bg: string;
  text: string;
  ring: string;
};

const AVATAR_TONES: AvatarTone[] = [
  { bg: "bg-[#FDECEC]", text: "text-[#C81E2A]", ring: "ring-[#F3CFCF]" },
  { bg: "bg-[#FFF6DB]", text: "text-[#A16207]", ring: "ring-[#F1DCA3]" },
  { bg: "bg-[#EDF8F1]", text: "text-[#1F7A45]", ring: "ring-[#CFE7D7]" },
  { bg: "bg-[#EEF2FF]", text: "text-[#4F46E5]", ring: "ring-[#D7DEFF]" },
  { bg: "bg-[#FDF2F8]", text: "text-[#BE185D]", ring: "ring-[#F5D3E4]" },
  { bg: "bg-[#ECFEFF]", text: "text-[#0F766E]", ring: "ring-[#CBECEF]" },
  { bg: "bg-[#FFF1E6]", text: "text-[#C2410C]", ring: "ring-[#F6D2B8]" },
  { bg: "bg-[#F3E8FF]", text: "text-[#7E22CE]", ring: "ring-[#E4D0FF]" },
  { bg: "bg-[#ECFDF5]", text: "text-[#047857]", ring: "ring-[#B7EBD4]" },
  { bg: "bg-[#FEF2F2]", text: "text-[#B91C1C]", ring: "ring-[#F3C6C6]" },
  { bg: "bg-[#F0F9FF]", text: "text-[#0369A1]", ring: "ring-[#BAE6FD]" },
  { bg: "bg-[#FAF5FF]", text: "text-[#9333EA]", ring: "ring-[#E9D5FF]" },
];

/** Guest names are always exactly: Guest_ + 4 random digits. */
export function generateGuestName(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `Guest_${digits}`;
}

export function getSavedGuestName(): string | null {
  if (typeof window === "undefined") return null;
  const saved = window.localStorage.getItem(GUEST_NAME_KEY)?.trim();
  return saved || null;
}

/** Uses a custom name when provided. Otherwise keeps the saved guest name, or creates one. */
export function saveGuestName(name?: string): string {
  const custom = name?.trim().slice(0, 80);
  const finalName = custom || getSavedGuestName() || generateGuestName();
  if (typeof window !== "undefined") {
    window.localStorage.setItem(GUEST_NAME_KEY, finalName);
  }
  return finalName;
}

/** Same name always gets the same color. */
export function avatarTone(name: string): AvatarTone {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}
