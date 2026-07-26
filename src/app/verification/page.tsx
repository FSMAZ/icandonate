import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/SiteShell";

export const metadata: Metadata = {
  title: "How verification works",
  description:
    "How icandonate verifies education fee and medical assistance requests before fundraising - identity, institution, fraud checks, and institution payouts only.",
  alternates: { canonical: "/verification" },
};

const STAGES = [
  {
    title: "Submitted",
    body: "The requester creates a case, uploads documents, and submits it for review. The campaign stays private until approval.",
  },
  {
    title: "Documents received",
    body: "Our team confirms that required files are present and readable - CNIC, vouchers, medical reports, or other type-specific proofs.",
  },
  {
    title: "Identity verified",
    body: "We match beneficiary and guardian identity details against submitted documents so the case belongs to a real person.",
  },
  {
    title: "Institution verified",
    body: "School, college, hospital, or pharmacy details are checked so funds can only be paid to a legitimate provider.",
  },
  {
    title: "Fraud check",
    body: "Automated and manual signals look for duplicates, inconsistent amounts, and repeated CNIC or case patterns.",
  },
  {
    title: "Manual review",
    body: "An admin completes the checklist for that assistance type. Cases may be approved, rejected, or sent back for more information.",
  },
  {
    title: "Published for donors",
    body: "Only approved campaigns open for donations. Public pages show a verification timeline - not private documents.",
  },
];

