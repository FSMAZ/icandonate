"use client";

import { useMemo, useState, type ReactNode } from "react";

type Category = {
  id: string;
  emoji: string;
  label: string;
  items: string[];
  verification?: string[];
  note?: string;
};

const CATEGORIES: Category[] = [
  {
    id: "education",
    emoji: "📚",
    label: "Education",
    items: [
      "Sponsor school fees",
      "Sponsor university semester",
      "Buy textbooks",
      "Donate used books",
      "Donate laptops",
      "Donate tablets",
      "Donate school uniforms",
      "Donate stationery",
      "Sponsor internet package",
      "Sponsor online courses",
      "Sponsor certification exams",
      "Sponsor vocational training",
      "Sponsor language classes",
    ],
    verification: [
      "Admission letter",
      "Fee voucher",
      "Student ID",
      "School confirmation",
    ],
  },
  {
    id: "medical",
    emoji: "🩸",
    label: "Medical",
    items: [
      "Blood requests",
      "Platelets",
      "Plasma",
      "Medicine sponsorship",
      "Medical tests",
      "Surgery funding",
      "Dialysis sessions",
      "Chemotherapy",
      "Wheelchair",
      "Hearing aid",
      "Prosthetic limb",
      "Oxygen concentrator",
      "Hospital bills",
    ],
    verification: [
      "Hospital estimate",
      "Doctor prescription",
      "Medical reports",
    ],
  },
  {
    id: "food",
    emoji: "🍲",
    label: "Food",
    items: [
      "Monthly ration",
      "Emergency food",
      "Baby formula",
      "Cooking gas",
      "Water delivery",
      "Community kitchen support",
      "Ramadan ration",
      "Eid food packs",
    ],
    note: "Instead of giving cash: partner grocery stores deliver directly.",
  },
  {
    id: "housing",
    emoji: "🏠",
    label: "Housing",
    items: [
      "Rent assistance",
      "Utility bills",
      "Winter blankets",
      "Solar lights",
      "Fans",
      "Water pumps",
      "House repair",
      "Roof repair",
      "Flood recovery",
      "Fire recovery",
    ],
  },
  {
    id: "child",
    emoji: "👶",
    label: "Child Support",
    items: [
      "Sponsor education",
      "Sponsor meals",
      "Sponsor healthcare",
      "Sponsor clothing",
      "School transport",
      "Sports",
      "Art classes",
    ],
    note: "Monthly updates from guardians.",
  },
  {
    id: "elderly",
    emoji: "👵",
    label: "Elderly",
    items: [
      "Medicines",
      "Food",
      "Walking stick",
      "Wheelchair",
      "Home nurse",
      "Cataract surgery",
      "Hearing aids",
    ],
  },
  {
    id: "disability",
    emoji: "♿",
    label: "Disability",
    items: [
      "Accessible transport",
      "Assistive devices",
      "Therapy sessions",
      "Autism support",
      "Sign language education",
      "Braille books",
    ],
  },
  {
    id: "women",
    emoji: "👩",
    label: "Women",
    items: [
      "Widow assistance",
      "Small business funding",
      "Sewing machine",
      "Skill courses",
      "Safe housing",
      "Pregnancy support",
      "Hygiene kits",
    ],
  },
  {
    id: "employment",
    emoji: "🛠",
    label: "Employment",
    items: [
      "Driving license",
      "Laptop",
      "Mobile phone",
      "Tool kit",
      "Barber kit",
      "Tailoring machine",
      "Welding equipment",
      "Plumbing kit",
      "Camera",
      "Graphic design course",
    ],
    note: "Sponsor someone to become employable — creates recurring income instead of recurring dependency.",
  },
  {
    id: "micro",
    emoji: "🚀",
    label: "Micro Business",
    items: [
      "Tea stall",
      "Food cart",
      "Rickshaw repair",
      "Motorcycle",
      "Livestock",
      "Poultry",
      "Home bakery",
      "Small grocery",
      "Farming tools",
    ],
    note: "Track income after funding.",
  },
  {
    id: "agriculture",
    emoji: "🌱",
    label: "Agriculture",
    items: [
      "Seeds",
      "Fertilizer",
      "Livestock feed",
      "Tube well repair",
      "Tractor rental",
      "Greenhouse support",
    ],
  },
  {
    id: "animals",
    emoji: "🐈",
    label: "Animal Welfare",
    items: [
      "Rescue shelters",
      "Food",
      "Vaccination",
      "Sterilization",
      "Medical treatment",
      "Wildlife rehabilitation",
    ],
  },
  {
    id: "disaster",
    emoji: "🌍",
    label: "Disaster Relief",
    items: ["Flood", "Earthquake", "Fire", "Cyclone"],
    note: "Verified needs only — after a disaster event.",
  },
  {
    id: "community",
    emoji: "🤝",
    label: "Community Sharing",
    items: [
      "Books",
      "Clothes",
      "Furniture",
      "Toys",
      "Baby items",
      "Hospital beds",
      "Crutches",
      "Wheelchairs",
      "Walking sticks",
      "Refrigerators",
      "Washing machines",
      "Mobile phones",
      "Computers",
    ],
    note: "Local pickup. People donate items instead of cash.",
  },
  {
    id: "skills",
    emoji: "💡",
    label: "Skills Donation",
    items: [
      "Resume review",
      "Career mentoring",
      "Legal advice",
      "Medical consultation",
      "Coding lessons",
      "English lessons",
      "Interview preparation",
      "Financial planning",
    ],
    note: "Professionals volunteer a few hours each month.",
  },
  {
    id: "time",
    emoji: "⏱",
    label: "Time Donation",
    items: [
      "Hospital visits",
      "Reading to children",
      "Teaching",
      "Driving elderly people",
      "Disaster relief",
      "Food distribution",
    ],
  },
  {
    id: "corporate",
    emoji: "🏢",
    label: "Corporate Giving",
    items: [
      "Sponsor classrooms",
      "Sponsor villages",
      "Sponsor schools",
      "Sponsor hospitals",
      "Sponsor orphanages",
    ],
    note: "Businesses receive verified impact reports.",
  },
  {
    id: "religious",
    emoji: "🕊",
    label: "Religious Giving",
    items: [
      "Zakat",
      "Sadaqah",
      "Fidya",
      "Kaffarah",
      "Qurbani",
      "Mosque",
      "Church charities",
      "Temple donations",
    ],
    note: "Localized by country.",
  },
  {
    id: "environment",
    emoji: "🌳",
    label: "Environmental",
    items: [
      "Trees",
      "Clean water",
      "Solar panels",
      "Recycling",
      "Beach cleanup",
      "River cleanup",
    ],
  },
  {
    id: "emergency",
    emoji: "🚨",
    label: "Emergency Assistance",
    items: [
      "Insulin today",
      "Blood now",
      "Oxygen cylinder",
      "Emergency surgery",
      "Rent due today",
    ],
    note: "Need fulfilled within hours. Show countdown timers.",
  },
];

