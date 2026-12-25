export const REVEAL_CONTACT_IN_LIST = true;

export const LISTING_CITY = "Karachi";

/** Canonical public site URL (no trailing slash). */
export function getSiteUrl() {
  const raw =
    process.env.NEXTAUTH_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    "https://www.icandonate.com";
  return raw.replace(/\/$/, "");
}

export const OTHER_HOME_LABEL = "Other / Home";

export const INSTITUTION_TYPES = [
  { value: "SCHOOL", label: "School" },
  { value: "COLLEGE", label: "College" },
  { value: "UNIVERSITY", label: "University" },
  { value: "INSTITUTE", label: "Institute" },
  { value: "OTHER", label: "Other / Home" },
] as const;

export type InstitutionTypeValue =
  (typeof INSTITUTION_TYPES)[number]["value"];

export function institutionLabel(
  name: string,
  areaName: string | null | undefined,
) {
  if (!areaName) return name;
  return `${name} - ${areaName}`;
}

/** Fixed school dropdown for listings (Malir / APSACS network). Legacy. */
export const MALIR_CANTT_SCHOOLS = [
  "APSACS - South",
  "APSACS - North",
  "APSACS - Cambridge",
  "APSACS - West",
  "APSACS - Gul Mohar",
  "APSACS - Degree College",
  "Fazaia - School and College",
  "F.G Public School",
  "Foundation Public School - Malir",
  "Beaconhouse - Malir",
  "The Next School - Malir",
];

export const SCHOOL_BOARDS = [
  "Sindh Board",
  "Cambridge / O Levels",
  "Matric + O Levels (mixed)",
  "FBISE",
  "Other",
] as const;

export const RESEARCH_SCHOOL_TYPES = ["Government", "Private", "Other"] as const;
export const RESEARCH_SCHOOL_LEVELS = [
  "Primary",
  "Secondary",
  "Higher secondary",
  "Primary to secondary",
  "Other",
] as const;
export const RESEARCH_SCHOOL_GENDERS = [
  "Boys",
  "Girls",
  "Co-educational",
] as const;
export const RESEARCH_SCHOOL_SHIFTS = [
  "Morning",
  "Evening",
  "Morning and evening",
] as const;
export const RESEARCH_APPLICANT_ROLES = [
  "Teacher",
  "Coordinator",
  "Principal / Head",
  "Admin staff",
  "Other",
] as const;

export const SCHOOL_GRADES = [
  "Playgroup / Nursery",
  "Class 1",
  "Class 2",
  "Class 3",
  "Class 4",
  "Class 5",
  "Class 6",
  "Class 7",
  "Class 8",
  "Class 9",
  "Class 10",
  "O Levels",
  "A Levels",
  "Other / Mixed",
];

export const BOOK_SUBJECTS = [
  "English",
  "Urdu",
  "Maths",
  "Science",
  "Physics",
  "Chemistry",
  "Biology",
  "Islamiat",
  "History",
  "Geography",
  "Computer",
  "Full set / bundle",
  "Other",
];

/** School subjects on the teacher job form. */
export const TEACHER_SUBJECTS = [
  "English",
  "Urdu",
  "Maths",
  "Science",
  "Physics",
  "Chemistry",
  "Biology",
  "Islamiat",
  "Pakistan Studies",
  "History",
  "Geography",
  "Computer",
] as const;

/** Class bands a teacher can cover. */
export const TEACHER_GRADES = [
  "Playgroup / Nursery",
  "Class 1–5",
  "Class 6–8",
  "Class 9–10 / Matric",
  "O Levels",
  "A Levels",
] as const;

export const TEACHER_EXPERIENCE = [
  { value: "under_1", label: "Less than 1 year" },
  { value: "1_2", label: "1–2 years" },
  { value: "3_5", label: "3–5 years" },
  { value: "5_plus", label: "More than 5 years" },
] as const;

