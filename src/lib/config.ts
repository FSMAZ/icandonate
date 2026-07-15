export const REVEAL_CONTACT_IN_LIST = true;

/** Fixed school dropdown for listings (Malir / APSACS network). */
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

export const BOOK_CONDITIONS = [
  { value: "like_new", label: "Like new" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair / used" },
] as const;

export const MEETUP_METHODS = [
  {
    value: "school",
    label: "Meet at school",
    hint: "Hand over inside / outside the school gate",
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

export const DONATION_RESPECT_MESSAGE =
  "Always be respectful and responsible while donating. Make sure you are donating into the right hands — you can ask for a school card while giving books.";

/** Social profile links — update hrefs when final URLs are ready. */
export const SOCIAL_LINKS = [
  { label: "Instagram", href: "https://instagram.com/" },
  { label: "Facebook", href: "https://facebook.com/" },
  { label: "X / Twitter", href: "https://x.com/" },
  { label: "WhatsApp", href: "https://wa.me/92" },
] as const;

export const LISTING_ACTIVE_DAYS = 30;
