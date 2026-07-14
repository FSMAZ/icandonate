export const REVEAL_CONTACT_IN_LIST = true; // After Contact, phone/email show on feed reveal + on owner dashboard for people who contacted.

export const MALIR_CANTT_SCHOOLS = [
  "PAF Chapter - North Wing",
  "PAF Chapter - South Wing",
  "Army Public School - East",
  "Army Public School - West",
  "Bahria College - Malir Cantt",
  "Cadet College Prep - Malir",
  "Askari School - North",
  "Askari School - South",
  "DHA Suffa School - Malir",
  "Malir Cantt Public School",
]; // Replace with the real 10 school names before launch - these are placeholders.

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