/** Static future-plans category explorer (expand/collapse per category only). */
export function FuturePlansMenu() {
  const [rail, setRail] = useState("box");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [activeItem, setActiveItem] = useState<string | null>(null);

  const active = useMemo(
    () => CATEGORIES.find((c) => c.id === activeCategory) ?? null,
    [activeCategory],
  );

  function toggleExpand(id: string) {
    setActiveCategory(id);
    setExpanded((prev) => {
      const nextOpen = !prev[id];
      return nextOpen ? { [id]: true } : {};
    });
    if (!expanded[id]) {
      const cat = CATEGORIES.find((c) => c.id === id);
      setActiveItem(cat?.items[0] ?? null);
    }
  }

  return (
    <div className="menu-ref-page menu-ref-page-embed">
      <div className="menu-ref-shell menu-ref-shell-plain">
        <aside className="menu-ref-rail" aria-label="Quick icons">
          {(
            [
              ["spark", <IconSpark key="s" />],
              ["home", <IconHome key="h" />],
              ["box", <IconBox key="b" />],
              ["chat", <IconChat key="c" />],
            ] as const
          ).map(([id, icon]) => (
            <button
              key={id}
              type="button"
              className={`menu-ref-rail-btn ${rail === id ? "is-active" : ""}`}
              onClick={() => setRail(id)}
              aria-label={id}
            >
              {icon}
            </button>
          ))}
          <span className="menu-ref-rail-divider" />
          {(
            [
              ["grid", <IconGrid key="g" />],
              ["user", <IconUser key="u" />],
              ["search", <IconSearch key="se" />],
            ] as const
          ).map(([id, icon]) => (
            <button
              key={id}
              type="button"
              className={`menu-ref-rail-btn ${rail === id ? "is-active" : ""}`}
              onClick={() => setRail(id)}
              aria-label={id}
            >
              {icon}
            </button>
          ))}
        </aside>

        <nav
          className="menu-ref-pane menu-ref-pane-main"
          aria-label="Future plan categories"
        >
          <div className="menu-ref-pane-head">
            <IconSpark className="h-5 w-5 text-wall" />
            <span>Categories</span>
          </div>

          <ul className="menu-ref-list menu-ref-list-scroll">
            {CATEGORIES.map((cat) => (
              <li key={cat.id}>
                <ExpandableItem
                  label={`${cat.emoji} ${cat.label}`}
                  open={!!expanded[cat.id]}
                  active={activeCategory === cat.id}
                  primaryWhenOpen
                  onToggle={() => toggleExpand(cat.id)}
                  childrenItems={cat.items}
                  activeChild={activeItem ?? ""}
                  onSelectChild={(name) => {
                    setActiveCategory(cat.id);
                    setActiveItem(name);
                    setExpanded({ [cat.id]: true });
                  }}
                />
              </li>
            ))}
          </ul>
        </nav>

        <section
          className="menu-ref-pane menu-ref-pane-side"
          aria-label="Category details"
        >
          {!active ? (
            <div className="menu-ref-section flex flex-1 flex-col justify-center px-2 py-8">
              <p className="menu-ref-section-label">Explore</p>
              <p className="menu-ref-note">
                Tap a category (+) to open ideas for what icandonate can grow
                into beyond books. Everything here is a future plan — not live
                yet.
              </p>
            </div>
          ) : (
            <>
              <div className="menu-ref-section">
                <p className="menu-ref-section-label">Selected</p>
                <div className="menu-ref-detail-card">
                  <p className="menu-ref-detail-emoji" aria-hidden>
                    {active.emoji}
                  </p>
                  <div>
                    <p className="menu-ref-detail-title">{active.label}</p>
                    <p className="menu-ref-detail-sub">
                      {activeItem ?? "Pick an option"}
                    </p>
                  </div>
                </div>
              </div>

              {active.note ? (
                <div className="menu-ref-section">
                  <p className="menu-ref-section-label">Note</p>
                  <p className="menu-ref-note">{active.note}</p>
                </div>
              ) : null}

              {active.verification?.length ? (
                <div className="menu-ref-section">
                  <p className="menu-ref-section-label">
                    Verification
                    <IconPin className="ml-auto h-3.5 w-3.5 opacity-60" />
                  </p>
                  <ul className="menu-ref-list">
                    {active.verification.map((v) => (
                      <li
                        key={v}
                        className="menu-ref-item is-soft pointer-events-none"
                      >
                        <IconDoc />
                        <span className="min-w-0 flex-1 truncate text-left">
                          {v}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="menu-ref-section">
                <p className="menu-ref-section-label">
                  Options ({active.items.length})
                  <IconFolder className="ml-auto h-3.5 w-3.5 opacity-60" />
                </p>
                <ul className="menu-ref-list menu-ref-list-scroll-side">
                  {active.items.map((item) => (
                    <li key={item}>
                      <MenuButton
                        soft
                        active={activeItem === item}
                        onClick={() => setActiveItem(item)}
                        icon={<IconDot />}
                        label={item}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function MenuButton({
  label,
  icon,
  active,
  onClick,
  soft = false,
}: {
  label: string;
  icon: ReactNode;
  active?: boolean;
  onClick: () => void;
  soft?: boolean;
}) {
  return (
    <button
      type="button"
      className={`menu-ref-item ${
        active ? (soft ? "is-soft" : "is-primary") : ""
      }`}
      onClick={onClick}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate text-left">{label}</span>
    </button>
  );
}

function ExpandableItem({
  label,
  open,
  active,
  primaryWhenOpen = false,
  onToggle,
  childrenItems,
  activeChild,
  onSelectChild,
}: {
  label: string;
  open: boolean;
  active: boolean;
  primaryWhenOpen?: boolean;
  onToggle: () => void;
  childrenItems: readonly string[];
  activeChild: string;
  onSelectChild: (name: string) => void;
}) {
  return (
    <div>
      <button
        type="button"
        className={`menu-ref-item ${
          active && open && primaryWhenOpen
            ? "is-primary"
            : active
              ? "is-soft"
              : ""
        }`}
        aria-expanded={open}
        onClick={onToggle}
      >
        <span className="min-w-0 flex-1 truncate text-left">{label}</span>
        <span className={`menu-ref-chevron ${open ? "is-open" : ""}`}>
          {open ? "−" : "+"}
        </span>
      </button>

      <div
        className={`menu-ref-sub-wrap ${open ? "is-open" : ""}`}
        aria-hidden={!open}
      >
        <ul className="menu-ref-sub">
          {childrenItems.map((name) => (
            <li key={name}>
              <button
                type="button"
                className={`menu-ref-sub-item ${
                  activeChild === name && open ? "is-active" : ""
                }`}
                onClick={() => onSelectChild(name)}
                tabIndex={open ? 0 : -1}
              >
                <span className="menu-ref-dot" aria-hidden />
                {name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function IconSpark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 2l1.4 6.1L20 12l-6.6 1.9L12 20l-1.4-6.1L4 12l6.6-3.9L12 2z" strokeLinejoin="round" />
    </svg>
  );
}

function IconHome() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5z" strokeLinejoin="round" />
    </svg>
  );
}

function IconBox() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 8.5 12 4l8 4.5v7L12 20l-8-4.5v-7z" strokeLinejoin="round" />
      <path d="M4 8.5 12 13l8-4.5M12 13v7" />
    </svg>
  );
}

function IconChat() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M5 18.5 4 21l3-1.2A8.5 8.5 0 1 0 5 18.5z" strokeLinejoin="round" />
    </svg>
  );
}

function IconGrid() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="4" y="4" width="6" height="6" rx="1.5" />
      <rect x="14" y="4" width="6" height="6" rx="1.5" />
      <rect x="4" y="14" width="6" height="6" rx="1.5" />
      <rect x="14" y="14" width="6" height="6" rx="1.5" />
    </svg>
  );
}

function IconUser() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5.5 19a6.5 6.5 0 0 1 13 0" strokeLinecap="round" />
    </svg>
  );
}

function IconSearch() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="11" cy="11" r="5.5" />
      <path d="M16 16l3.5 3.5" strokeLinecap="round" />
    </svg>
  );
}

function IconPin({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="m15 4 5 5-3.5 1.5L12 15l-3-3 4.5-4.5L15 4zM9 15l-5 5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function IconDoc() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M7 3.5h7l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5.5 20V5A1.5 1.5 0 0 1 7 3.5z" strokeLinejoin="round" />
      <path d="M14 3.5V8h4.5M9 12h6M9 16h4" strokeLinecap="round" />
    </svg>
  );
}

function IconFolder({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M3.5 7.5A2 2 0 0 1 5.5 5.5h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10z" strokeLinejoin="round" />
    </svg>
  );
}

function IconDot() {
  return <span className="menu-ref-dot" aria-hidden />;
}
