"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { RequestTabs } from "@/components/admin/RequestTabs";

const STAGE_LABELS: Record<string, string> = {
  SUBMITTED: "Submitted",
  DOCUMENTS_RECEIVED: "Documents received",
  IDENTITY_VERIFIED: "Identity verified",
  INSTITUTION_VERIFIED: "Institution verified",
  FRAUD_CHECK: "Fraud check",
  MANUAL_REVIEW: "Manual review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  NEEDS_MORE_INFORMATION: "Needs more information",
};

const PROGRESSIVE = [
  "DOCUMENTS_RECEIVED",
  "IDENTITY_VERIFIED",
  "INSTITUTION_VERIFIED",
  "FRAUD_CHECK",
  "MANUAL_REVIEW",
];

type Detail = {
  campaign: {
    id: string;
    type: string;
    title: string;
    summary: string;
    status: string;
    goalAmount: number;
    raisedAmount: number;
    slug: string;
    creator: { name: string; email: string };
    beneficiary?: { fullName: string } | null;
    school?: { name: string } | null;
    hospital?: { name: string } | null;
  };
  timeline: {
    id: string;
    title: string;
    body: string;
    eventType: string;
    createdAt: string;
  }[];
  documents: {
    id: string;
    kind: string;
    label: string;
    url: string;
    source: string;
    createdAt: string;
  }[];
  verification: {
    id: string;
    status: string;
    currentStage: string;
    stages: {
      id: string;
      stage: string;
      result: string;
      comment: string;
      completedAt: string | null;
      reviewer?: { name: string } | null;
      attachments: { id: string; label: string; url: string }[];
    }[];
    activityLogs: {
      id: string;
      action: string;
      message: string;
      stage: string | null;
      createdAt: string;
      actor?: { name: string } | null;
    }[];
  } | null;
  payments: {
    id: string;
    amount: number;
    status: string;
    gateway: string;
    reference: string;
    proofUrl: string;
    createdAt: string;
    donation: { donorName: string; amount: number; status: string };
  }[];
  receipts: {
    id: string;
    amount: number;
    receiptNo?: string;
    pdfUrl: string;
    kind?: string;
    source?: string;
    issuedAt?: string;
    donorName?: string;
  }[];
  comments: {
    id: string;
    body: string;
    createdAt: string;
    author: { name: string; email: string };
  }[];
  history: {
    id: string;
    entityType: string;
    entityId: string;
    action: string;
    createdAt: string;
    actor?: { name: string } | null;
  }[];
};