export default function VerificationPage() {
  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl">
        {/* Hero - brand + one job */}
        <header className="motion-fade-up">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-moss">
            icandonate
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-wall sm:text-5xl">
            How verification works
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-muted">
            Help that is verified first. Every education fee and medical request
            passes the same review pipeline before donors see it - so money
            reaches institutions, not unverified individuals.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/assist/fee/new" className="btn-primary text-sm">
              Request fee help
            </Link>
            <Link href="/assist/medical/new" className="btn-secondary text-sm">
              Request medical help
            </Link>
          </div>
        </header>

        {/* Universal pipeline */}
        <section className="mt-16" aria-labelledby="pipeline-heading">
          <h2
            id="pipeline-heading"
            className="font-display text-2xl font-semibold text-ink sm:text-3xl"
          >
            One verification pipeline
          </h2>
          <p className="mt-2 text-ink-muted">
            Books remain a marketplace. Fee and medical assistance use campaigns
            with this shared engine - type-specific documents and checklists, one
            trusted process.
          </p>
          <ol className="mt-8 space-y-0 border-l border-border pl-6">
            {STAGES.map((stage, i) => (
              <li key={stage.title} className="relative pb-8 last:pb-0">
                <span className="absolute -left-[1.9rem] top-1 flex h-6 w-6 items-center justify-center rounded-full bg-wall text-[11px] font-bold text-sand">
                  {i + 1}
                </span>
                <h3 className="font-display text-lg font-semibold text-ink">
                  {stage.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                  {stage.body}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Money flow */}
        <section className="mt-16" aria-labelledby="money-heading">
          <h2
            id="money-heading"
            className="font-display text-2xl font-semibold text-ink sm:text-3xl"
          >
            Where donations go
          </h2>
          <p className="mt-2 text-ink-muted">
            Donors give to a published campaign. After the goal is met (or as
            funds are ready), payouts go to the verified school, hospital, or
            pharmacy. A receipt or treatment record closes the campaign.
          </p>
          <ul className="mt-6 space-y-3 text-sm text-ink-muted">
            <li className="flex gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
              <span>
                <strong className="text-ink">Never cash to the beneficiary</strong>
                {" - "}students, patients, and families do not receive direct
                transfers from the platform.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
              <span>
                <strong className="text-ink">Bank transfer + proof</strong>
                {" - "}donations are confirmed by our team before they count
                toward the goal.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
              <span>
                <strong className="text-ink">Zakat &amp; sadaqah flags</strong>
                {" - "}campaigns mark eligibility so donors can choose
                intentionally.
              </span>
            </li>
          </ul>
        </section>

        {/* Education fees */}
        <section
          id="education-fees"
          className="mt-16 border-t border-border pt-16"
          aria-labelledby="fee-heading"
        >
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-moss">
            Assistance module
          </p>
          <h2
            id="fee-heading"
            className="mt-1 font-display text-2xl font-semibold text-ink sm:text-3xl"
          >
            Education fee assistance
          </h2>
          <p className="mt-3 leading-relaxed text-ink-muted">
            For students who need verified support with outstanding school or
            college fees. Donations are paid to the institution - never to the
            student or guardian.
          </p>

          <h3 className="mt-8 font-display text-lg font-semibold text-ink">
            What we collect
          </h3>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            {[
              ["Student & guardian", "Names, CNIC, B-Form, phone, income"],
              ["Institution", "School or college, class, board, contacts"],
              ["Fee breakdown", "Outstanding, admission, and exam fees"],
              ["Story", "Why help is needed - shown after approval"],
            ].map(([dt, dd]) => (
              <div key={dt}>
                <dt className="text-sm font-semibold text-ink">{dt}</dt>
                <dd className="mt-0.5 text-sm text-ink-muted">{dd}</dd>
              </div>
            ))}
          </dl>

          <h3 className="mt-8 font-display text-lg font-semibold text-ink">
            Required documents
          </h3>
          <ul className="mt-3 grid gap-2 text-sm text-ink-muted sm:grid-cols-2">
            {[
              "Guardian CNIC",
              "Student B-Form",
              "Fee voucher / challan",
              "Income proof",
            ].map((doc) => (
              <li key={doc} className="flex items-center gap-2">
                <span className="text-moss">✓</span> {doc}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-soft">
            Optional: utility bills and other supporting files.
          </p>

          <h3 className="mt-8 font-display text-lg font-semibold text-ink">
            Admin checklist before approval
          </h3>
          <p className="mt-2 text-sm text-ink-muted">
            School verification · Voucher verification · Guardian verification ·
            Duplicate detection · Fraud detection
          </p>

          <h3 className="mt-8 font-display text-lg font-semibold text-ink">
            Closing the campaign
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            After fundraising, funds are marked paid to the school. A school
            receipt completes the case and the campaign is closed.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/assist/fee/new" className="btn-primary text-sm">
              Start a fee request
            </Link>
            <Link href="/assist/fee" className="btn-secondary text-sm">
              Browse fee campaigns
            </Link>
          </div>
        </section>

        {/* Medical */}
        <section
          id="medical"
          className="mt-16 border-t border-border pt-16"
          aria-labelledby="medical-heading"
        >
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-moss">
            Assistance module
          </p>
          <h2
            id="medical-heading"
            className="mt-1 font-display text-2xl font-semibold text-ink sm:text-3xl"
          >
            Medical assistance
          </h2>
          <p className="mt-3 leading-relaxed text-ink-muted">
            For patients who need verified support with treatment costs.
            Donations go to the hospital or pharmacy - never to the patient or
            family as cash.
          </p>

          <h3 className="mt-8 font-display text-lg font-semibold text-ink">
            What we collect
          </h3>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            {[
              ["Patient & guardian", "Name, age, gender, CNIC, phone"],
              ["Care team", "Hospital, doctor, diagnosis, treatment plan"],
              ["Costs", "Estimated cost and required amount"],
              ["Payee preference", "Hospital or pharmacy for disbursement"],
            ].map(([dt, dd]) => (
              <div key={dt}>
                <dt className="text-sm font-semibold text-ink">{dt}</dt>
                <dd className="mt-0.5 text-sm text-ink-muted">{dd}</dd>
              </div>
            ))}
          </dl>

          <h3 className="mt-8 font-display text-lg font-semibold text-ink">
            Required documents
          </h3>
          <ul className="mt-3 grid gap-2 text-sm text-ink-muted sm:grid-cols-2">
            {[
              "Prescription",
              "Medical report",
              "Hospital letter",
              "CNIC",
              "Income proof",
            ].map((doc) => (
              <li key={doc} className="flex items-center gap-2">
                <span className="text-moss">✓</span> {doc}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-soft">
            Optional: lab reports and medical images.
          </p>

          <h3 className="mt-8 font-display text-lg font-semibold text-ink">
            Admin checklist before approval
          </h3>
          <p className="mt-2 text-sm text-ink-muted">
            Hospital verification · Doctor verification · Medical report
            verification · Duplicate detection · Fraud detection
          </p>

          <h3 className="mt-8 font-display text-lg font-semibold text-ink">
            Closing the campaign
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            After payout to the hospital or pharmacy, completion docs (invoice
            or medicine bill plus discharge summary or treatment report) close
            the campaign.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/assist/medical/new" className="btn-primary text-sm">
              Start a medical request
            </Link>
            <Link href="/assist/medical" className="btn-secondary text-sm">
              Browse medical campaigns
            </Link>
          </div>
        </section>

        {/* Trust footer CTA */}
        <section className="mt-16 border-t border-border pt-12 pb-4 text-center">
          <h2 className="font-display text-2xl font-semibold text-wall">
            Verify first. Then help.
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-ink-muted">
            Browse open campaigns or open the assistance hub to choose books,
            education fees, or medical support.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/assist" className="btn-primary text-sm">
              Assistance hub
            </Link>
            <Link href="/listings" className="btn-secondary text-sm">
              Book listings
            </Link>
          </div>
        </section>
      </article>
    </SiteShell>
  );
}
