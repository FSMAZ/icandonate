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
  const [deleteReason, setDeleteReason] = useState("");
  const [showDelete, setShowDelete] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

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

  async function simpleAction(
    action: "review" | "approve" | "delete",
    extra?: { reason?: string; notes?: string },
  ) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/assist/requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed");
      if (json.detail) setDetail(json.detail as Detail);
      else await load();
      setShowDelete(false);
      setDeleteReason("");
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
  const canReview = c.status === "PENDING_VERIFICATION";
  const canApprove =
    c.status === "PENDING_VERIFICATION" || c.status === "UNDER_REVIEW";
  const canDelete =
    canApprove ||
    c.status === "APPROVED" ||
    c.status === "PUBLISHED" ||
    c.status === "DRAFT";

  function flowLabel(status: string) {
    if (status === "PENDING_VERIFICATION") return "Incoming · waiting for admin";
    if (status === "UNDER_REVIEW") return "In review · user sees Under review";
    if (status === "PUBLISHED" || status === "APPROVED")
      return "Approved · live for donations";
    if (status === "REJECTED") return "Rejected / deleted";
    if (status === "CANCELLED") return "Deleted by admin";
    return status.replaceAll("_", " ");
  }

  return (
    <main>
      <Link href="/admin/pending" className="text-sm font-semibold text-wall">
        ← Pending requests
      </Link>
      <AdminPageHeader
        title={c.title}
        description={`${c.type.replaceAll("_", " ")} · Goal Rs ${c.goalAmount.toLocaleString()}`}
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

      <section className="mb-6 rounded-2xl border border-wall/20 bg-sand/40 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-moss">
          Simple review flow
        </p>
        <p className="mt-1 text-sm font-semibold text-ink">{flowLabel(c.status)}</p>
        <p className="mt-1 text-xs text-ink-muted">
          1) Start review → user sees Under review · 2) Approve → goes live ·
          3) Delete with reason → user sees closed + reason
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {canReview ? (
            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={() => void simpleAction("review")}
            >
              {busy ? "Working…" : "1. Start review"}
            </button>
          ) : null}
          {canApprove ? (
            <button
              type="button"
              className="btn-primary"
              disabled={busy}
              onClick={() => void simpleAction("approve")}
            >
              {busy ? "Working…" : "2. Approve & publish"}
            </button>
          ) : null}
          {canDelete ? (
            <button
              type="button"
              className="btn-secondary"
              disabled={busy}
              onClick={() => setShowDelete((v) => !v)}
            >
              Delete with reason
            </button>
          ) : null}
        </div>
        {showDelete ? (
          <div className="mt-4 space-y-2 rounded-xl border border-red-200 bg-red-50/80 p-3">
            <p className="text-sm font-semibold text-red-900">
              Delete this request
            </p>
            <p className="text-xs text-red-800/80">
              User will see this reason. Public listing will not show.
            </p>
            <textarea
              className="input w-full"
              rows={3}
              placeholder="Reason for deleting (required)"
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-primary !bg-red-700 hover:!bg-red-800"
                disabled={busy || deleteReason.trim().length < 5}
                onClick={() =>
                  void simpleAction("delete", { reason: deleteReason.trim() })
                }
              >
                Confirm delete
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={busy}
                onClick={() => {
                  setShowDelete(false);
                  setDeleteReason("");
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <section className="mb-6">
        <h2 className="font-display text-lg font-semibold text-ink">
          Documents
        </h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {detail.documents.length === 0 ? (
            <li className="text-sm text-ink-muted">No documents uploaded.</li>
          ) : (
            detail.documents.map((d) => {
              const isImage =
                d.url.startsWith("data:image/") ||
                d.url.startsWith("/api/uploads/") ||
                /\.(jpe?g|png|gif|webp)(\?|$)/i.test(d.url);
              return (
                <li
                  key={d.id}
                  className="rounded-xl border border-border bg-surface p-3"
                >
                  <a
                    href={d.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-semibold text-wall underline"
                  >
                    {d.label || d.kind}
                  </a>
                  {isImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={d.url}
                      alt=""
                      className="mt-2 max-h-48 w-full rounded-lg border border-border object-contain bg-sand/40"
                    />
                  ) : null}
                </li>
              );
            })
          )}
        </ul>
      </section>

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
            <p className="rounded-xl border border-border bg-sand/50 px-4 py-3 text-sm text-ink-muted">
              Use the <strong>Simple review flow</strong> box above for Start
              review, Approve, and Delete. Advanced stage tools are optional.
            </p>
            <p className="text-sm text-ink-muted">
              Pipeline status:{" "}
              <strong>
                {STAGE_LABELS[detail.verification?.currentStage || ""] ||
                  detail.verification?.currentStage ||
                  "-"}
              </strong>{" "}
              · {detail.verification?.status || "-"}
            </p>
            <button
              type="button"
              className="text-sm font-semibold text-wall underline"
              onClick={() => setShowAdvanced((v) => !v)}
            >
              {showAdvanced ? "Hide advanced stages" : "Show advanced stages"}
            </button>
            {showAdvanced ? (
              <>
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
                className="btn-secondary text-sm"
                disabled={busy}
                onClick={() => void requestInfo()}
              >
                Needs more info
              </button>
            </div>
              </>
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
                      <div className="mt-2 space-y-2">
                        {p.proofUrl.includes("/api/uploads/") ||
                        /\.(jpe?g|png|webp|gif)(\?|$)/i.test(p.proofUrl) ? (
                          <a
                            href={p.proofUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="block overflow-hidden rounded-xl border border-border"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={p.proofUrl}
                              alt="Transfer proof"
                              className="max-h-36 max-w-[200px] object-contain bg-sand-deep/40"
                            />
                          </a>
                        ) : null}
                        <a
                          href={p.proofUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-wall underline"
                        >
                          Proof
                        </a>
                      </div>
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
