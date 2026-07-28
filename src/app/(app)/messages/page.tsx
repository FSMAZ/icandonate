"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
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

const POLL_MS = 5_000; // Near real-time polling. Swap for websockets/Pusher later if usage grows.

function MessagesInner() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const listingIdParam = searchParams.get("listingId");
  const userIdParam = searchParams.get("userId");

  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [threadMeta, setThreadMeta] = useState<{
    otherUser: { id: string; name: string };
    school: string;
    listingId: string;
    listingType?: string;
  } | null>(null);
  const [draft, setDraft] = useState("");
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
          { cache: "no-store" }
        );
        const json = await res.json();
        if (!res.ok) {
          if (!silent) setError(json.error ?? "Could not open thread");
          return;
        }
        setMessages((prev) => {
          const server: ChatMessage[] = json.messages ?? [];
          // Keep optimistic pending messages not yet on server
          const pending = prev.filter(
            (m) =>
              m.pending && !server.some((s) => s.content === m.content && s.senderId === m.senderId)
          );
          return [...server, ...pending];
        });
        setThreadMeta({
          otherUser: json.thread.otherUser,
          school: json.thread.school,
          listingId: json.thread.listingId,
          listingType: json.thread.listingType,
        });
        setError("");
        loadThreads();
      } catch {
        if (!silent) setError("Could not open thread");
      }
    },
    [loadThreads]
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
    // Scroll only the chat panel - never the page/footer via scrollIntoView.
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
        threadMeta.otherUser.id
      );
      setActiveThreadId(threadId);
      router.replace(
        `/messages?listingId=${threadMeta.listingId}&userId=${threadMeta.otherUser.id}`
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
      `/messages?listingId=${thread.listingId}&userId=${thread.otherUserId}`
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

  const activeThread = threads.find((t) => t.threadId === activeThreadId);

  return (
    <main className="mx-auto flex h-[calc(100dvh-11rem)] max-w-6xl flex-col overflow-hidden px-3 py-4 sm:px-4 sm:py-6">
      <div className="mb-4 flex items-end justify-between gap-3 px-1">
        <div>
          <h1 className="font-display text-2xl font-semibold text-wall sm:text-3xl">
            Messages
          </h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            Conversations about your book listings — clear, local, and private.
          </p>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_18px_40px_-28px_rgba(101,67,33,0.45)] md:flex-row">
        <aside className="flex max-h-52 flex-col border-b border-border bg-sand/40 md:max-h-none md:w-[22rem] md:shrink-0 md:border-b-0 md:border-r">
          <div className="hidden border-b border-border px-4 py-3 md:block">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-moss">
              Inbox
            </p>
            <p className="mt-0.5 text-sm text-ink-muted">
              {loadingThreads
                ? "Loading…"
                : `${threads.length} conversation${threads.length === 1 ? "" : "s"}`}
            </p>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {loadingThreads && (
              <p className="p-4 text-sm text-ink-soft">Loading conversations…</p>
            )}
            {!loadingThreads && threads.length === 0 && !selectedFromQuery && (
              <div className="m-3 rounded-xl border border-dashed border-border bg-surface px-4 py-6 text-center">
                <p className="text-sm font-semibold text-ink">No chats yet</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  When someone contacts your listing, the thread appears here.
                </p>
              </div>
            )}
            {selectedFromQuery &&
              !threads.find((t) => t.threadId === selectedFromQuery) && (
                <button
                  type="button"
                  className="flex w-full items-start gap-3 border-b border-border bg-sand-deep/60 px-4 py-3.5 text-left transition hover:bg-sand-deep"
                  onClick={() => setActiveThreadId(selectedFromQuery)}
                >
                  <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-wall text-xs font-semibold text-sand">
                    +
                  </span>
                  <span className="min-w-0">
                    <p className="font-semibold text-ink">New conversation</p>
                    <p className="truncate text-xs text-ink-soft">
                      Ready when you send the first message
                    </p>
                  </span>
                </button>
              )}
            {threads.map((thread) => {
              const active = thread.threadId === activeThreadId;
              return (
                <button
                  key={thread.threadId}
                  type="button"
                  onClick={() => selectThread(thread)}
                  className={`flex w-full items-start gap-3 border-b border-border/80 px-4 py-3.5 text-left transition ${
                    active
                      ? "bg-surface shadow-[inset_3px_0_0_0_var(--wall)]"
                      : "bg-transparent hover:bg-surface/80"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      active
                        ? "bg-wall text-sand"
                        : "bg-sand-deep text-wall"
                    }`}
                    aria-hidden
                  >
                    {initials(thread.otherUserName)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <p className="truncate font-semibold text-ink">
                        {thread.otherUserName}
                      </p>
                      <span className="shrink-0 text-[11px] text-ink-soft">
                        {formatRelativeTime(thread.lastMessageAt)}
                      </span>
                    </span>
                    <p className="mt-0.5 truncate text-[11px] font-medium uppercase tracking-wide text-moss">
                      {thread.listingType} · {thread.school}
                    </p>
                    <p className="mt-1 truncate text-sm text-ink-muted">
                      {thread.lastMessage || "No messages yet"}
                    </p>
                  </span>
                  {thread.unreadCount > 0 && (
                    <span className="mt-1 rounded-full bg-wall px-2 py-0.5 text-[10px] font-bold text-sand">
                      {thread.unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-surface">
          {!activeThreadId ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
              <p className="font-display text-xl font-semibold text-ink">
                Select a conversation
              </p>
              <p className="max-w-sm text-sm text-ink-muted">
                Choose a person from the inbox to view the listing chat and
                reply.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-border bg-surface px-4 py-3.5 sm:px-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sand-deep text-sm font-semibold text-wall">
                  {initials(
                    threadMeta?.otherUser.name ??
                      activeThread?.otherUserName ??
                      "?",
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-lg font-semibold text-ink">
                    {threadMeta?.otherUser.name ??
                      activeThread?.otherUserName ??
                      "Chat"}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    {(threadMeta?.listingType || activeThread?.listingType) && (
                      <span className="font-semibold capitalize text-moss">
                        {threadMeta?.listingType || activeThread?.listingType}
                      </span>
                    )}
                    {(threadMeta?.school || activeThread?.school) && (
                      <>
                        {(threadMeta?.listingType ||
                          activeThread?.listingType) &&
                          " · "}
                        {threadMeta?.school || activeThread?.school}
                      </>
                    )}
                  </p>
                </div>
                {threadMeta?.listingId && (
                  <a
                    href={`/listings`}
                    className="hidden shrink-0 rounded-lg border border-border bg-sand/50 px-3 py-1.5 text-xs font-semibold text-wall transition hover:border-wall hover:bg-sand sm:inline-flex"
                  >
                    View listings
                  </a>
                )}
              </div>

              <div
                ref={scrollRef}
                onScroll={onChatScroll}
                className="flex-1 space-y-1 overflow-y-auto bg-[linear-gradient(180deg,rgba(245,239,230,0.55)_0%,rgba(255,255,255,0.2)_40%,rgba(245,239,230,0.35)_100%)] px-3 py-4 sm:px-5 dark:bg-none dark:bg-sand-deep/20"
              >
                {messages.length === 0 && (
                  <div className="mx-auto mt-10 max-w-xs rounded-2xl border border-dashed border-border bg-surface/90 px-4 py-6 text-center shadow-sm">
                    <p className="text-sm font-semibold text-ink">
                      Start the conversation
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      Introduce yourself, ask about condition or pickup, and
                      keep it local.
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
                              ? "rounded-2xl rounded-br-md bg-wall text-sand"
                              : "rounded-2xl rounded-bl-md border border-border bg-white text-ink dark:bg-surface"
                          } ${msg.pending ? "opacity-70" : ""}`}
                        >
                          <p className="whitespace-pre-wrap break-words">
                            {msg.content}
                          </p>
                          <p
                            className={`mt-1.5 text-right text-[10px] ${
                              mine ? "text-sand/65" : "text-ink-soft"
                            }`}
                          >
                            {msg.pending
                              ? "Sending…"
                              : formatClock(msg.createdAt)}
                            {!msg.pending && mine && msg.read
                              ? " · Read"
                              : ""}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {error && (
                <p className="border-t border-border bg-sand px-4 py-2 error-text" role="alert">
                  {error}
                </p>
              )}

              <form
                onSubmit={sendMessage}
                className="border-t border-border bg-surface p-3 sm:p-4"
              >
                <div className="flex items-end gap-2 rounded-2xl border border-border bg-sand/40 p-2 shadow-inner focus-within:border-wall/40">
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
                    placeholder="Write a clear message… (Enter to send)"
                    maxLength={2000}
                  />
                  <button
                    type="submit"
                    disabled={sending || !draft.trim()}
                    className="btn-primary shrink-0 !min-h-10 !rounded-xl !px-4 text-sm"
                  >
                    {sending ? "…" : "Send"}
                  </button>
                </div>
                <p className="mt-2 px-1 text-[11px] text-ink-soft">
                  Tip: share area, pickup time, and book condition — avoid
                  sharing passwords or payments here.
                </p>
              </form>
            </>
          )}
        </section>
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