export default function AdminRequestDetailPage() {
  const params = useParams();
  const search = useSearchParams();
  const id = String(params.id || "");
  const tab = search.get("tab") || "timeline";

  const [detail, setDetail] = useState<Detail | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [comment, setComment] = useState("");
  const [stageComment, setStageComment] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/assist/requests/${id}`, {
      cache: "no-store",
    });
    if (res.status === 401 || res.status === 403) {
      setForbidden(true);
      return;
    }
    const json = await res.json();
    if (!res.ok) setError(json.error || "Failed");
    else setDetail(json as Detail);
  }, [id]);

  useEffect(() => {
    if (id) void load();
  }, [id, load]);

  const nextPending = useMemo(() => {
    const stages = detail?.verification?.stages ?? [];
    const map = new Map(stages.map((s) => [s.stage, s]));
    return (
      PROGRESSIVE.find((s) => {
        const entry = map.get(s);
        return !entry || entry.result === "PENDING";
      }) || null
    );
  }, [detail]);

  async function completeStage(
    stage: string,
    result: "PASSED" | "FAILED" | "SKIPPED",
  ) {
    setBusy(true);
    setError("");
    try {
      const attachments = attachmentUrl.trim()
        ? [{ url: attachmentUrl.trim(), label: STAGE_LABELS[stage] }]
        : undefined;
      const res = await fetch(
        `/api/admin/assist/verifications/${id}/stages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "complete",
            stage,
            result,
            comment: stageComment,
            publicComment: STAGE_LABELS[stage],
            attachments,
            advance: true,
          }),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      setStageComment("");
      setAttachmentUrl("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function requestInfo() {
    setBusy(true);
    setError("");
    try {
      const note =
        stageComment.trim() ||
        window.prompt("What information is needed?") ||
        "";
      if (!note.trim()) {
        setBusy(false);
        return;
      }
      const res = await fetch(
        `/api/admin/assist/verifications/${id}/stages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "needs_info", comment: note }),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function decide(approve: boolean) {
    setBusy(true);
    setError("");
    try {
      const notes = approve
        ? stageComment
        : window.prompt("Rejection note (optional)") || "";
      const res = await fetch(`/api/admin/assist/verifications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approve, notes }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function confirmPayment(paymentId: string) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(
        `/api/admin/assist/payments/${paymentId}/confirm`,
        { method: "POST" },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function postComment() {
    if (!comment.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(
        `/api/admin/assist/requests/${id}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ body: comment }),
        },
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      setComment("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  if (forbidden) {
    return <p className="text-ink-muted">Admin access required.</p>;
  }

  if (!detail) {
    return <p className="text-sm text-ink-muted">Loading request…</p>;
  }

  const c = detail.campaign;

  return (
    <main>
      <Link href="/admin/pending" className="text-sm font-semibold text-wall">
        ← Pending requests
      </Link>
      <AdminPageHeader
        title={c.title}
        description={`${c.type} · ${c.status} · Goal Rs ${c.goalAmount.toLocaleString()} · Raised Rs ${c.raisedAmount.toLocaleString()}`}
        actions={
          <Link
            href={`/assist/c/${c.slug}`}
            className="btn-secondary text-sm"
            target="_blank"
          >
            Public page
          </Link>
        }
      />
      <p className="mb-4 text-sm text-ink-muted">
        Beneficiary: <strong>{c.beneficiary?.fullName ?? "-"}</strong>
        {c.school?.name ? ` · ${c.school.name}` : ""}
        {c.hospital?.name ? ` · ${c.hospital.name}` : ""}
        <br />
        Creator: {c.creator.name} ({c.creator.email})
      </p>
      {error ? <p className="error-text mb-3">{error}</p> : null}

      <RequestTabs requestId={id} active={tab} />

      <div className="mt-5">
        {tab === "timeline" ? (
          <ol className="space-y-3 border-l border-border pl-4">
            {detail.timeline.length === 0 ? (
              <li className="text-sm text-ink-muted">No timeline events.</li>
            ) : (
              detail.timeline.map((t) => (
                <li key={t.id}>
                  <p className="text-sm font-semibold">{t.title}</p>
                  {t.body ? (
                    <p className="text-xs text-ink-muted">{t.body}</p>
                  ) : null}
                  <p className="text-[11px] text-ink-soft">
                    {t.eventType} · {new Date(t.createdAt).toLocaleString()}
                  </p>
                </li>
              ))
            )}
          </ol>
        ) : null}

        {tab === "documents" ? (
          <ul className="space-y-3">
            {detail.documents.length === 0 ? (
              <li className="text-sm text-ink-muted">No documents.</li>
            ) : (
              detail.documents.map((d) => {
                const isImage =
                  d.url.startsWith("data:image/") ||
                  d.url.startsWith("/api/uploads/") ||
                  /\.(jpe?g|png|gif|webp)(\?|$)/i.test(d.url);
                return (
                  <li
                    key={d.id}
                    className="rounded-xl border border-border/70 px-3 py-3 text-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <a
                          href={d.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-wall underline"
                        >
                          {d.label || d.kind}
                        </a>
                        <p className="text-xs text-ink-muted">
                          {d.kind} · {d.source} ·{" "}
                          {new Date(d.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <a
                        href={d.url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-secondary !min-h-9 px-3 text-xs"
                      >
                        Open full size
                      </a>
                    </div>
                    {isImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={d.url}
                        alt={d.label || d.kind}
                        className="mt-3 max-h-64 w-full rounded-lg border border-border object-contain bg-sand/40"
                      />
                    ) : null}
                  </li>
                );
              })
            )}
          </ul>
        ) : null}

        {tab === "verification" ? (
          <div className="space-y-4">
            <p className="text-sm text-ink-muted">
              Current stage:{" "}
              <strong>
                {STAGE_LABELS[detail.verification?.currentStage || ""] ||
                  detail.verification?.currentStage ||
                  "-"}
              </strong>{" "}
              · Status: {detail.verification?.status || "-"}
            </p>
            <ol className="space-y-3 rounded-xl bg-sand/50 p-4">
              {(detail.verification?.stages ?? []).map((s) => (
                <li key={s.id} className="border-b border-border/50 pb-2 last:border-0">
                  <div className="flex justify-between gap-2">
                    <p className="text-sm font-semibold">
                      {STAGE_LABELS[s.stage] || s.stage}
                    </p>
                    <span className="text-[11px] uppercase text-ink-muted">
                      {s.result}
                    </span>
                  </div>
                  {s.reviewer ? (
                    <p className="text-xs text-ink-muted">
                      {s.reviewer.name}
                      {s.completedAt
                        ? ` · ${new Date(s.completedAt).toLocaleString()}`
                        : ""}
                    </p>
                  ) : null}
                  {s.comment ? (
                    <p className="mt-1 text-xs text-ink-muted">{s.comment}</p>
                  ) : null}
                  {s.attachments?.length ? (
                    <ul className="mt-1 text-xs">
                      {s.attachments.map((a) => (
                        <li key={a.id}>
                          <a
                            href={a.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-wall underline"
                          >
                            {a.label || "Attachment"}
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ol>

            <div className="space-y-2">
              <textarea
                className="input w-full"
                rows={2}
                placeholder="Stage comment"
                value={stageComment}
                onChange={(e) => setStageComment(e.target.value)}
              />
              <input
                className="input w-full"
                placeholder="Attachment URL (optional)"
                value={attachmentUrl}
                onChange={(e) => setAttachmentUrl(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {nextPending ? (
                <>
                  <button
                    type="button"
                    className="btn-secondary text-sm"
                    disabled={busy}
                    onClick={() => void completeStage(nextPending, "PASSED")}
                  >
                    Pass: {STAGE_LABELS[nextPending]}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary text-sm"
                    disabled={busy}
                    onClick={() => void completeStage(nextPending, "FAILED")}
                  >
                    Fail stage
                  </button>
                </>
              ) : null}
              <button
                type="button"
                className="btn-primary text-sm"
                disabled={busy}
                onClick={() => void decide(true)}
              >
                Approve & publish
              </button>
              <button
                type="button"
                className="btn-secondary text-sm"
                disabled={busy}
                onClick={() => void requestInfo()}
              >
                Needs more info
              </button>
              <button
                type="button"
                className="btn-secondary text-sm"
                disabled={busy}
                onClick={() => void decide(false)}
              >
                Reject
              </button>
            </div>

            {(detail.verification?.activityLogs?.length ?? 0) > 0 ? (
              <div className="rounded-xl border border-border p-3">
                <p className="text-xs font-semibold uppercase text-moss">
                  Verification activity
                </p>
                <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto">
                  {detail.verification!.activityLogs.map((log) => (
                    <li key={log.id} className="text-xs text-ink-muted">
                      <span className="font-semibold text-ink">
                        {log.action}
                      </span>
                      {log.message ? ` - ${log.message}` : ""}
                      <span className="block text-[11px] text-ink-soft">
                        {log.actor?.name ? `${log.actor.name} · ` : ""}
                        {new Date(log.createdAt).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}

        {tab === "payments" ? (
          <ul className="space-y-2">
            {detail.payments.length === 0 ? (
              <li className="text-sm text-ink-muted">No payments.</li>
            ) : (
              detail.payments.map((p) => (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 px-3 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold">
                      Rs {p.amount.toLocaleString()} · {p.gateway}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {p.donation.donorName} · {p.status}
                      {p.reference ? ` · ${p.reference}` : ""}
                    </p>
                    {p.proofUrl ? (
                      <a
                        href={p.proofUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-wall underline"
                      >
                        Proof
                      </a>
                    ) : null}
                  </div>
                  {p.status === "UNDER_REVIEW" ? (
                    <button
                      type="button"
                      className="btn-primary text-sm"
                      disabled={busy}
                      onClick={() => void confirmPayment(p.id)}
                    >
                      Confirm
                    </button>
                  ) : null}
                </li>
              ))
            )}
          </ul>
        ) : null}

        {tab === "receipts" ? (
          <ul className="space-y-2">
            {detail.receipts.length === 0 ? (
              <li className="text-sm text-ink-muted">No receipts.</li>
            ) : (
              detail.receipts.map((r) => (
                <li
                  key={r.id}
                  className="rounded-xl border border-border/70 px-3 py-2 text-sm"
                >
                  <p className="font-semibold">
                    Rs {r.amount.toLocaleString()}
                    {r.receiptNo ? ` · ${r.receiptNo}` : ""}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {r.kind || r.source}
                    {r.donorName ? ` · ${r.donorName}` : ""}
                    {r.issuedAt
                      ? ` · ${new Date(r.issuedAt).toLocaleString()}`
                      : ""}
                  </p>
                  {r.pdfUrl ? (
                    <a
                      href={r.pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-wall underline"
                    >
                      Open receipt
                    </a>
                  ) : null}
                </li>
              ))
            )}
          </ul>
        ) : null}

        {tab === "comments" ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <textarea
                className="input w-full"
                rows={3}
                placeholder="Internal admin comment (not public)"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <button
                type="button"
                className="btn-primary text-sm"
                disabled={busy || !comment.trim()}
                onClick={() => void postComment()}
              >
                Add comment
              </button>
            </div>
            <ul className="space-y-3">
              {detail.comments.length === 0 ? (
                <li className="text-sm text-ink-muted">No comments yet.</li>
              ) : (
                detail.comments.map((cmt) => (
                  <li
                    key={cmt.id}
                    className="rounded-xl border border-border/70 px-3 py-2"
                  >
                    <p className="text-sm whitespace-pre-wrap">{cmt.body}</p>
                    <p className="mt-1 text-[11px] text-ink-soft">
                      {cmt.author.name} ·{" "}
                      {new Date(cmt.createdAt).toLocaleString()}
                    </p>
                  </li>
                ))
              )}
            </ul>
          </div>
        ) : null}

        {tab === "history" ? (
          <ul className="space-y-2">
            {detail.history.length === 0 ? (
              <li className="text-sm text-ink-muted">No audit history.</li>
            ) : (
              detail.history.map((h) => (
                <li
                  key={h.id}
                  className="rounded-xl border border-border/60 px-3 py-2 text-sm"
                >
                  <p className="font-semibold">{h.action}</p>
                  <p className="text-xs text-ink-muted">
                    {h.entityType} · {h.entityId.slice(0, 8)}…
                    {h.actor?.name ? ` · ${h.actor.name}` : ""}
                  </p>
                  <p className="text-[11px] text-ink-soft">
                    {new Date(h.createdAt).toLocaleString()}
                  </p>
                </li>
              ))
            )}
          </ul>
        ) : null}
      </div>
    </main>
  );
}
