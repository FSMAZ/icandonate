import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Menu UI ref · icandonate",
  robots: { index: false, follow: false },
};

/** Static design replica — not linked from site nav. Open: /ui-menu-ref */
export default function MenuUiRefPage() {
  return (
    <div className="menu-ref-page">
      <div className="menu-ref-shell">
        {/* Slim icon rail */}
        <aside className="menu-ref-rail" aria-hidden>
          <span className="menu-ref-rail-btn">
            <IconSpark />
          </span>
          <span className="menu-ref-rail-btn">
            <IconHome />
          </span>
          <span className="menu-ref-rail-btn is-active">
            <IconBox />
          </span>
          <span className="menu-ref-rail-btn">
            <IconChat />
          </span>
          <span className="menu-ref-rail-divider" />
          <span className="menu-ref-rail-btn">
            <IconGrid />
          </span>
          <span className="menu-ref-rail-btn">
            <IconUser />
          </span>
          <span className="menu-ref-rail-btn">
            <IconSearch />
          </span>
        </aside>

        {/* Primary menu pane */}
        <nav className="menu-ref-pane menu-ref-pane-main">
          <div className="menu-ref-pane-head">
            <IconSpark className="h-5 w-5 text-wall" />
            <span>Menu</span>
          </div>

          <ul className="menu-ref-list">
            <li>
              <span className="menu-ref-item">
                <IconHome />
                Home
              </span>
            </li>
            <li>
              <span className="menu-ref-item">
                <IconChat />
                Messages
                <span className="menu-ref-badge">2</span>
              </span>
            </li>
            <li>
              <span className="menu-ref-item">
                <IconPlug />
                Integrations
                <span className="menu-ref-plus">+</span>
              </span>
            </li>
            <li>
              <span className="menu-ref-item">
                <IconWallet />
                Finance
              </span>
            </li>
            <li>
              <span className="menu-ref-item is-primary">
                <IconThread />
                Threads
                <span className="menu-ref-chevron">−</span>
              </span>
              <ul className="menu-ref-sub">
                <li>
                  <span className="menu-ref-sub-item">
                    <IconDot />
                    Fignuts
                  </span>
                </li>
                <li>
                  <span className="menu-ref-sub-item is-active">
                    <IconDot />
                    Enlarz System
                  </span>
                </li>
                <li>
                  <span className="menu-ref-sub-item">
                    <IconDot />
                    Hugeicons
                  </span>
                </li>
              </ul>
            </li>
            <li>
              <span className="menu-ref-item">
                <IconUsers />
                Contacts
              </span>
            </li>
            <li>
              <span className="menu-ref-item">
                <IconCompass />
                Explore
                <span className="menu-ref-plus">+</span>
              </span>
            </li>
          </ul>
        </nav>

        {/* Secondary detail pane */}
        <section className="menu-ref-pane menu-ref-pane-side">
          <div className="menu-ref-section">
            <p className="menu-ref-section-label">Archive / Favourites</p>
            <ul className="menu-ref-list">
              <li>
                <span className="menu-ref-item">
                  <IconStar />
                  Starred
                </span>
              </li>
              <li>
                <span className="menu-ref-item">
                  <IconArchive />
                  Archive
                </span>
              </li>
            </ul>
          </div>

          <div className="menu-ref-section">
            <p className="menu-ref-section-label">
              Drafts (3)
              <IconPin className="ml-auto h-3.5 w-3.5 opacity-60" />
            </p>
            <ul className="menu-ref-list">
              <li>
                <span className="menu-ref-item">
                  <IconDoc />
                  Untitled note
                </span>
              </li>
              <li>
                <span className="menu-ref-item">
                  <IconDoc />
                  Outreach draft
                </span>
              </li>
              <li>
                <span className="menu-ref-item">
                  <IconDoc />
                  Listing copy
                </span>
              </li>
            </ul>
          </div>

          <div className="menu-ref-section">
            <p className="menu-ref-section-label">
              Folders (6)
              <IconFolder className="ml-auto h-3.5 w-3.5 opacity-60" />
            </p>
            <ul className="menu-ref-list">
              <li>
                <span className="menu-ref-item">
                  <IconFolder />
                  Design
                </span>
              </li>
              <li>
                <span className="menu-ref-item is-soft">
                  <IconFolder />
                  Duotone
                </span>
              </li>
              <li>
                <span className="menu-ref-item">
                  <IconFolder />
                  Product
                </span>
              </li>
              <li>
                <span className="menu-ref-item">
                  <IconFolder />
                  Local books
                </span>
              </li>
            </ul>
          </div>
        </section>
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

function IconPlug() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M9 7V3M15 7V3M8 11h8v3a4 4 0 0 1-4 4v3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function IconWallet() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3.5" y="6" width="17" height="13" rx="2.5" />
      <path d="M3.5 10h17" />
      <circle cx="16.5" cy="14.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function IconThread() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M7 7h10M7 12h10M7 17h6" strokeLinecap="round" />
    </svg>
  );
}

function IconUsers() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="9" cy="8" r="2.8" />
      <circle cx="16.5" cy="9" r="2.2" />
      <path d="M3.8 18.5a5.2 5.2 0 0 1 10.4 0M13 18.5a4.2 4.2 0 0 1 7 0" strokeLinecap="round" />
    </svg>
  );
}

function IconCompass() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="8" />
      <path d="m15.5 8.5-2 5-5 2 2-5 5-2z" strokeLinejoin="round" />
    </svg>
  );
}

function IconDot() {
  return <span className="menu-ref-dot" aria-hidden />;
}

function IconStar() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="m12 3.5 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 15.8 7.2 18.4l.9-5.4-3.9-3.8 5.4-.8L12 3.5z" strokeLinejoin="round" />
    </svg>
  );
}

function IconArchive() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3.5" y="4" width="17" height="4" rx="1.5" />
      <path d="M5.5 8v10a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8M10 12h4" strokeLinecap="round" />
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
