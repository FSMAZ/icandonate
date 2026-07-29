import Link from "next/link";

type Action = {
  label: string;
  href?: string;
  onClick?: () => void;
  variant?: "primary" | "secondary";
};

function Actions({ actions }: { actions?: Action[] }) {
  if (!actions?.length) return null;
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {actions.map((a) => {
        const cls =
          a.variant === "secondary" ? "btn-secondary text-sm" : "btn-primary text-sm";
        if (a.href) {
          return (
            <Link key={a.label} href={a.href} className={cls}>
              {a.label}
            </Link>
          );
        }
        return (
          <button
            key={a.label}
            type="button"
            className={cls}
            onClick={a.onClick}
          >
            {a.label}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actions,
  icon = "â-‡",
}: {
  title: string;
  description?: string;
  actions?: Action[];
  icon?: string;
}) {
  return (
    <div
      className="state-panel state-panel-empty fade-up"
      role="status"
    >
      <p className="state-panel-icon" aria-hidden>
        {icon}
      </p>
      <h3 className="state-panel-title">{title}</h3>
      {description ? (
        <p className="state-panel-body">{description}</p>
      ) : null}
      <Actions actions={actions} />
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description,
  actions,
}: {
  title?: string;
  description?: string;
  actions?: Action[];
}) {
  return (
    <div
      className="state-panel state-panel-error fade-up"
      role="alert"
    >
      <p className="state-panel-icon" aria-hidden>
        !
      </p>
      <h3 className="state-panel-title">{title}</h3>
      {description ? (
        <p className="state-panel-body">{description}</p>
      ) : null}
      <Actions actions={actions} />
    </div>
  );
}

export function SuccessState({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: Action[];
}) {
  return (
    <div
      className="state-panel state-panel-success fade-up"
      role="status"
      aria-live="polite"
    >
      <p className="state-panel-icon" aria-hidden>
        âœ“
      </p>
      <h3 className="state-panel-title">{title}</h3>
      {description ? (
        <p className="state-panel-body">{description}</p>
      ) : null}
      <Actions actions={actions} />
    </div>
  );
}

/** Inline banner for forms (error / success / info). */
export function StatusBanner({
  tone,
  children,
}: {
  tone: "error" | "success" | "info";
  children: React.ReactNode;
}) {
  return (
    <div
      className={`status-banner status-banner-${tone}`}
      role={tone === "error" ? "alert" : "status"}
    >
      {children}
    </div>
  );
}