export const TEACHER_MODES = [
  { value: "in_person", label: "In person in Karachi" },
  { value: "online", label: "Online" },
  { value: "both", label: "In person and online" },
] as const;

export const BOOK_CONDITIONS = [
  { value: "like_new", label: "Like new" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair / used" },
] as const;

export const MEETUP_METHODS = [
  {
    value: "school",
    label: "Meet at school / college",
    hint: "Hand over at the school or college selected on this listing",
  },
  {
    value: "pickup",
    label: "Pickup",
    hint: "Buyer collects from a chosen public spot",
  },
  {
    value: "deliver",
    label: "Deliver",
    hint: "Seller can drop books to the other person",
  },
] as const;

export const EMAIL_FREQUENCIES = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
] as const;

export const CONTACT_PRIORITIES = [
  { value: "message_only", label: "Message only" },
  { value: "show_email", label: "Show email" },
  { value: "show_phone", label: "Show phone number" },
] as const;

export type ContactChannel = (typeof CONTACT_PRIORITIES)[number]["value"];

export function parseContactChannels(
  value: string | null | undefined,
): ContactChannel[] {
  if (!value?.trim()) return ["message_only"];
  const allowed = new Set(
    CONTACT_PRIORITIES.map((c) => c.value as string),
  );
  const parts = value
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is ContactChannel => allowed.has(s));
  return parts.length > 0 ? parts : ["message_only"];
}

export function serializeContactChannels(values: ContactChannel[]): string {
  const unique = Array.from(new Set(values));
  return unique.length > 0 ? unique.join(",") : "message_only";
}

export function contactShowsEmail(value: string | null | undefined) {
  return parseContactChannels(value).includes("show_email");
}

export function contactShowsPhone(value: string | null | undefined) {
  return parseContactChannels(value).includes("show_phone");
}

export const DONATION_RESPECT_MESSAGE =
  "Always be respectful and responsible while donating. Make sure you are donating into the right hands. You can ask for a school card while giving books.";

export const HANDOVER_COORDINATE_MESSAGE =
  "Keep checking our messages section and coordinate with buyer for location and bargaining over price.";

/** Social profile links: update hrefs when final URLs are ready. */
export const SOCIAL_LINKS = [
  {
    label: "WhatsApp",
    href: "https://whatsapp.com/channel/0029VbDiiupFHWq4vQxRjh29",
  },
  { label: "Instagram", href: "https://www.instagram.com/icandonate/" },
  { label: "Facebook", href: "https://www.facebook.com/ICanDonatecom" },
  { label: "X / Twitter", href: "https://x.com/icandonate_com" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/icandonate.com/" },
] as const;

export const SUPPORT_BANK = {
  name: "MUHAMMAD FAIZAN",
  iban: "PK77FAYS0281006900025808",
  branch: "IBB SHAHRAH-E-FAISAL, KARACHI",
} as const;

/** Team Gmail that receives routed mail and internal alerts. */
export const TEAM_GMAIL = "icandonatecom@gmail.com";

/** Public professional addresses. Cloudflare routes these to TEAM_GMAIL. */
export const MAIL_HELLO = "hello@icandonate.com";
export const MAIL_CONTACT = "contact@icandonate.com";
export const MAIL_HR = "hr@icandonate.com";
export const MAIL_NOREPLY = "noreply@icandonate.com";

export const MAIL_FROM_HELLO = `icandonate <${MAIL_HELLO}>`;
export const MAIL_FROM_CONTACT = `icandonate <${MAIL_CONTACT}>`;
export const MAIL_FROM_HR = `icandonate HR <${MAIL_HR}>`;
export const MAIL_FROM_NOREPLY = `icandonate <${MAIL_NOREPLY}>`;

/** Internal inbox for form alerts. Keep this as the team Gmail. */
export const FEEDBACK_TO_EMAIL = TEAM_GMAIL;

export const LISTING_ACTIVE_DAYS = 30;
