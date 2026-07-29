"use client";

import Link from "next/link";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { encodeThreadId, formatRelativeTime } from "@/lib/messages";

type Thread = {
  threadId: string;
  listingId: string;
  otherUserId: string;
  otherUserName: string;
  school: string;
  listingType: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
};

type ChatMessage = {
  id: string;
  content: string;
  senderId: string;
  receiverId: string;
  read: boolean;
  createdAt: string;
  pending?: boolean;
};

type ThreadMeta = {
  otherUser: {
    id: string;
    name: string;
    image?: string | null;
    email?: string | null;
    phone?: string | null;
    memberSince?: string;
  };
  school: string;
  listingId: string;
  listingType?: string;
  listing?: {
    id: string;
    school: string;
    type: string;
    status: string;
    grade: string;
    city: string;
    booksDetail: string;
    priceType: string | null;
    priceAmount: number | null;
    condition: string | null;
    createdAt: string;
  };
  messageCount?: number;
};

const POLL_MS = 5_000;

function MessagesInner() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const listingIdParam = searchParams.get("listingId");
  const userIdParam = searchParams.get("userId");

  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [threadMeta, setThreadMeta] = useState<ThreadMeta | null>(null);
  const [draft, setDraft] = useState("");
  const [inboxQuery, setInboxQuery] = useState("");
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);

  const selectedFromQuery = useMemo(() => {
    if (listingIdParam && userIdParam) {
      return encodeThreadId(listingIdParam, userIdParam);
    }
    return null;
  }, [listingIdParam, userIdParam]);

  const loadThreads = useCallback(async () => {
    try {
      const res = await fetch("/api/messages", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) return;
      setThreads(json.threads ?? []);
    } catch {
      // ignore
    } finally {
      setLoadingThreads(false);
    }
  }, []);

  const loadThread = useCallback(
    async (threadId: string, silent = false) => {
      try {
        const res = await fetch(
          `/api/messages/${encodeURIComponent(threadId)}`,
          { cache: "no-store" },
        );
        const json = await res.json();
        if (!res.ok) {
          if (!silent) setError(json.error ?? "Could not open thread");
          return;
        }
        setMessages((prev) => {
          const server: ChatMessage[] = json.messages ?? [];
          const pending = prev.filter(
            (m) =>
              m.pending &&
              !server.some(
                (s) => s.content === m.content && s.senderId === m.senderId,
              ),
          );
          return [...server, ...pending];
        });
        setThreadMeta({
          otherUser: json.thread.otherUser,
          school: json.thread.school,
          listingId: json.thread.listingId,
          listingType: json.thread.listingType,
          listing: json.thread.listing,
          messageCount: json.thread.messageCount,
        });
        setError("");
        loadThreads();
      } catch {
        if (!silent) setError("Could not open thread");
      }
    },
    [loadThreads],
  );

  useEffect(() => {
    loadThreads();
    const id = setInterval(loadThreads, POLL_MS);
    return () => clearInterval(id);
  }, [loadThreads]);

  useEffect(() => {
    if (selectedFromQuery) {
      setActiveThreadId(selectedFromQuery);
    } else if (!activeThreadId && threads.length > 0) {
      setActiveThreadId(threads[0].threadId);
    }
  }, [selectedFromQuery, threads, activeThreadId]);

  useEffect(() => {
    if (!activeThreadId) return;
    stickToBottomRef.current = true;
    loadThread(activeThreadId);

    const tick = () => {
      if (document.visibilityState === "visible") {
        loadThread(activeThreadId, true);
      }
    };

    const id = setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [activeThreadId, loadThread]);

  useEffect(() => {
    if (!stickToBottomRef.current) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  function onChatScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    stickToBottomRef.current = distance < 100;
  }

  async function ensureSeedThread() {
    if (!listingIdParam || !userIdParam || !session?.user?.id) return;
    const threadId = encodeThreadId(listingIdParam, userIdParam);
    setActiveThreadId(threadId);
    setThreadMeta({
      otherUser: { id: userIdParam, name: "…" },
      school: "",
      listingId: listingIdParam,
    });
    await loadThread(threadId, true);
  }

  useEffect(() => {
    if (
      selectedFromQuery &&
      !threads.find((t) => t.threadId === selectedFromQuery)
    ) {
      ensureSeedThread();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFromQuery, threads.length]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() || !threadMeta || !session?.user?.id) return;

    const content = draft.trim();
    const tempId = `temp-${Date.now()}`;
    const optimistic: ChatMessage = {
      id: tempId,
      content,
      senderId: session.user.id,
      receiverId: threadMeta.otherUser.id,
      read: false,
      createdAt: new Date().toISOString(),
      pending: true,
    };

    setDraft("");
    setSending(true);
    setError("");
    stickToBottomRef.current = true;
    setMessages((prev) => [...prev, optimistic]);

    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId: threadMeta.listingId,
          receiverId: threadMeta.otherUser.id,
          content,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        setDraft(content);
        setError(json.error ?? "Failed to send");
        return;
      }

      const threadId = encodeThreadId(
        threadMeta.listingId,
        threadMeta.otherUser.id,
      );
      setActiveThreadId(threadId);
      router.replace(
        `/messages?listingId=${threadMeta.listingId}&userId=${threadMeta.otherUser.id}`,
      );
      await loadThread(threadId);
      await loadThreads();
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setDraft(content);
      setError("Failed to send");
    } finally {
      setSending(false);
    }
  }

  function selectThread(thread: Thread) {
    stickToBottomRef.current = true;
    setActiveThreadId(thread.threadId);
    router.replace(
      `/messages?listingId=${thread.listingId}&userId=${thread.otherUserId}`,
    );
  }

  function initials(name: string) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  function formatClock(iso: string) {
    try {
      return new Date(iso).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  }

  function dayLabel(iso: string) {
    const d = new Date(iso);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const sameDay = (a: Date, b: Date) =>
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();
    if (sameDay(d, today)) return "Today";
    if (sameDay(d, yesterday)) return "Yesterday";
    return d.toLocaleDateString([], {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  }

  function priceLabel(listing: ThreadMeta["listing"]) {
    if (!listing) return null;
    if (listing.priceType === "free" || listing.priceType === "donate") {
      return "Free / donate";
    }
    if (listing.priceAmount != null) {
      return `Rs ${listing.priceAmount.toLocaleString()}`;
    }
    return null;
  }

  const activeThread = threads.find((t) => t.threadId === activeThreadId);
  const filteredThreads = threads.filter((t) => {
    const q = inboxQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      t.otherUserName.toLowerCase().includes(q) ||
      t.school.toLowerCase().includes(q) ||
      t.lastMessage.toLowerCase().includes(q)
    );
  });
  const unreadTotal = threads.reduce((n, t) => n + t.unreadCount, 0);
  const displayName =
    threadMeta?.otherUser.name ?? activeThread?.otherUserName ?? "Chat";
  const listing = threadMeta?.listing;

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col px-3 py-4 sm:px-4 sm:py-6">
      <div className="mb-4 shrink-0 px-1">
        <h1 className="font-display text-2xl font-semibold text-wall sm:text-3xl">
          Messages
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Clear conversations for listings. Search, chat, and contact details in
          one place.
        </p>
      </div>

      <div className="grid min-h-[72vh] flex-1 overflow-hidden rounded-2xl border border-border bg-sand/30 shadow-[0_22px_50px_-32px_rgba(101,67,33,0.55)] lg:min-h-[75vh] lg:grid-cols-[20rem_minmax(0,1fr)_17rem]">
        {/* Inbox */}
        <aside className="flex max-h-52 min-h-0 flex-col border-b border-border bg-surface lg:max-h-none lg:border-b-0 lg:border-r">
          <div className="shrink-0 border-b border-border px-4 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-display text-base font-semibold text-ink">
                Inbox
              </p>
              <span className="rounded-full bg-wall px-2 py-0.5 text-[11px] font-bold text-sand">
                {loadingThreads ? "…" : threads.length}
              </span>
            </div>
            {unreadTotal > 0 && (
              <p className="mt-1 text-xs text-moss">
                {unreadTotal} unread
              </p>
            )}
            <label className="relative mt-2 block">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft">
                ⌕
              </span>
              <input
                value={inboxQuery}
                onChange={(e) => setInboxQuery(e.target.value)}
                className="w-full rounded-xl border border-border bg-sand/40 py-2 pl-9 pr-3 text-sm text-ink outline-none placeholder:text-ink-soft focus:border-wall"
                placeholder="Search conversations"
              />
            </label>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {loadingThreads && (
              <p className="p-4 text-sm text-ink-soft">Loading inbox…</p>
            )}
            {!loadingThreads &&
              filteredThreads.length === 0 &&
              !selectedFromQuery && (
                <div className="m-3 rounded-xl border border-dashed border-border px-4 py-6 text-center">
                  <p className="text-sm font-semibold text-ink">No chats yet</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    When someone contacts your listing, it shows here.
                  </p>
                </div>
              )}
            {selectedFromQuery &&
              !threads.find((t) => t.threadId === selectedFromQuery) && (
                <button
                  type="button"
                  className="flex w-full items-start gap-3 border-b border-border bg-sand-deep/50 px-4 py-3.5 text-left"
                  onClick={() => setActiveThreadId(selectedFromQuery)}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-wall text-xs font-semibold text-sand">
                    +
                  </span>
                  <span>
                    <p className="font-semibold text-ink">New conversation</p>
                    <p className="text-xs text-ink-soft">Start chatting…</p>
                  </span>
                </button>
              )}
            {filteredThreads.map((thread) => {
              const active = thread.threadId === activeThreadId;
              return (
                <button
                  key={thread.threadId}
                  type="button"
                  onClick={() => selectThread(thread)}
                  className={`flex w-full items-start gap-3 border-b border-border/70 px-4 py-3.5 text-left transition ${
                    active
                      ? "bg-wall text-sand"
                      : "bg-transparent hover:bg-sand/60"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      active
                        ? "bg-sand text-wall"
                        : "bg-sand-deep text-wall"
                    }`}
                  >
                    {initials(thread.otherUserName)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <p className="truncate font-semibold">
                        {thread.otherUserName}
                      </p>
                      <span
                        className={`shrink-0 text-[11px] ${
                          active ? "text-sand/70" : "text-ink-soft"
                        }`}
                      >
                        {formatRelativeTime(thread.lastMessageAt)}
                      </span>
                    </span>
                    <p
                      className={`mt-0.5 truncate text-[11px] uppercase tracking-wide ${
                        active ? "text-sand/75" : "text-moss"
                      }`}
                    >
                      {thread.listingType} · {thread.school}
                    </p>
                    <p
                      className={`mt-1 truncate text-sm ${
                        active ? "text-sand/85" : "text-ink-muted"
                      }`}
                    >
                      {thread.lastMessage || "No messages yet"}
                    </p>
                  </span>
                  {thread.unreadCount > 0 && (
                    <span
                      className={`mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active
                          ? "bg-sand text-wall"
                          : "bg-wall text-sand"
                      }`}
                    >
                      {thread.unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Chat */}
        <section className="flex min-h-0 min-w-0 flex-1 flex-col border-b border-border bg-surface lg:border-b-0 lg:border-r">
          {!activeThreadId ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
              <p className="font-display text-xl font-semibold text-ink">
                Select a conversation
              </p>
              <p className="max-w-sm text-sm text-ink-muted">
                Pick someone from the inbox to open the chat.
              </p>
            </div>
          ) : (
            <>
              <div className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-2.5 sm:px-5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand-deep text-sm font-semibold text-wall">
                  {initials(displayName)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-base font-semibold text-ink">
                    {displayName}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    Listing messages ·{" "}
                    <span className="font-semibold capitalize text-moss">
                      {threadMeta?.listingType ||
                        activeThread?.listingType ||
                        "books"}
                    </span>
                  </p>
                </div>
              </div>

              <div
                ref={scrollRef}
                onScroll={onChatScroll}
                className="min-h-0 flex-1 space-y-1 overflow-y-auto bg-sand-deep/30 px-3 py-3 sm:px-5"
              >
                {messages.length === 0 && (
                  <div className="mx-auto mt-12 max-w-xs rounded-2xl border border-dashed border-border bg-surface px-4 py-6 text-center shadow-sm">
                    <p className="text-sm font-semibold text-ink">
                      Start the conversation
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      Ask about condition, price, and pickup - keep it clear and
                      local.
                    </p>
                  </div>
                )}
                {messages.map((msg, idx) => {
                  const mine = msg.senderId === session?.user?.id;
                  const prev = messages[idx - 1];
                  const showDay =
                    !prev ||
                    dayLabel(prev.createdAt) !== dayLabel(msg.createdAt);
                  return (
                    <div key={msg.id}>
                      {showDay && (
                        <div className="my-4 flex justify-center">
                          <span className="rounded-full border border-border bg-surface px-3 py-1 text-[11px] font-semibold text-ink-muted shadow-sm">
                            {dayLabel(msg.createdAt)}
                          </span>
                        </div>
                      )}
                      <div
                        className={`flex ${mine ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[min(85%,28rem)] px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
                            mine
                              ? "rounded-2xl rounded-br-md bg-wall text-sand dark:text-[#1f1813]"
                              : "rounded-2xl rounded-bl-md border border-border bg-surface text-ink"
                          } ${msg.pending ? "opacity-70" : ""}`}
                        >
                          <p className="whitespace-pre-wrap break-words">
                            {msg.content}
                          </p>
                          <p
                            className={`mt-1.5 text-right text-[10px] ${
                              mine
                                ? "text-sand/65 dark:text-[#1f1813]/65"
                                : "text-ink-soft"
                            }`}
                          >
                            {msg.pending
                              ? "Sending…"
                              : formatClock(msg.createdAt)}
                            {!msg.pending && mine && msg.read ? " · Read" : ""}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {error && (
                <p
                  className="border-t border-border bg-sand px-4 py-2 error-text"
                  role="alert"
                >
                  {error}
                </p>
              )}

              <form
                onSubmit={sendMessage}
                className="shrink-0 border-t border-border bg-surface p-2.5 sm:p-3"
              >
                <div className="flex items-end gap-2 rounded-2xl border border-border bg-sand/30 p-2 focus-within:border-wall/50">
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        if (draft.trim() && !sending) {
                          void sendMessage(
                            e as unknown as React.FormEvent,
                          );
                        }
                      }
                    }}
                    rows={1}
                    className="max-h-32 min-h-[2.75rem] flex-1 resize-none bg-transparent px-2.5 py-2 text-sm text-ink outline-none placeholder:text-ink-soft"
                    placeholder="Write your message…"
                    maxLength={2000}
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-wall text-sand transition hover:bg-brown disabled:opacity-40"
                    aria-label="Send message"
                  >
                    {sending ? "…" : "➤"}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>

        {/* Details */}
        <aside className="hidden min-h-0 flex-col overflow-hidden bg-sand/40 lg:flex">
          {!activeThreadId ? (
            <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-ink-muted">
              Contact and listing details appear here.
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-3">
              <div className="rounded-2xl bg-wall p-3.5 text-sand shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sand/70">
                  Contact details
                </p>
                <div className="mt-2.5 flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-sand text-sm font-bold text-wall">
                    {initials(displayName)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-semibold">
                      {displayName}
                    </p>
                    <p className="text-xs text-sand/70">
                      {threadMeta?.otherUser.memberSince
                        ? `Member since ${new Date(
                            threadMeta.otherUser.memberSince,
                          ).toLocaleDateString()}`
                        : "Listing contact"}
                    </p>
                  </div>
                </div>
                <div className="mt-3 space-y-2 text-sm">
                  <div className="rounded-xl bg-sand/10 px-3 py-2">
                    <p className="text-[10px] uppercase tracking-wide text-sand/60">
                      Email
                    </p>
                    <p className="mt-0.5 break-all text-xs sm:text-sm">
                      {threadMeta?.otherUser.email ||
                        "Hidden by privacy settings"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-sand/10 px-3 py-2">
                    <p className="text-[10px] uppercase tracking-wide text-sand/60">
                      Phone
                    </p>
                    <p className="mt-0.5">
                      {threadMeta?.otherUser.phone ||
                        "Hidden by privacy settings"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-moss">
                  Listing context
                </p>
                <p className="mt-2 font-display text-base font-semibold text-ink">
                  {listing?.school ||
                    threadMeta?.school ||
                    activeThread?.school ||
                    "Book listing"}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="badge-soft capitalize">
                    {listing?.type ||
                      threadMeta?.listingType ||
                      activeThread?.listingType ||
                      "sell"}
                  </span>
                  {listing?.status && (
                    <span className="badge-soft">{listing.status}</span>
                  )}
                  {listing?.grade && (
                    <span className="badge-soft">{listing.grade}</span>
                  )}
                  {priceLabel(listing) && (
                    <span className="badge-soft">{priceLabel(listing)}</span>
                  )}
                  {listing?.condition && (
                    <span className="badge-soft">{listing.condition}</span>
                  )}
                </div>
                {listing?.booksDetail && (
                  <p className="mt-3 line-clamp-4 text-sm leading-relaxed text-ink-muted">
                    {listing.booksDetail}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-soft">
                  {(listing?.city || "Karachi") && (
                    <span>{listing?.city || "Karachi"}</span>
                  )}
                  {typeof threadMeta?.messageCount === "number" && (
                    <span>{threadMeta.messageCount} messages</span>
                  )}
                </div>
                {listing?.id && (
                  <Link
                    href="/listings"
                    className="mt-3 inline-flex text-xs font-semibold text-wall underline"
                  >
                    Browse public listings
                  </Link>
                )}
              </div>

              <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-moss">
                  Tips
                </p>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-ink-muted">
                  <li>Confirm meetup area before sharing exact address.</li>
                  <li>Prefer school / public meetup points.</li>
                  <li>Never share OTPs, bank passwords, or cash apps here.</li>
                </ul>
              </div>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<main className="page muted">Loading messages…</main>}>
      <MessagesInner />
    </Suspense>
  );
}
