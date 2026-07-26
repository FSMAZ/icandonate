import Link from "next/link";

export default function CampaignNotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col justify-center px-4 py-16 text-center">
      <h1 className="font-display text-2xl font-semibold text-wall">
        Campaign not found
      </h1>
      <p className="mt-2 text-ink-muted">
        This campaign may be unpublished or removed.
      </p>
      <Link href="/assist" className="btn-primary mt-6 inline-flex justify-center">
        Assistance hub
      </Link>
    </main>
  );
}
